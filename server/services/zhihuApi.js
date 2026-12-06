/**
 * 知乎开放平台 HTTP API 封装
 *
 * 关键约束（已核对官方 HTTP API 文档）：
 * - 鉴权：Authorization: Bearer <Access Secret> + X-Request-Timestamp（秒级）
 * - 知乎搜索 Count 上限 10，全网搜索上限 20，服务端会截断
 * - global_search 的 Filter 不支持 host=="zhihu.com"，站内检索必须用 zhihu_search
 *
 * 为什么不调 zhihu-cli：CLI 是本地工具，凭证在本机钥匙串，
 * 部署到云端后二者都不存在。这里直接走 HTTP，与 CLI 共用同一份额度。
 */

import { config } from '../config.js';

class ZhihuApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'ZhihuApiError';
    this.code = code;
    this.status = status;
  }
}

function authHeaders() {
  if (!config.zhihu.accessSecret) {
    throw new ZhihuApiError('NO_CREDENTIAL', '未配置 ZHIHU_ACCESS_SECRET', 500);
  }
  return {
    Authorization: `Bearer ${config.zhihu.accessSecret}`,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    'Content-Type': 'application/json',
  };
}

/**
 * 统一 GET 封装：超时、错误分类、响应结构校验。
 * 超时与额度错误都转成可识别的 code，交由上层决定降级策略。
 */
async function getJson(pathAndQuery, timeoutMs = config.timeouts.zhihuApiMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(`${config.zhihu.baseUrl}${pathAndQuery}`, {
      method: 'GET',
      headers: authHeaders(),
      signal: controller.signal,
    });

    const text = await resp.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      throw new ZhihuApiError('BAD_RESPONSE', '上游返回非 JSON 内容', resp.status);
    }

    if (resp.status === 429) {
      throw new ZhihuApiError('RATE_LIMITED', '开放平台触发限流', 429);
    }
    if (resp.status === 401 || resp.status === 403) {
      throw new ZhihuApiError('AUTH_FAILED', '凭证无效或无权访问', resp.status);
    }
    if (!resp.ok) {
      throw new ZhihuApiError('UPSTREAM_ERROR', payload?.Message || `上游错误 ${resp.status}`, resp.status);
    }
    // 业务码非 0 通常代表额度耗尽或参数问题
    if (payload && typeof payload.Code === 'number' && payload.Code !== 0) {
      const msg = payload.Message || '业务错误';
      const code = /quota|额度|limit/i.test(msg) ? 'QUOTA_EXCEEDED' : 'BUSINESS_ERROR';
      throw new ZhihuApiError(code, msg, 200);
    }
    return payload?.Data ?? null;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ZhihuApiError('TIMEOUT', `请求超时（${timeoutMs}ms）`, 504);
    }
    if (err instanceof ZhihuApiError) throw err;
    throw new ZhihuApiError('NETWORK_ERROR', err?.message || '网络请求失败', 502);
  } finally {
    clearTimeout(timer);
  }
}

/** 知乎站内搜索：返回问题、回答、文章 */
export async function searchZhihu(query, count = 10, timeoutMs = config.timeouts.zhihuApiMs) {
  const safeCount = Math.min(Math.max(1, Number(count) || 10), config.zhihu.zhihuSearchMax);
  const qs = new URLSearchParams({ Query: query, Count: String(safeCount) });
  const data = await getJson(`/api/v1/content/zhihu_search?${qs.toString()}`, timeoutMs);
  return normalizeItems(data, 'zhihu');
}

/** 全网搜索 */
export async function searchGlobal(query, count = 10, timeoutMs = config.timeouts.zhihuApiMs) {
  const safeCount = Math.min(Math.max(1, Number(count) || 10), config.zhihu.globalSearchMax);
  const qs = new URLSearchParams({ Query: query, Count: String(safeCount) });
  const data = await getJson(`/api/v1/content/global_search?${qs.toString()}`, timeoutMs);
  return normalizeItems(data, 'web');
}

/**
 * 统一条目结构，供 evidence 层归并。
 * 保留开放平台返回的原始 Url（含 UTM 溯源参数），不做改写。
 */
function normalizeItems(data, source) {
  const items = Array.isArray(data?.Items) ? data.Items : [];
  return items.map((it) => ({
    title: String(it.Title || '').trim(),
    contentType: String(it.ContentType || ''),
    contentId: String(it.ContentID || ''),
    excerpt: String(it.ContentText || '').trim(),
    url: String(it.Url || ''),
    commentCount: Number(it.CommentCount || 0),
    voteUpCount: Number(it.VoteUpCount || 0),
    author: String(it.AuthorName || it.AuthorSignature || ''),
    source, // 'zhihu' | 'web'
  }));
}

/** 查询当前额度（用于 /api/health 与降级提示） */
export async function checkQuota() {
  const data = await getJson('/api/v1/quota');
  return data;
}

export { ZhihuApiError };
