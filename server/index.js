/**
 * Euphemia —— 轻后端入口（M0 骨架）
 *
 * 特性：
 * - 零运行时依赖（仅 Node 标准库），最大化 AI Works 云端构建成功率
 * - 同时托管 public/ 静态资源与 /api/* 接口
 * - 支持分离部署：通过 CORS_ORIGINS 允许前端托管在其他域名
 *
 * 设计取舍：M0 阶段不引入 Express/Fastify。
 * 目的不是炫技，而是把部署验证的变量收敛到「AI Works 是否支持 Node 进程」
 * 这一个因素上——如果连零依赖服务都跑不起来，问题一定在平台侧而非依赖树。
 */

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { config, inspectConfig } from './config.js';
import { handleHealth, handleProbe } from './routes/health.js';
import { handlePresets, handleAtlas } from './routes/data.js';
import { handleCalibrate } from './routes/calibrate.js';
import { handleAuditImage } from './routes/auditImage.js';
import {
  handleAuthMe,
  handleZhihuLogin,
  handleZhihuCallback,
  handleAuthLogout,
} from './routes/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

/** ---------- CORS ---------- */
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  // 空配置时同源部署，无需 CORS；配置后按白名单放行
  if (config.corsOrigins.length === 0) return;
  if (config.corsOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
}

/** ---------- 响应工具 ---------- */
export function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

/** ---------- 静态资源 ---------- */
async function serveStatic(req, res, pathname) {
  // 归一化并阻断路径穿越
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  const target = path.resolve(PUBLIC_DIR, rel === '' ? 'index.html' : rel);

  if (!target.startsWith(PUBLIC_DIR)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  let filePath = target;
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
  } catch {
    // 单页应用回退：无扩展名路径交给 index.html
    if (!path.extname(rel)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      sendText(res, 404, 'Not Found');
      return;
    }
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      sendText(res, 404, 'Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const isHtml = ext === '.html';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': info.size,
      // HTML 不缓存（便于评审期快速更新），静态数据短缓存
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=300',
    });
    createReadStream(filePath).pipe(res);
  } catch {
    sendText(res, 404, 'Not Found');
  }
}

/** ---------- 请求体 ---------- */
export function readJsonBody(req, limitBytes = 4 * 1024 * 1024) {
  return readBody(req, limitBytes);
}

function readBody(req, limitBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(Object.assign(new Error('PAYLOAD_TOO_LARGE'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('INVALID_JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

/** ---------- 路由 ---------- */
const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  applyCors(req, res);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    if (pathname === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
      if (req.method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end();
        return;
      }
      return await handleHealth(req, res);
    }
    if (pathname === '/api/probe' && (req.method === 'GET' || req.method === 'HEAD')) {
      if (req.method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end();
        return;
      }
      return await handleProbe(req, res);
    }
    if (pathname === '/api/presets' && req.method === 'GET') {
      return await handlePresets(req, res);
    }
    if (pathname === '/api/atlas' && req.method === 'GET') {
      return await handleAtlas(req, res);
    }
    if (pathname === '/api/auth/me' && req.method === 'GET') {
      return await handleAuthMe(req, res);
    }
    if (pathname === '/api/auth/zhihu/login' && req.method === 'GET') {
      return await handleZhihuLogin(req, res);
    }
    if (pathname === '/api/auth/zhihu/callback' && req.method === 'GET') {
      return await handleZhihuCallback(req, res, url);
    }
    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      return await handleAuthLogout(req, res);
    }
    if (pathname === '/api/mcp/schema' && req.method === 'GET') {
      return sendJson(res, 200, {
        name: 'calibrate_cross_cultural_copy',
        version: '1.2.0',
        description:
          '出海文案与产品方案发布前的跨文化风控网关。并行检索知乎一线经验与海外公开语境，经 URL 白名单强校验后输出分级风险、当地读法、改写建议与 Release Gate 放行判定。',
        endpoint: '/api/calibrate',
        method: 'POST',
        inputSchema: {
          type: 'object',
          required: ['text', 'market'],
          properties: {
            text: { type: 'string', minLength: 10, maxLength: 2000 },
            market: { type: 'string', enum: ['japan', 'korea', 'sea', 'us_eu', 'mena'] },
            category: { type: 'string', enum: ['hardware_3c', 'consumer_goods', 'beauty', 'food', 'other'], default: 'other' },
            channel: { type: 'string', enum: ['general', 'packaging', 'kickstarter', 'amazon', 'social_ad', 'b2b_inquiry'], default: 'general' },
          },
        },
      });
    }
    if (pathname === '/api/audit-image') {
      if (req.method !== 'POST') {
        return sendJson(res, 405, { Code: 405, Message: 'Method Not Allowed' });
      }
      return await handleAuditImage(req, res);
    }
    if (pathname === '/api/calibrate') {
      if (req.method !== 'POST') {
        return sendJson(res, 405, { Code: 405, Message: 'Method Not Allowed' });
      }
      const body = await readBody(req);
      return await handleCalibrate(req, res, body);
    }
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { Code: 404, Message: 'API Not Found' });
    }
    return await serveStatic(req, res, pathname);
  } catch (err) {
    const status = err?.status || 500;
    // 日志只记录错误类型与路径，不记录请求体（可能含用户文案）
    console.error(`[error] ${req.method} ${pathname} → ${err?.message || 'unknown'}`);
    if (!res.headersSent) {
      sendJson(res, status, {
        Code: status,
        Message:
          status === 413
            ? '请求内容过大，请缩短文案后重试'
            : status === 400
              ? '请求体不是合法 JSON'
              : '服务内部错误，请稍后重试',
      });
    }
  } finally {
    const ms = Date.now() - started;
    if (pathname.startsWith('/api/')) {
      console.log(`[api] ${req.method} ${pathname} ${res.statusCode} ${ms}ms`);
    }
  }
});

const info = inspectConfig();
server.listen(config.port, '0.0.0.0', () => {
  console.log('─'.repeat(58));
  console.log('Euphemia server started (M0 skeleton)');
  console.log(`  node        : ${info.node}`);
  console.log(`  env         : ${info.nodeEnv}`);
  console.log(`  listening   : 0.0.0.0:${config.port}`);
  console.log(`  static dir  : ${PUBLIC_DIR}`);
  console.log(`  zhihu api   : ${info.canCallZhihu ? 'configured' : `missing ${info.missing.join(', ')}`}`);
  console.log(`  zhihu oauth : ${info.canZhihuOAuth ? 'configured' : 'optional (not configured)'}`);
  console.log(`  llm         : ${info.canGenerate ? 'configured' : `missing ${info.missingLlm.join(', ')}`}`);
  console.log(`  cors origins: ${config.corsOrigins.length ? config.corsOrigins.join(', ') : '(same-origin only)'}`);
  console.log('─'.repeat(58));
});

const shutdown = () => {
  console.log('[server] shutting down');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
