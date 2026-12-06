/**
 * Euphemia —— 知乎 OAuth 2.0 服务端会话管理
 *
 * 严格遵循《黑客松 OAuth 接入》与《知乎 OAuth 应用集成》协议规范：
 * 1. ZHIHU_OAUTH_APP_KEY 与 OAuth access_token 仅停留在服务端，绝不下发浏览器。
 * 2. 回调优先读取实测参数 authorization_code（同时兼容 code）。
 * 3. /access_token 与 /user 响应中业务字段 code: 20000 表示成功，以核心对象存在为准。
 * 4. uid 为 int64（可能超过 JS 安全整数），在 JSON 解析前无损提取为字符串。
 * 5. 浏览器仅持有 HttpOnly 会话 Cookie，退出或过期时彻底清理服务端映射。
 */

import crypto from 'node:crypto';
import { config } from '../config.js';

export const SESSION_COOKIE = 'eu_zhihu_sid';
const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_SESSIONS = 1000;

/** 内存会话存储（本地兜底）+ 无状态 HMAC-SHA256 签名 Cookie（适配 CloudBase 多实例无状态云函数） */
const sessions = new Map();
/** 短期授权 state 校验表（本地兜底） */
const pendingStates = new Map();

function getSigningSecret() {
  return config.zhihuOAuth.appKey || 'euphemia-local-fallback';
}

