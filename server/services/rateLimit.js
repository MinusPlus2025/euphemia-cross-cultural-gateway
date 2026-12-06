/**
 * 内存级 IP 限流（M0）
 *
 * 目的：保护知乎开放平台额度，防止评审期或恶意刷量打空当日配额。
 *
 * 取舍说明：
 * - 不引入 redis / 外部存储，符合「不引入独立数据库」约束；
 * - 进程重启后计数清零，对黑客松场景完全可接受；
 * - 采用固定窗口（非滑动窗口），实现简单、行为可预测。
 */

import { config } from '../config.js';

/** Map<ip, { count, resetAt }> */
const buckets = new Map();
/** Map<ip, lastSeen> 用于清理长期不活跃的条目 */
const lastSeen = new Map();

const MAX_TRACKED_IPS = 5000;

/** 从请求头提取客户端 IP（考虑反向代理场景） */
export function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    // 取第一个（最接近客户端）地址
    return xff.split(',')[0].trim();
  }
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real.length > 0) return real.trim();
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * 检查并消费一次配额。
 * @returns {{allowed:boolean, limit:number, remaining:number, resetAt:number, retryAfterSec:number}}
 */
export function consume(ip) {
  const now = Date.now();
  const { windowMs, max } = config.rateLimit;

  let bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(ip, bucket);
  }

  bucket.count += 1;
  lastSeen.set(ip, now);

  // 轻量清理：条目过多时剔除过期与最久未使用的
  if (buckets.size > MAX_TRACKED_IPS) {
    for (const [key, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(key);
    }
    if (buckets.size > MAX_TRACKED_IPS) {
      const doomed = [...lastSeen.entries()].sort((a, b) => a[1] - b[1]).slice(0, Math.floor(MAX_TRACKED_IPS / 4));
      for (const [key] of doomed) {
        buckets.delete(key);
        lastSeen.delete(key);
      }
    }
  }

  const allowed = bucket.count <= max;
  return {
    allowed,
    limit: max,
    remaining: Math.max(0, max - bucket.count),
    resetAt: bucket.resetAt,
    retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

/** 只读查询，不消费配额（用于 /api/health 展示） */
export function peek(ip) {
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    return { limit: config.rateLimit.max, remaining: config.rateLimit.max, resetAt: now + config.rateLimit.windowMs };
  }
  return {
    limit: config.rateLimit.max,
    remaining: Math.max(0, config.rateLimit.max - bucket.count),
    resetAt: bucket.resetAt,
  };
}
