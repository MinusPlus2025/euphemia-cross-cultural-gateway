/**
 * 进程内 TTL 缓存（M0）
 *
 * 目的：同一文案重复校准不重复烧额度。
 * 约束：无外部依赖，符合「不引入独立数据库」；进程重启即失效，可接受。
 */

const store = new Map();
const MAX_ENTRIES = 500;

export function cacheKey(parts) {
  // 使用轻量哈希避免超长 key 撑爆内存
  const raw = JSON.stringify(parts);
  let h = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    h = ((h << 5) + h + raw.charCodeAt(i)) | 0;
  }
  return `k${(h >>> 0).toString(36)}`;
}

export function get(key) {
  const hit = store.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  // 真 LRU：命中后刷新到 Map 尾部，优先淘汰最久未使用的条目
  store.delete(key);
  store.set(key, hit);
  return hit.value;
}

export function set(key, value, ttlMs = 30 * 60 * 1000) {
  if (store.size >= MAX_ENTRIES) {
    // 先清过期项，仍超限则淘汰最早写入的
    const now = Date.now();
    for (const [k, v] of store) {
      if (v.expiresAt <= now) store.delete(k);
    }
    if (store.size >= MAX_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest) store.delete(oldest);
    }
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function stats() {
  return { size: store.size, max: MAX_ENTRIES };
}
