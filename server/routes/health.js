/**
 * 健康检查与部署探针（M0 核心）
 *
 * /api/health  —— 通用健康检查，返回配置完整性（不含任何密钥值）
 * /api/probe   —— 部署能力探针，专门用于回答 M0 的三个问题：
 *                  1. AI Works 是否运行了 Node 进程？
 *                  2. 是否注入了自定义环境变量？
 *                  3. 容器内可写文件系统吗（部分平台只读）？
 */

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

import { config, inspectConfig, envProbe } from '../config.js';
import { sendJson } from '../lib/http.js';

export async function handleHealth(req, res) {
  const info = inspectConfig();
  sendJson(res, 200, {
    ok: true,
    service: 'euphemia',
    stage: 'M0-skeleton',
    time: new Date().toISOString(),
    // 只暴露能力布尔值与变量名，绝不暴露变量值
    capabilities: {
      zhihuSearch: info.canCallZhihu,
      llmDiagnose: info.canGenerate,
    },
    missing: info.missing,
    missingLlm: info.missingLlm,
    rateLimit: config.rateLimit,
  });
}

/**
 * 探针：验证平台运行时能力。
 * 该接口在编码完成后应当保留但限制访问（或整体下线），此处 M0 阶段全开。
 */
export async function handleProbe(req, res) {
  const results = {};

  // 1. Node 进程
  results.runtime = {
    ok: true,
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    pid: process.pid,
    uptimeSec: Math.round(process.uptime()),
    cwd: process.cwd(),
    env: config.nodeEnv,
  };

  // 2. 环境变量注入
  const env = envProbe();
  const injected = Object.entries(env)
    .filter(([, v]) => v.configured)
    .map(([k]) => k);
  results.envVars = {
    ok: injected.length > 0,
    injected,
    detail: env,
    note: '仅展示脱敏指纹（是否配置/长度/首尾 2 位），不返回原始值',
  };

  // 3. 文件系统可写性（影响缓存与预生成数据落盘）
  const writeTarget = path.join(os.tmpdir(), `euphemia-probe-${process.pid}.txt`);
  try {
    await fs.writeFile(writeTarget, `probe ${Date.now()}`, 'utf8');
    await fs.unlink(writeTarget);
    results.filesystem = { ok: true, writableTmp: true, tmpdir: os.tmpdir() };
  } catch (err) {
    results.filesystem = {
      ok: false,
      writableTmp: false,
      tmpdir: os.tmpdir(),
      error: err?.code || 'unknown',
    };
  }

  // 4. 静态资源是否随工程包上传（按源码相对路径解析，不依赖启动 cwd）
  try {
    const publicDir = path.resolve(__dirname, '..', '..', 'public');
    const entries = await fs.readdir(publicDir);
    results.staticAssets = { ok: true, publicDir, count: entries.length, sample: entries.slice(0, 8) };
  } catch (err) {
    results.staticAssets = {
      ok: false,
      error: err?.code || 'unknown',
      hint: '若为 ENOENT，说明平台的工作目录不是工程根目录，需要调整静态目录解析',
    };
  }

  // 5. 出网能力（能否访问知乎开放平台；不消耗额度，仅探测连通性）
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const started = Date.now();
    const resp = await fetch(`${config.zhihu.baseUrl}/api/v1/healthz`, {
      method: 'GET',
      signal: controller.signal,
    }).catch(() => null);
    clearTimeout(timer);
    results.egress = {
      ok: Boolean(resp),
      // 4xx/5xx 都说明网络可达；只有网络层失败才算不通
      status: resp ? resp.status : null,
      latencyMs: Date.now() - started,
      note: '仅探测网络可达性，未携带凭证，不消耗接口额度',
    };
  } catch (err) {
    results.egress = { ok: false, error: err?.name || 'unknown' };
  }

  const allOk =
    results.runtime.ok && results.envVars.ok && results.filesystem.ok && results.staticAssets.ok && results.egress.ok;

  sendJson(res, 200, {
    ok: allOk,
    stage: 'M0-probe',
    time: new Date().toISOString(),
    results,
    verdict: buildVerdict(results),
  });
}

function buildVerdict(r) {
  const lines = [];
  lines.push(r.runtime.ok ? '✓ Node 进程运行中' : '✗ Node 进程未运行');
  lines.push(
    r.envVars.ok
      ? `✓ 检测到 ${r.envVars.injected.length} 个环境变量已注入`
      : '✗ 未检测到任何自定义环境变量（可能需要在平台侧配置）',
  );
  lines.push(r.filesystem.ok ? '✓ 临时目录可写' : '✗ 临时目录不可写（避免依赖落盘缓存）');
  lines.push(r.staticAssets.ok ? '✓ public/ 静态资源可读' : '✗ public/ 静态资源不可读（检查工作目录）');
  lines.push(r.egress.ok ? '✓ 可访问知乎开放平台' : '✗ 无法访问外网或目标域名');
  return lines;
}
