/**
 * HTTP 响应工具
 *
 * 独立成模块而非放在 index.js 中，避免「入口 ↔ 路由」的循环引用。
 */

export function sendJson(res, status, payload) {
  if (res.headersSent || res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

export function sendText(res, status, text) {
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

export function sendBuffer(res, status, buffer, contentType, cacheControl = 'public, max-age=300') {
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': buffer.length,
    'Cache-Control': cacheControl,
  });
  res.end(buffer);
}
