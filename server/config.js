/**
 * Euphemia —— 配置读取与校验（M0）
 *
 * 设计原则：
 * 1. 所有密钥只从环境变量读取，永不写入源码、日志、前端响应。
 * 2. 缺失关键变量时给出「变量名级」诊断，绝不打印变量值。
 * 3. 探针模式下允许缺省，便于 M0 验证 AI Works 是否注入环境变量。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** 零依赖本地 .env 自动加载（仅补充未在系统环境中设置的变量，绝不覆盖平台注入值） */
(function loadLocalDotEnv() {
  try {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const envPath = path.resolve(dir, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !process.env[key]) process.env[key] = val;
    }
  } catch {}
})();

const readEnv = (name) => {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
};

/** 运行时必需的环境变量（M0 探针阶段全部可缺省） */
const REQUIRED = ['ZHIHU_ACCESS_SECRET'];
/** 自由输入诊断所需的 LLM 配置（OpenAI 兼容协议） */
const LLM_REQUIRED = ['LLM_BASE_URL', 'LLM_API_KEY', 'LLM_MODEL'];

/**
 * 对密钥只暴露「是否已配置 + 长度 + 首尾各 2 位」的脱敏指纹。
 * 用于 M0 探针向开发者证明环境变量确实被注入，同时不泄露内容。
 */
function fingerprint(value) {
  if (!value) return { configured: false };
  const masked =
    value.length <= 4
      ? '*'.repeat(value.length)
      : `${value.slice(0, 2)}${'*'.repeat(Math.min(8, value.length - 4))}${value.slice(-2)}`;
  return { configured: true, length: value.length, masked };
}

export const config = {
  port: Number(readEnv('PORT') || 3000),
  nodeEnv: readEnv('NODE_ENV') || 'development',

  // 后端独立部署时，前端需要知道 API 地址（分离架构）
  apiBaseUrl: readEnv('API_BASE_URL') || '',

  // 允许的前端来源；分离部署时填 AI Works 的域名
  corsOrigins: (readEnv('CORS_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  zhihu: {
    accessSecret: readEnv('ZHIHU_ACCESS_SECRET'),
    baseUrl: readEnv('ZHIHU_API_BASE') || 'https://developer.zhihu.com',
    // 知乎站内搜索上限 10（服务端会截断），全网搜索上限 20
    zhihuSearchMax: 10,
    globalSearchMax: 20,
  },

  zhihuOAuth: {
    appId: readEnv('ZHIHU_OAUTH_APP_ID'),
    appKey: readEnv('ZHIHU_OAUTH_APP_KEY'),
    redirectUri: readEnv('ZHIHU_OAUTH_REDIRECT_URI'),
    authorizeUrl: readEnv('ZHIHU_OAUTH_AUTHORIZE_URL') || 'https://openapi.zhihu.com/authorize',
    tokenUrl: readEnv('ZHIHU_OAUTH_TOKEN_URL') || 'https://openapi.zhihu.com/access_token',
    userUrl: readEnv('ZHIHU_OAUTH_USER_URL') || 'https://openapi.zhihu.com/user',
    sessionTtlMs: Number(readEnv('SESSION_TTL_MS') || 24 * 60 * 60 * 1000),
  },

  llm: {
    baseUrl: readEnv('LLM_BASE_URL'),
    apiKey: readEnv('LLM_API_KEY'),
    model: readEnv('LLM_MODEL'),
    timeoutMs: Number(readEnv('LLM_TIMEOUT_MS') || 45000),
  },

  rateLimit: {
    // 单 IP 每小时校准次数（保护知乎 API 额度，同时兼容评审期共享出口 IP）
    windowMs: Number(readEnv('RATE_LIMIT_WINDOW_MS') || 60 * 60 * 1000),
    max: Number(readEnv('RATE_LIMIT_MAX') || 40),
  },

  timeouts: {
    zhihuApiMs: Number(readEnv('ZHIHU_API_TIMEOUT_MS') || 8000),
    // 单路检索硬超时：任一来源卡顿都不得拖垮整体响应
    searchLegMs: Number(readEnv('SEARCH_LEG_TIMEOUT_MS') || 6000),
    // 整体检索阶段的兜底上限（所有并发腿共享）
    searchTotalMs: Number(readEnv('SEARCH_TOTAL_TIMEOUT_MS') || 7000),
  },
};

/**
 * 启动自检：返回结构化的配置状态，供日志与 /api/health 使用。
 * 不抛异常，交由调用方决定如何处理。
 */
export function inspectConfig() {
  const missing = REQUIRED.filter((k) => !readEnv(k));
  const missingLlm = LLM_REQUIRED.filter((k) => !readEnv(k));
  return {
    node: process.version,
    nodeEnv: config.nodeEnv,
    port: config.port,
    missing,
    missingLlm,
    canCallZhihu: missing.length === 0,
    canGenerate: missing.length === 0 && missingLlm.length === 0,
    canZhihuOAuth: Boolean(config.zhihuOAuth.appId && config.zhihuOAuth.appKey),
    llm: {
      baseUrl: config.llm.baseUrl ? fingerprint(config.llm.baseUrl) : { configured: false },
      apiKey: fingerprint(config.llm.apiKey),
      model: config.llm.model || null,
    },
  };
}

/** 仅供探针使用：证明环境变量是否注入，不泄露内容 */
export function envProbe() {
  const names = [
    'PORT',
    'NODE_ENV',
    'API_BASE_URL',
    'CORS_ORIGINS',
    'ZHIHU_ACCESS_SECRET',
    'ZHIHU_OAUTH_APP_ID',
    'ZHIHU_OAUTH_APP_KEY',
    'ZHIHU_OAUTH_REDIRECT_URI',
    'LLM_BASE_URL',
    'LLM_API_KEY',
    'LLM_MODEL',
  ];
  const out = {};
  for (const name of names) {
    out[name] = fingerprint(readEnv(name));
  }
  return out;
}
