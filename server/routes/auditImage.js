/**
 * Euphemia —— 多模态视觉合规预检路由（POST /api/audit-image）
 *
 * 当服务端配置 LLM_API_KEY 且模型支持多模态时，自动调用视觉大模型识别包装/海报中的：
 * - 中东：酒杯/酒精暗示、左手持物、非伊斯兰节日符号、着装规范
 * - 东南亚：犬类/狗爪印、猪肉、酒精元素（清真 Halal 红线）
 * - 日本：正红礼盒、4/9 件套、白菊/葬礼视觉联想
 * - 韩国：红字姓名、缺失 KC/KCC 标识
 * - 欧美：医疗暗示视觉、缺失 CE/FCC 标识
 *
 * 未配置 LLM_API_KEY 时优雅返回 Canvas 像素分析兜底结果，绝不报错。
 */

import { config } from '../config.js';
import { readJsonBody, sendJson } from '../index.js';

const MARKET_VISION_RULES = {
  japan: '检查日本赠答视觉禁忌：大面积纯正红礼盒、4件/9件规格、白黑葬礼花纹、无背书 No.1/最强 视觉角标、缺失 PSE/TELEC 标识。',
  korea: '检查韩国视觉禁忌：红字印制人名、数字4、非敬语文案、缺失 KC/KCC 认证标志。',
  sea: '检查东南亚清真（Halal）视觉禁忌：写实犬类/狗爪印、猪元素、酒精饮品、敏感手势。',
  us_eu: '检查欧美视觉合规：医疗疗效暗示（如十字架/诊断对比图）、夸张虚假前后对比、缺失 CE/FCC/UL 标识。',
  mena: '检查中东海湾宗教视觉红线：酒杯/香槟等酒精元素、左手呈递/持物、圣诞树/十字架等非伊斯兰节日符号、不符当地礼仪着装。',
};

export async function handleAuditImage(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message || '请求体解析失败' });
  }

  const market = MARKET_VISION_RULES[body?.market] ? body.market : 'japan';
  const imageDataUrl = typeof body?.imageDataUrl === 'string' ? body.imageDataUrl : '';
  const colorSummary = body?.colorSummary || {};

  if (!imageDataUrl.startsWith('data:image/')) {
    return sendJson(res, 400, { error: '请提供有效的 data:image/* 图片数据' });
  }
  if (imageDataUrl.length > 3_500_000) {
    return sendJson(res, 413, { error: '图片体积过大，请压缩至 2MB 以内' });
  }

  const hasVisionLlm = Boolean(config.llm.apiKey && config.llm.baseUrl && config.llm.model);
  if (!hasVisionLlm) {
    return sendJson(res, 200, {
      mode: 'canvas_deterministic',
      market,
      visionEnabled: false,
      summary: '已完成像素主色合规分析（配置多模态 LLM Key 后自动解锁画面物体级 AI 视觉审计，可识别酒杯、犬类、左手持物与认证标识）。',
      findings: [],
      colorSummary,
    });
  }

  try {
    const endpoint = `${config.llm.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llm.apiKey}`,
      },
      body: JSON.stringify({
        model: config.llm.model,
        temperature: 0.1,
        max_tokens: 600,
        messages: [
          {
            role: 'system',
            content:
              '你是 Euphemia 跨文化包装与广告视觉风控专家。仅输出合法 JSON：{"gate":"BLOCKED"|"REVIEW"|"READY","summary":"一句中文总结","findings":[{"level":"high"|"medium","item":"识别到的视觉元素","reason":"当地文化或法规风险","fix":"具体视觉修改建议"}]}。',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: `目标市场：${market}。审计重点：${MARKET_VISION_RULES[market]} 请分析这张产品包装或广告图。` },
              { type: 'image_url', image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (!resp.ok) {
      throw new Error(`Vision API HTTP ${resp.status}`);
    }
    const json = await resp.json();
    const raw = json?.choices?.[0]?.message?.content || '';
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : { gate: 'REVIEW', summary: raw.slice(0, 160), findings: [] };

    return sendJson(res, 200, {
      mode: 'multimodal_vision',
      market,
      visionEnabled: true,
      gate: parsed.gate || 'REVIEW',
      summary: parsed.summary || '已完成多模态视觉合规审计',
      findings: Array.isArray(parsed.findings) ? parsed.findings.slice(0, 5) : [],
      colorSummary,
    });
  } catch (err) {
    return sendJson(res, 200, {
      mode: 'canvas_fallback',
      market,
      visionEnabled: false,
      summary: `多模态视觉暂不可用（${err.message}），已自动回退至本地像素色彩审计结果。`,
      findings: [],
      colorSummary,
    });
  }
}
