/**
 * LLM 诊断编排（M0）
 *
 * 协议：OpenAI 兼容 /chat/completions，通过环境变量配置
 *   LLM_BASE_URL / LLM_API_KEY / LLM_MODEL
 * 默认适配 DeepSeek-V3 / Qwen-Plus（国内时延与稳定性更可控）。
 *
 * 关键设计：
 * 1. 强制 JSON 输出，并对返回做结构校验与一次重试；
 * 2. evidence 只允许引用传入的证据池，由 evidence.js 二次强校验；
 * 3. 任何失败都向上抛出可识别的错误码，由路由层决定降级形态。
 */

import { config } from '../config.js';

class LlmError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
  }
}

const MARKET_LABEL = {
  japan: '日本',
  korea: '韩国',
  sea: '东南亚（马来西亚/印尼）',
  us_eu: '欧美',
  mena: '中东',
};

const BLIND_SPOT_TYPES = [
  'visual_symbol',
  'religious_taboo',
  'narrative',
  'chinglish',
  'values',
  'pricing_signal',
];

function buildSystemPrompt() {
  return `你是「Euphemia 跨文化语境校准引擎」的诊断模块，服务对象是准备出海的中国品牌团队。

你的任务：找出中文营销表达在目标市场会产生的「认知视差」，并给出可替换的校准建议。

严格规则：
1. 只输出一个 JSON 对象，不要有任何解释性文字、不要 markdown 代码块。
2. 每条风险必须给出具体定位到的原始片段，不要抽象概括。
3. 「localReading」必须写目标市场消费者的真实理解，不是翻译差异。
4. 「why」用一句话解释文化成因（历史、宗教、社会规范等）。
5. 「suggestion」必须是可直接替换的文案，贴合目标市场语言。
6. evidence 只能引用我提供的「证据池」中的条目，严禁自行编造 URL 或标题。
   若证据池中没有支撑某条风险的内容，把该条 evidence 设为空数组 []。
7. 无法确定的地方要保守，不要把通用常识硬说成当地禁忌。
8. 最多输出 6 条风险，按严重程度从高到低。
9. 严格保证 JSON 语法合法：所有字符串值内部一律用「」代替引号，严禁在字符串值内部出现未转义的英文双引号 " 或换行符。`;
}

const CHANNEL_LABEL = {
  general: '通用出海场景',
  packaging: '实体产品与礼盒包装（重点审查色彩/宗教/视觉符号禁忌）',
  kickstarter: 'Kickstarter 众筹首屏（重点审查痛点场景、价格锚点与中式英语）',
  amazon: 'Amazon Listing 商品详情页（重点审查合规宣称、差异化与本地语感）',
  social_ad: 'TikTok / Instagram 社媒广告（重点审查前 3 秒钩子与当地文化雷区）',
  b2b_inquiry: '外贸 B2B 询盘回复与客商沟通（重点审查跨文化商务礼仪、宗教节假日敬语、认证与付款贸易风险）',
};

function sanitizeForPrompt(s) {
  return String(s || '')
    .replace(/"/g, '「')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function buildUserPrompt({ text, market, category, channel, evidencePool }) {
  const poolText = evidencePool
    .map(
      (e, i) =>
        `[${i + 1}] (${e.source === 'zhihu' ? '知乎' : '全网'}) ${sanitizeForPrompt(e.title)}\n摘要：${sanitizeForPrompt(e.excerpt).slice(0, 260)}\nURL：${e.url}`,
    )
    .join('\n\n');

  return `目标市场：${MARKET_LABEL[market] || '欧美'}
品类：${category || '未指定'}
投放渠道：${CHANNEL_LABEL[channel] || CHANNEL_LABEL.general}

待校准的原始方案：
"""
${text}
"""

证据池（只能从这里引用，按原样复制 URL）：
${poolText || '（证据池为空，所有 evidence 请返回空数组）'}

请输出 JSON，结构如下：
{
  "overview": { "verdict": "一句话总判（30字以内）" },
  "risks": [
    {
      "level": "high|medium|low",
      "blindSpotType": "${BLIND_SPOT_TYPES.join('|')}",
      "originalExpression": "原文中被定位的片段",
      "localReading": "目标市场消费者的实际理解",
      "why": "一句话文化成因",
      "suggestion": "可直接替换的文案",
      "evidence": [ { "url": "必须原样来自证据池", "excerpt": "支撑这句话的原文片段" } ]
    }
  ],
  "calibratedFullText": "整段方案改写后的完整版本",
  "pricing": {
    "detected": true,
    "signalJudgement": "价格信号判断",
    "referenceGap": "参照系缺口",
    "suggestion": "建议",
    "evidence": []
  },
  "drafts": {
    "retrospective": "知乎复盘草稿（精简 markdown，150字以内）",
    "question": "知识缺口提问草稿（标题 + 核心问题，120字以内）"
  }
}
若文案中没有价格信息，pricing 返回 null。所有字段言简意赅，确保快速输出合法 JSON。`;
}

/** 调用 OpenAI 兼容接口 */
async function chatCompletion(messages, { temperature = 0.3, maxTokens = 4096 } = {}) {
  if (!config.llm.baseUrl || !config.llm.apiKey || !config.llm.model) {
    throw new LlmError('NO_LLM_CONFIG', '未配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.llm.timeoutMs);
  const endpoint = `${config.llm.baseUrl.replace(/\/+$/, '')}/chat/completions`;

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.llm.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.llm.model,
        messages,
        temperature,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      // 日志只留状态码与截断片段，避免把密钥或全文写进日志
      console.error(`[llm] ${resp.status} ${detail.slice(0, 200)}`);
      throw new LlmError('LLM_HTTP_ERROR', `LLM 返回 ${resp.status}`);
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new LlmError('LLM_EMPTY', 'LLM 返回内容为空');
    }
    return content;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new LlmError('LLM_TIMEOUT', `LLM 超时（${config.llm.timeoutMs}ms）`);
    }
    if (err instanceof LlmError) throw err;
    throw new LlmError('LLM_NETWORK', err?.message || 'LLM 网络失败');
  } finally {
    clearTimeout(timer);
  }
}

