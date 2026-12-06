/**
 * Euphemia —— 知乎 OAuth 2.0 路由
 *
 * GET  /api/auth/me             获取当前会话状态与脱敏用户信息（永不暴露 token）
 * GET  /api/auth/zhihu/login    重定向到知乎 OAuth 授权页
 * GET  /api/auth/zhihu/callback 接收 authorization_code 换取会话并跳回工作台
 * POST /api/auth/logout         销毁服务端会话并清除 HttpOnly Cookie
 */

import { sendJson } from '../index.js';
import {
  buildAuthorizeUrl,
  destroySessionFromRequest,
  exchangeCodeForSession,
  formatClearCookie,
  formatSessionCookie,
  getSessionFromRequest,
  isHttpsRequest,
  isOAuthConfigured,
  resolveRedirectUri,
  verifyOptionalState,
} from '../services/oauth.js';

function redirect(res, location, cookieHeader) {
  const headers = {
    Location: location,
    'Cache-Control': 'no-store',
  };
  if (cookieHeader) headers['Set-Cookie'] = cookieHeader;
  res.writeHead(302, headers);
  res.end();
}

export async function handleAuthMe(req, res) {
  const session = getSessionFromRequest(req);
  return sendJson(res, 200, {
    configured: isOAuthConfigured(),
    authenticated: Boolean(session),
    user: session ? session.user : null,
  });
}

export async function handleZhihuLogin(req, res) {
  if (!isOAuthConfigured()) {
    return redirect(res, '/?auth_notice=unconfigured');
  }
  const { url } = buildAuthorizeUrl(req);
  return redirect(res, url);
}

export async function handleZhihuCallback(req, res, url) {
  if (!isOAuthConfigured()) {
    return redirect(res, '/?auth_notice=unconfigured');
  }

  // 按知乎 OAuth 实测协议优先读取 authorization_code，同时兼容 code
  const code = url.searchParams.get('authorization_code') || url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const errParam = url.searchParams.get('error');

  if (errParam) {
    return redirect(res, '/?auth_notice=denied');
  }
  if (!code) {
    return redirect(res, '/?auth_notice=missing_code');
  }
  if (!verifyOptionalState(state)) {
    return redirect(res, '/?auth_notice=invalid_state');
  }

  try {
    const redirectUri = resolveRedirectUri(req);
    const { sid, maxAgeSec } = await exchangeCodeForSession(code, redirectUri);
    const cookie = formatSessionCookie(sid, maxAgeSec, isHttpsRequest(req));
    return redirect(res, '/?auth_notice=success', cookie);
  } catch (err) {
    // 日志仅记录错误码，不输出 code / token / 密钥
    console.error(`[auth] zhihu callback failed → ${err?.message || 'unknown'}`);
    return redirect(res, '/?auth_notice=failed');
  }
}

export async function handleAuthLogout(req, res) {
  destroySessionFromRequest(req);
  res.setHeader('Set-Cookie', formatClearCookie(isHttpsRequest(req)));
  return sendJson(res, 200, { ok: true, authenticated: false });
}
