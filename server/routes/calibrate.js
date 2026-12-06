/**
 * POST /api/calibrate —— 自由输入的实时双源校准（M0）
 *
 * 流程：限流 → 校验 → 缓存 → 规划检索式 → 并行双源检索
 *      → 证据归并 → LLM 诊断 → evidence 强校验 → 组装响应
 *
 * 降级矩阵（对应技术文档 §6）：
 *   ZHIHU 失败（超时/额度）→ 只用可用源继续，meta.mode = 'live_partial'
 *   双源均失败            → 规则库诊断，meta.mode = 'degraded_rules'
 *   LLM 失败              → 只返回证据列表，meta.mode = 'evidence_only'
 */

import { config } from '../config.js';
import { sendJson } from '../lib/http.js';
import { consume, clientIp } from '../services/rateLimit.js';
import { buildQueryPlan, detectPricing } from '../services/queryPlanner.js';
import { searchZhihu, searchGlobal, ZhihuApiError } from '../services/zhihuApi.js';
import { mergeEvidence, validateEvidence, groupBySource } from '../services/evidence.js';
import { generateDiagnosis } from '../services/diagnose.js';
import { diagnoseByRules } from '../services/rules.js';
import * as cache from '../services/cache.js';

const MAX_TEXT = 2000;
const MIN_TEXT = 10;