/** 修复 LLM 输出中常见的中文字符串内未转义英文双引号 / 原始换行 / 尾逗号 */
function repairJsonString(str) {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (inString) {
      if (ch === '\\') {
        out += ch;
        escaped = true;
      } else if (ch === '\n') {
        out += '\\n';
      } else if (ch === '\r') {
        // skip raw CR
      } else if (ch === '\t') {
        out += '\\t';
      } else if (ch === '"') {
        // 判断这是否是字符串结束引号：查看其后第一个非空白字符是否为 JSON 结构分隔符
        let j = i + 1;
        while (j < str.length && (str[j] === ' ' || str[j] === '\t' || str[j] === '\n' || str[j] === '\r')) j += 1;
        const next = str[j];
        if (next === ',' || next === '}' || next === ']' || next === ':' || next === undefined) {
          inString = false;
          out += '"';
        } else {
          out += '\\"';
        }
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  // 去掉数组或对象末尾多余逗号
  return out.replace(/,\s*([}\]])/g, '$1');
}

/** 从可能带 markdown 围栏的文本中提取 JSON */
function extractJson(raw) {
  let s = raw.trim();
  if (s.startsWith('```')) {
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  }
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) throw new LlmError('LLM_BAD_JSON', '无法从返回中提取 JSON');
  const slice = s.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    try {
      return JSON.parse(repairJsonString(slice));
    } catch (e) {
      throw new LlmError('LLM_BAD_JSON', `JSON 解析失败: ${e?.message || 'SyntaxError'}`);
    }
  }
}

/** 结构校验：确保后续代码不会因为缺字段崩溃 */
function validateShape(obj) {
  if (!obj || typeof obj !== 'object') throw new LlmError('LLM_SCHEMA', '根节点不是对象');
  const risks = Array.isArray(obj.risks) ? obj.risks : [];
  const cleaned = risks
    .filter((r) => r && typeof r === 'object' && r.originalExpression && r.localReading)
    .slice(0, 6)
    .map((r) => ({
      level: ['high', 'medium', 'low'].includes(r.level) ? r.level : 'medium',
      blindSpotType: BLIND_SPOT_TYPES.includes(r.blindSpotType) ? r.blindSpotType : 'narrative',
      originalExpression: String(r.originalExpression),
      localReading: String(r.localReading),
      why: String(r.why || ''),
      suggestion: String(r.suggestion || ''),
      evidence: Array.isArray(r.evidence) ? r.evidence : [],
    }));

  return {
    overview: { verdict: String(obj.overview?.verdict || '已完成语境扫描。') },
    risks: cleaned,
    calibratedFullText: String(obj.calibratedFullText || ''),
    pricing: obj.pricing && typeof obj.pricing === 'object' ? obj.pricing : null,
    drafts: {
      retrospective: String(obj.drafts?.retrospective || ''),
      question: String(obj.drafts?.question || ''),
    },
  };
}

/**
 * 生成诊断（不含 evidence 强校验，由调用方负责）
 * @returns {Promise<object>} 通过结构校验的原始诊断对象
 */
export async function generateDiagnosis(input) {
  const messages = [
    { role: 'system', content: buildSystemPrompt() },
    { role: 'user', content: buildUserPrompt(input) },
  ];

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await chatCompletion(messages, { temperature: attempt === 0 ? 0.3 : 0 });
      const parsed = extractJson(raw);
      return validateShape(parsed);
    } catch (err) {
      lastErr = err;
      console.warn(`[llm] attempt=${attempt + 1} code=${err?.code || err?.name} msg=${String(err?.message || '').slice(0, 180)}`);
      // 只有 JSON/结构问题才重试；超时与鉴权问题重试无意义
      if (!['LLM_BAD_JSON', 'LLM_SCHEMA', 'LLM_EMPTY'].includes(err?.code)) break;
    }
  }
  throw lastErr || new LlmError('LLM_UNKNOWN', '诊断生成失败');
}

export { LlmError, BLIND_SPOT_TYPES };
