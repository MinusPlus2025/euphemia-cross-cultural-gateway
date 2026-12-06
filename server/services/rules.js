/**
 * 规则库降级诊断（M0）
 *
 * 用途：当双源检索完全不可用（超时/额度耗尽/无凭证）时，
 * 用本地规则库给出「标注为通用规则」的诊断，而不是返回空结果或假装成功。
 *
 * 诚实性要求：
 * - 所有产出的 evidence 的 source 一律为 'rule'；
 * - 前端会渲染为「通用规则」标签，不得冒充知乎或全网来源；
 * - meta.mode 固定为 'degraded_rules'。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RULES_PATH = path.resolve(__dirname, '..', '..', 'public', 'data', 'rules.json');

let cachedRules = null;

async function loadRules() {
  if (cachedRules) return cachedRules;
  try {
    const raw = await fs.readFile(RULES_PATH, 'utf8');
    cachedRules = JSON.parse(raw).rules || [];
  } catch (err) {
    console.warn(`[rules] 加载失败：${err?.code || err?.message}`);
    cachedRules = [];
  }
  return cachedRules;
}

/**
 * 按目标市场 + 关键词命中生成降级诊断。
 * @returns {Promise<{risks:Array, verdict:string, matched:number}>}
 */
export async function diagnoseByRules({ text = '', market = 'us_eu' } = {}) {
  const rules = await loadRules();
  const lower = text.toLowerCase();

  const hits = [];
  for (const rule of rules) {
    if (rule.market !== market) continue;
    // 命中任一关键词即视为该规则可能适用
    const hitPatterns = (rule.pattern || []).filter((p) =>
      lower.includes(String(p).toLowerCase()),
    );
    if (hitPatterns.length === 0) continue;
    hits.push({ rule, hitPatterns });
  }

  const risks = hits.map(({ rule, hitPatterns }, idx) => ({
    id: `rule-${idx + 1}`,
    level: rule.level || 'medium',
    blindSpotType: rule.blindSpotType,
    originalExpression: hitPatterns[0],
    localReading: rule.localReading,
    why: rule.why,
    suggestion: rule.suggestion,
    evidence: [],
    evidenceGrouped: { zhihu: [], web: [], rule: [rule] },
  }));

  // 确定性构建降级校准文本（替换命中词为合规建议），保障协同画布与海外样机实时联动
  let calibratedFullText = text;
  for (const { rule, hitPatterns } of hits) {
    const target = hitPatterns[0];
    if (!target) continue;
    const shortFix = String(rule.suggestion || '').split(/[，。；]/)[0] || '合规替代表述';
    const re = new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    calibratedFullText = calibratedFullText.replace(re, `【${shortFix}】`);
  }

  const highCount = risks.filter((r) => r.level === 'high').length;
  const verdict = risks.length
    ? `规则引擎命中 ${risks.length} 处合规与文化风险（高危 ${highCount} 项），建议发布前完成替换。`
    : '当前市场确定性规则库未命中已知高危红线，建议接入实时双源检索做深度语境复核。';

  const marketNames = { japan: '日本', korea: '韩国', sea: '东南亚', us_eu: '欧美', mena: '中东' };
  const mLabel = marketNames[market] || market;
  const riskBullets = risks.map((r, i) => `${i + 1}. **${r.originalExpression}** → ${r.localReading}\n   - 建议改为：${r.suggestion}`).join('\n');

  const drafts = risks.length
    ? {
        retrospective: `# 出海 ${mLabel} 市场发布前跨文化风控复盘\n\n## 原始方案\n> ${text.slice(0, 300)}\n\n## 拦截到的核心风险（共 ${risks.length} 项）\n${riskBullets}\n\n## 校准建议版\n> ${calibratedFullText.slice(0, 400)}`,
        question: `【向知乎出海答主求助】准备进入 ${mLabel} 市场，文案中涉及「${risks.map((r) => r.originalExpression).join('、')}」等表达，除了已识别的法规/文化禁忌外，在当地一线运营中还有哪些容易踩坑的隐性雷区？`,
      }
    : { retrospective: '', question: '' };

  return { risks, verdict, matched: risks.length, calibratedFullText, drafts };
}