function hmacSign(payload) {
  return crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('base64url');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function createSignedState() {
  const body = `${Date.now().toString(36)}.${crypto.randomBytes(10).toString('hex')}`;
  return `${body}.${hmacSign(`st:${body}`)}`;
}

function createSignedSessionToken(user, expiresAt) {
  const payload = Buffer.from(JSON.stringify({ u: user, exp: expiresAt }), 'utf8').toString('base64url');
  const sig = hmacSign(`sid:${payload}`);
  return `v1.${payload}.${sig}`;
}

function parseSignedSessionToken(token) {
  if (typeof token !== 'string' || !token.startsWith('v1.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!safeEqual(sig, hmacSign(`sid:${payload}`))) return null;
  try {
    const obj = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!obj || !obj.u || !obj.exp || obj.exp <= Date.now()) return null;
    return { user: obj.u, expiresAt: obj.exp };
  } catch {
    return null;
  }
}

export function isOAuthConfigured() {
  return Boolean(config.zhihuOAuth.appId && config.zhihuOAuth.appKey);
}

/** 根据请求动态推导默认回调地址（若显式配置了 ZHIHU_OAUTH_REDIRECT_URI 则强制优先） */
export function resolveRedirectUri(req) {
  if (config.zhihuOAuth.redirectUri) return config.zhihuOAuth.redirectUri;
  const proto =
    (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() ||
    (req.socket?.encrypted ? 'https' : 'http');
  const host = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
    .split(',')[0]
    .trim();
  return `${proto}://${host}/api/auth/zhihu/callback`;
}

export function isHttpsRequest(req) {
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https' || Boolean(req.socket?.encrypted);
}

export function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function pruneExpired() {
  const now = Date.now();
  for (const [sid, s] of sessions.entries()) {
    if (s.expiresAt <= now) sessions.delete(sid);
  }
  for (const [st, exp] of pendingStates.entries()) {
    if (exp <= now) pendingStates.delete(st);
  }
}

export function buildAuthorizeUrl(req) {
  pruneExpired();
  const redirectUri = resolveRedirectUri(req);
  const state = createSignedState();
  pendingStates.set(state, Date.now() + STATE_TTL_MS);

  const u = new URL(config.zhihuOAuth.authorizeUrl);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('app_id', config.zhihuOAuth.appId);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('state', state);
  return { url: u.toString(), state, redirectUri };
}

/**
 * 若回调携带了 state，必须校验其有效性；
 * 按官方实测说明，知乎 OAuth 当前可能不回传 state，无 state 时不误拦。
 */
export function verifyOptionalState(state) {
  if (!state) return true;
  const exp = pendingStates.get(state);
  if (exp) {
    pendingStates.delete(state);
    return exp > Date.now();
  }
  // 跨无状态云函数实例验签
  const parts = String(state).split('.');
  if (parts.length === 3) {
    const [ts36, nonce, sig] = parts;
    const body = `${ts36}.${nonce}`;
    const ts = parseInt(ts36, 36);
    if (Number.isFinite(ts) && Date.now() - ts <= STATE_TTL_MS && safeEqual(sig, hmacSign(`st:${body}`))) {
      return true;
    }
  }
  return false;
}

/** 无损提取 int64 uid，避免 JSON.parse 丢失最后几位精度 */
function parseUserJsonLossless(rawText) {
  const uidMatch = rawText.match(/"uid"\s*:\s*(\d+)/);
  const parsed = JSON.parse(rawText);
  const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!payload || typeof payload !== 'object') return null;

  const uid = uidMatch ? uidMatch[1] : payload.uid != null ? String(payload.uid) : '';
  const hashId = typeof payload.hash_id === 'string' ? payload.hash_id : '';
  const fullname = typeof payload.fullname === 'string' ? payload.fullname.trim() : '';
  if (!uid && !hashId && !fullname) return null;

  return {
    uid,
    hashId,
    fullname: fullname || '知乎用户',
    headline: typeof payload.headline === 'string' ? payload.headline : '',
    avatarUrl: typeof payload.avatar_path === 'string' ? payload.avatar_path : '',
    profileUrl: typeof payload.url === 'string' ? payload.url : '',
  };
}

export async function exchangeCodeForSession(code, redirectUri) {
  const form = new URLSearchParams();
  form.set('app_id', config.zhihuOAuth.appId);
  form.set('app_key', config.zhihuOAuth.appKey);
  form.set('grant_type', 'authorization_code');
  form.set('redirect_uri', redirectUri);
  form.set('code', code);

  const tokenRes = await fetch(config.zhihuOAuth.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    signal: AbortSignal.timeout(config.timeouts.zhihuApiMs),
  });
  const tokenText = await tokenRes.text();
  let tokenJson = null;
  try {
    tokenJson = JSON.parse(tokenText);
  } catch {
    throw new Error('TOKEN_INVALID_JSON');
  }
  const tokenData = tokenJson?.data && typeof tokenJson.data === 'object' ? tokenJson.data : tokenJson;
  const accessToken = tokenData?.access_token;
  if (!tokenRes.ok || !accessToken) {
    throw new Error(`TOKEN_EXCHANGE_FAILED_${tokenRes.status}`);
  }

  const expiresInSec = Number(tokenData?.expires_in) || Math.floor(config.zhihuOAuth.sessionTtlMs / 1000);

  const userRes = await fetch(config.zhihuOAuth.userUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(config.timeouts.zhihuApiMs),
  });
  const userText = await userRes.text();
  if (!userRes.ok) {
    throw new Error(`USER_PROFILE_FAILED_${userRes.status}`);
  }
  let user = null;
  try {
    user = parseUserJsonLossless(userText);
  } catch {
    throw new Error('USER_PROFILE_INVALID_JSON');
  }
  if (!user) {
    throw new Error('USER_PROFILE_EMPTY');
  }

  pruneExpired();
  if (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (oldestKey) sessions.delete(oldestKey);
  }

  const ttlMs = Math.min(expiresInSec * 1000, config.zhihuOAuth.sessionTtlMs);
  const expiresAt = Date.now() + ttlMs;
  const sid = createSignedSessionToken(user, expiresAt);
  sessions.set(sid, {
    accessToken,
    user,
    createdAt: Date.now(),
    expiresAt,
  });

  return { sid, user, maxAgeSec: Math.max(60, Math.floor(ttlMs / 1000)) };
}

export function getSessionFromRequest(req) {
  pruneExpired();
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE];
  if (!sid) return null;
  const session = sessions.get(sid);
  if (session && session.expiresAt > Date.now()) {
    return { sid, user: session.user, expiresAt: session.expiresAt };
  }
  if (session) sessions.delete(sid);
  // 跨无状态云函数实例自动验签恢复公开用户态（绝不含 access_token）
  const stateless = parseSignedSessionToken(sid);
  if (stateless) {
    return { sid, user: stateless.user, expiresAt: stateless.expiresAt };
  }
  return null;
}

export function destroySessionFromRequest(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE];
  if (sid) sessions.delete(sid);
}

export function formatSessionCookie(sid, maxAgeSec, secure) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(sid)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function formatClearCookie(secure) {
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