export async function handleCalibrate(req, res, body) {
  const startedAt = Date.now();
  const ip = clientIp(req);

  // ---- 1. 限流（保护知乎额度）----
  const quota = consume(ip);
  res.setHeader('X-RateLimit-Limit', String(quota.limit));
  res.setHeader('X-RateLimit-Remaining', String(quota.remaining));
  if (!quota.allowed) {
    res.setHeader('Retry-After', String(quota.retryAfterSec));
    return sendJson(res, 429, {
      Code: 429,
      Message: `请求过于频繁：单 IP 每小时最多 ${quota.limit} 次校准，请在 ${Math.ceil(quota.retryAfterSec / 60)} 分钟后重试。预设案例不受此限制。`,
      RetryAfterSec: quota.retryAfterSec,
    });
  }

  // ---- 2. 入参校验 ----
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const market = typeof body?.market === 'string' ? body.market : '';
  const category = typeof body?.category === 'string' ? body.category : 'other';
  const channel = typeof body?.channel === 'string' ? body.channel : 'general';

  if (text.length < MIN_TEXT) {
    return sendJson(res, 400, {
      Code: 400,
      Message: `请至少输入 ${MIN_TEXT} 个字符的产品上线方案或首屏文案。`,
    });
  }
  if (!['japan', 'korea', 'sea', 'us_eu', 'mena'].includes(market)) {
    return sendJson(res, 400, { Code: 400, Message: '请选择目标市场：japan / korea / sea / us_eu / mena。' });
  }

  const normalizedText = text.slice(0, MAX_TEXT);
  const truncated = text.length > MAX_TEXT;

  // ---- 3. 缓存 ----
  const key = cache.cacheKey([normalizedText, market, category, channel]);
  const cached = cache.get(key);
  if (cached) {
    return sendJson(res, 200, { ...cached, meta: { ...cached.meta, cached: true } });
  }

  // ---- 4. 双源检索（Promise.allSettled 并行 + 单路硬超时）----
  const plan = buildQueryPlan({ market, category });
  const notices = [];
  const degraded = [];

  const tasks = [
    ...plan.zhihu.map((q) => ({ kind: 'zhihu', query: q })),
    ...plan.global.map((q) => ({ kind: 'global', query: q })),
  ];

  const legTimeoutMs = config.timeouts.searchLegMs;

  /** 单路硬超时：即使底层 fetch 卡死，也在 legTimeoutMs 内结束这一腿 */
  function withLegTimeout(promise, label) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new ZhihuApiError('LEG_TIMEOUT', `${label} 单路超时（${legTimeoutMs}ms）`, 504));
      }, legTimeoutMs);
      promise.then(
        (v) => { clearTimeout(timer); resolve(v); },
        (e) => { clearTimeout(timer); reject(e); },
      );
    });
  }

  const searchStartedAt = Date.now();
  const settled = await Promise.allSettled(
    tasks.map((t) =>
      withLegTimeout(
        t.kind === 'zhihu'
          ? searchZhihu(t.query, 10, legTimeoutMs)
          : searchGlobal(t.query, 10, legTimeoutMs),
        t.kind,
      ),
    ),
  );
  const searchMs = Date.now() - searchStartedAt;

  const zhihuResults = [];
  const webResults = [];

  settled.forEach((r, i) => {
    const task = tasks[i];
    if (r.status === 'fulfilled') {
      if (task.kind === 'zhihu') zhihuResults.push(...r.value);
      else webResults.push(...r.value);
    } else {
      const err = r.reason;
      const code = err instanceof ZhihuApiError ? err.code : 'UNKNOWN';
      degraded.push({ query: task.query, kind: task.kind, code });
      console.warn(`[calibrate] ${task.kind} 检索失败 code=${code}`);
    }
  });

  // 审计：本次检索到的原始条数（去重前）
  const zhihuFetched = zhihuResults.length;
  const webFetched = webResults.length;

  const pool = mergeEvidence([zhihuResults, webResults]).slice(0, 8);

  const zhihuFailed = degraded.some((d) => d.kind === 'zhihu');
  const webFailed = degraded.some((d) => d.kind === 'global');
  const allFailed = pool.length === 0 && degraded.length > 0;

  if (zhihuFailed && pool.length > 0) notices.push('知乎检索部分失败，本次结果主要基于可用来源。');
  if (webFailed && pool.length > 0) notices.push('全网检索部分超时，海外当地语境证据可能不完整。');
  if (allFailed) notices.push('双源检索均不可用，当前为规则库诊断结果，证据链不完整。');
  if (pool.length === 0 && degraded.length === 0) {
    notices.push('未检索到该市场/品类的直接社区经验，这可能本身就是一个知识缺口。');
  }

  // ---- 5. 诊断 ----
  let diagnosis = null;
  let llmError = null;

  if (pool.length > 0) {
    try {
      diagnosis = await generateDiagnosis({
        text: normalizedText,
        market,
        category,
        channel,
        evidencePool: pool,
      });
    } catch (err) {
      llmError = err?.code || 'LLM_ERROR';
      console.warn(`[calibrate] LLM 失败 code=${llmError}`);
      notices.push('诊断生成失败，已为你列出检索到的相关社区经验。');
    }
  }

  // ---- 6. 组装 ----
  const mode = allFailed
    ? 'degraded_rules'
    : diagnosis
      ? zhihuFailed || webFailed
        ? 'live_partial'
        : 'live'
      : 'evidence_only';

  let result;
  let hallucinationBlocked = 0;

  if (diagnosis) {
    // evidence 强校验：剔除不在检索池内的引用
    const risks = diagnosis.risks.map((r, idx) => {
      const { kept, dropped } = validateEvidence(r.evidence, pool);
      hallucinationBlocked += dropped.length;
      return {
        id: `r${idx + 1}`,
        level: r.level,
        blindSpotType: r.blindSpotType,
        originalExpression: r.originalExpression,
        localReading: r.localReading,
        why: r.why,
        suggestion: r.suggestion,
        evidence: kept,
        evidenceGrouped: groupBySource(kept),
      };
    });

    let pricing = null;
    if (diagnosis.pricing) {
      const { kept, dropped } = validateEvidence(diagnosis.pricing.evidence || [], pool);
      hallucinationBlocked += dropped.length;
      pricing = {
        detected: true,
        signalJudgement: String(diagnosis.pricing.signalJudgement || ''),
        referenceGap: String(diagnosis.pricing.referenceGap || ''),
        suggestion: String(diagnosis.pricing.suggestion || ''),
        evidence: kept,
      };
    }

    result = buildResult({
      mode,
      market,
      category,
      notices,
      risks,
      pricing,
      calibratedFullText: diagnosis.calibratedFullText,
      originalText: normalizedText,
      drafts: diagnosis.drafts,
      verdict: diagnosis.overview.verdict,
    });
  } else {
    // 降级：双源均失败时用规则库真出结果；仅 LLM 失败时给证据列表
    if (allFailed) {
      const ruleResult = await diagnoseByRules({ text: normalizedText, market });
      result = buildResult({
        mode: 'degraded_rules',
        market,
        category,
        notices,
        risks: ruleResult.risks,
        pricing: null,
        calibratedFullText: ruleResult.calibratedFullText || '',
        originalText: normalizedText,
        drafts: ruleResult.drafts || { retrospective: '', question: '' },
        verdict: ruleResult.verdict,
      });
    } else {
      const ruleResult = await diagnoseByRules({ text: normalizedText, market });
      result = buildResult({
        mode: 'evidence_only',
        market,
        category,
        notices,
        risks: ruleResult.risks || [],
        pricing: null,
        calibratedFullText: ruleResult.calibratedFullText || '',
        originalText: normalizedText,
        drafts: ruleResult.drafts || { retrospective: '', question: '' },
        verdict: ruleResult.risks?.length
          ? `${ruleResult.verdict}（已保留检索到的社区经验）`
          : '诊断生成超时，已保留检索到的社区经验。',
        fallbackEvidence: pool.slice(0, 8),
      });
    }
  }

  result.meta.truncated = truncated;
  result.meta.llmError = llmError;
  result.meta.degraded = degraded;

  // ---- 7. 真实防幻觉审计指标 ----
  const verifiedUrls = new Set();
  for (const r of result.risks || []) {
    for (const e of r.evidence || []) if (e?.url) verifiedUrls.add(e.url);
  }
  for (const e of result.pricing?.evidence || []) if (e?.url) verifiedUrls.add(e.url);

  result.meta.audit = {
    latencyMs: Date.now() - startedAt,
    searchMs,
    zhihuFetched,
    webFetched,
    verifiedUrls: verifiedUrls.size,
    hallucinationBlocked,
  };

  // 只缓存成功且完整的诊断
  if (mode === 'live' || mode === 'live_partial') {
    cache.set(key, result);
  }

  return sendJson(res, 200, result);
}

