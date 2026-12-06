/**
 * 静态数据接口（M0）
 *
 * 为什么走接口而不是让前端直接读 /data/*.json：
 * 1. 统一响应结构，前端只需处理一种解析路径；
 * 2. 预留 schemaVersion 校验与缓存策略；
 * 3. 分离部署时前端可跨域取同一份数据。
 *
 * 注意：真实评分路径下前端仍会预加载并在本地缓存，接口只是数据来源。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { sendJson } from '../lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'public', 'data');

/** 带短 TTL 的进程内缓存，避免每次请求都读盘 */
const cache = new Map();
const TTL_MS = 60 * 1000;

async function loadJson(name) {
  const hit = cache.get(name);
  const now = Date.now();
  if (hit && hit.expiresAt > now) return hit.value;

  const file = path.join(DATA_DIR, name);
  const raw = await fs.readFile(file, 'utf8');
  const value = JSON.parse(raw);
  cache.set(name, { value, expiresAt: now + TTL_MS });
  return value;
}

async function serveData(res, fileName) {
  try {
    const data = await loadJson(fileName);
    sendJson(res, 200, { ok: true, data });
  } catch (err) {
    console.error(`[data] failed to load ${fileName}: ${err?.code || err?.message}`);
    sendJson(res, 500, {
      ok: false,
      error: {
        code: err?.code === 'ENOENT' ? 'DATA_MISSING' : 'DATA_INVALID',
        message:
          err?.code === 'ENOENT'
            ? `数据文件缺失：${fileName}`
            : `数据文件解析失败：${fileName}`,
      },
    });
  }
}

export async function handlePresets(req, res) {
  await serveData(res, 'presets.json');
}

export async function handleAtlas(req, res) {
  await serveData(res, 'atlas.json');
}
