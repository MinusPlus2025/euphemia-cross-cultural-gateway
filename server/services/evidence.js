/**
 * 证据归并 + 来源强校验（M0）
 *
 * 这里是整个产品可信度的底线：
 * LLM 可以组织语言，但绝不允许发明来源。
 * 任何 evidence.url 不在本次真实检索结果集合内的，一律剔除。
 */

/** 简单归一化：去协议、去查询串、去尾斜杠，用于跨源去重与校验 */
export function normalizeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const u = new URL(url.trim());
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * 归并多源结果：按归一化 URL 去重，保留得分更高的那条。
 * 同一内容在知乎与全网都出现时，优先保留知乎来源（一手经验优先）。
 */
export function mergeEvidence(lists = []) {
  const map = new Map();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const key = normalizeUrl(item.url);
      if (!key) continue;

      const scored = { ...item, score: scoreItem(item) };
      const existing = map.get(key);

      if (!existing) {
        map.set(key, scored);
        continue;
      }
      // 知乎来源优先；同源则保留得分高的
      const preferZhihu = item.source === 'zhihu' && existing.source !== 'zhihu';
      if (preferZhihu || (item.source === existing.source && scored.score > existing.score)) {
        map.set(key, { ...scored, source: preferZhihu ? 'zhihu' : existing.source });
      }
    }
  }

  return [...map.values()].sort((a, b) => b.score - a.score);
}

function scoreItem(item) {
  let s = 0;
  if (item.source === 'zhihu') s += 3;        // 一手经验优先
  if (item.excerpt && item.excerpt.length > 120) s += 2;
  if (item.excerpt && item.excerpt.length > 300) s += 1;
  s += Math.min(4, Math.log10((item.voteUpCount || 0) + 1) * 2);
  s += Math.min(2, Math.log10((item.commentCount || 0) + 1));
  return Math.round(s * 100) / 100;
}

/**
 * 强校验：过滤掉不属于本次检索结果集的引用。
 * @param {Array} evidence LLM 产出的 evidence 数组
 * @param {Array} pool 本次真实检索到的全部条目
 * @returns {{kept:Array, dropped:Array}}
 */
export function validateEvidence(evidence = [], pool = []) {
  const poolKeys = new Set(pool.map((p) => normalizeUrl(p.url)).filter(Boolean));
  const poolByKey = new Map(pool.map((p) => [normalizeUrl(p.url), p]));

  const kept = [];
  const dropped = [];

  for (const ev of Array.isArray(evidence) ? evidence : []) {
    const key = normalizeUrl(ev?.url);
    if (!key) {
      dropped.push({ reason: 'INVALID_URL', url: ev?.url ?? null });
      continue;
    }
    if (!poolKeys.has(key)) {
      dropped.push({ reason: 'NOT_IN_RETRIEVED_POOL', url: ev.url });
      continue;
    }
    const source = poolByKey.get(key);
    // 强制用检索结果的真实元信息覆盖，防止 LLM 篡改标题与作者
    kept.push({
      title: source.title || ev.title || '',
      author: source.author || ev.author || '',
      url: source.url,                        // 用真实 URL（含 UTM）
      excerpt: ev.excerpt || source.excerpt || '',
      source: source.source,                  // 'zhihu' | 'web'，由数据决定不由 LLM 决定
      contentType: source.contentType || '',
      voteUpCount: source.voteUpCount || 0,
    });
  }

  return { kept, dropped };
}

/** 按 source 分组，供前端双源分栏渲染 */
export function groupBySource(evidenceList = []) {
  const groups = { zhihu: [], web: [], rule: [] };
  for (const ev of evidenceList) {
    const key = ev.source === 'zhihu' || ev.source === 'web' ? ev.source : 'rule';
    groups[key].push(ev);
  }
  return groups;
}