/**
 * 组装统一结构（与 presets.json 完全同形，前端只处理一种格式）
 */
function buildResult({
  mode,
  market,
  category,
  notices,
  risks,
  pricing,
  calibratedFullText,
  originalText,
  drafts,
  verdict,
  fallbackEvidence = [],
}) {
  const counts = { high: 0, medium: 0, low: 0 };
  for (const r of risks) counts[r.level] = (counts[r.level] || 0) + 1;

  // 数据摘要：按去重后的条目数统计，不虚报
  const zhihuUrls = new Set();
  const webUrls = new Set();
  for (const r of risks) {
    for (const e of r.evidence || []) {
      if (e.source === 'zhihu' && e.url) zhihuUrls.add(e.url);
      if (e.source === 'web' && e.url) webUrls.add(e.url);
    }
  }
  if (pricing?.evidence) {
    for (const e of pricing.evidence) {
      if (e.source === 'zhihu' && e.url) zhihuUrls.add(e.url);
      if (e.source === 'web' && e.url) webUrls.add(e.url);
    }
  }
  const zhihuCount = zhihuUrls.size;
  const webCount = webUrls.size;

  const summary = {
    zhihuCount,
    webCount,
    ruleOnly: zhihuCount === 0 && webCount === 0,
    text: `本次校准参考 ${zhihuCount} 条知乎真实经验 × ${webCount} 条海外公开语境`,
    note: null,
  };
  if (zhihuCount === 0 && webCount > 0) summary.note = '本次未检索到知乎社区的直接经验，证据以海外公开语境为主。';
  if (webCount === 0 && zhihuCount > 0) summary.note = '本次未检索到海外当地语境，证据以知乎一线经验为主。';
  if (summary.ruleOnly) summary.note = '本次未检索到双源证据，以下判断来自通用规则库。';

  return {
    schemaVersion: '1.0',
    meta: {
      market,
      category,
      mode,
      cached: false,
      generatedAt: new Date().toISOString(),
      notice: notices.length ? notices.join(' ') : null,
      truncated: false,
      llmError: null,
      degraded: [],
    },
    overview: {
      high: counts.high,
      medium: counts.medium,
      low: counts.low,
      verdict,
    },
    sourceSummary: summary,
    original: {
      fullText: originalText,
      highlights: buildHighlights(originalText, risks, 'originalExpression'),
    },
    calibrated: {
      fullText: calibratedFullText || originalText,
      highlights: buildHighlights(calibratedFullText || originalText, risks, 'suggestion'),
    },
    risks,
    pricing: pricing || (detectPricing(originalText).detected
      ? {
          detected: true,
          signalJudgement: '检测到价格表述，但本次未生成定价分析。',
          referenceGap: '',
          suggestion: '',
          evidence: [],
        }
      : null),
    drafts,
    fallbackEvidence,
  };
}

/** 在全文里定位片段，生成高亮区间（供对比视图使用） */
function buildHighlights(fullText, risks, field) {
  const out = [];
  if (!fullText) return out;
  for (const r of risks) {
    const needle = r[field];
    if (!needle || needle.length < 2) continue;
    const start = fullText.indexOf(needle);
    if (start === -1) continue;
    out.push({ start, end: start + needle.length, riskId: r.id });
  }
  return out.sort((a, b) => a.start - b.start);
}
