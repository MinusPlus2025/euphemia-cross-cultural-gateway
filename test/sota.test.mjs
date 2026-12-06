/**
 * Euphemia 欧菲米亚 · 零依赖 SOTA 自动化回归测试套件
 * 运行方式：cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { diagnoseByRules } from '../server/services/rules.js';
import { normalizeUrl, mergeEvidence, validateEvidence } from '../server/services/evidence.js';
import * as cache from '../server/services/cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(__dirname, '..', 'public', 'data');

test('1. 五大市场确定性规则引擎：高危红线精准触发 + 自动改写 + 知乎草稿', async () => {
  const cases = [
    { market: 'japan', text: '日本第一正红色礼盒，送礼更有面子。', minHigh: 2 },
    { market: 'korea', text: '韩国第一爆款四件套礼盒，贺卡采用红字姓名，无需KC认证。', minHigh: 2 },
    { market: 'sea', text: '天然犬粮包装正面印有醒目狗爪印主视觉。', minHigh: 1 },
    { market: 'us_eu', text: 'Cure chronic pain 100% waterproof! Pay via Western Union to personal account.', minHigh: 3 },
    { market: 'mena', text: '模特左手举起红酒杯庆祝圣诞狂欢，周五开会确认订单。', minHigh: 1 },
  ];

  for (const c of cases) {
    const res = await diagnoseByRules({ text: c.text, market: c.market });
    const highCount = res.risks.filter((r) => r.level === 'high').length;
    assert.ok(highCount >= c.minHigh, `${c.market} 应至少命中 ${c.minHigh} 条高风险，实际 ${highCount}`);
    assert.ok(res.calibratedFullText && res.calibratedFullText !== c.text, `${c.market} 应生成校准改写文本`);
    assert.ok(res.drafts?.retrospective?.length > 50, `${c.market} 应生成知乎复盘草稿`);
    assert.ok(res.drafts?.question?.length > 20, `${c.market} 应生成知乎提问草稿`);
  }
});

test('2. 防幻觉 URL 白名单强校验：拦截编造链接 + 归一化保留真实来源 + 覆盖篡改标题', () => {
  const pool = [
    {
      title: '真实知乎原标题',
      author: '真实答主',
      url: 'https://www.zhihu.com/question/123456/',
      excerpt: '一线实操经验',
      source: 'zhihu',
    },
  ];
  const llmOutput = [
    { url: 'https://zhihu.com/question/123456', title: 'LLM篡改的假标题', author: '假作者', excerpt: '引用片段' },
    { url: 'https://fake-hallucinated-domain.example.com/article', title: '编造文章' },
    { url: 'not-a-valid-url', title: '非法链接' },
  ];

  assert.equal(normalizeUrl('https://www.zhihu.com/question/123456/?utm=1'), 'zhihu.com/question/123456');
  const { kept, dropped } = validateEvidence(llmOutput, pool);
  assert.equal(kept.length, 1);
  assert.equal(dropped.length, 2);
  assert.equal(kept[0].title, '真实知乎原标题');
  assert.equal(kept[0].author, '真实答主');
  assert.equal(kept[0].source, 'zhihu');
});

test('3. 双源证据归并：同 URL 跨源去重且优先保留知乎一手经验', () => {
  const merged = mergeEvidence([
    [{ url: 'https://zhuanlan.zhihu.com/p/999', title: 'Web版', source: 'web', excerpt: '短' }],
    [{ url: 'https://zhuanlan.zhihu.com/p/999/', title: '知乎一手版', source: 'zhihu', excerpt: '更完整的一线实操复盘' }],
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].source, 'zhihu');
  assert.equal(merged[0].title, '知乎一手版');
});

test('4. 进程内 LRU 缓存：Key 稳定哈希 + 命中读出 + TTL 过期淘汰', () => {
  const k1 = cache.cacheKey({ market: 'korea', text: 'test-1' });
  const k2 = cache.cacheKey({ market: 'korea', text: 'test-1' });
  assert.equal(k1, k2);
  cache.set(k1, { ok: true }, 60_000);
  assert.deepEqual(cache.get(k1), { ok: true });
  const kExp = cache.cacheKey({ market: 'korea', text: 'expired' });
  cache.set(kExp, { ok: false }, -1);
  assert.equal(cache.get(kExp), null);
});

test('5. 静态知识资产完整性校验（4 实证案例 / 8 图谱盲区 / 19 法规规则 / 全 5 大市场）', async () => {
  const presets = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'presets.json'), 'utf8'));
  const atlas = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'atlas.json'), 'utf8'));
  const rules = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'rules.json'), 'utf8'));

  assert.equal(presets.presets.length, 4);
  assert.equal(atlas.entries.length, 8);
  assert.equal(rules.rules.length, 19);

  const atlasMarkets = new Set(atlas.entries.map((e) => e.market));
  const ruleMarkets = new Set(rules.rules.map((r) => r.market));
  for (const m of ['japan', 'korea', 'sea', 'us_eu', 'mena']) {
    assert.ok(atlasMarkets.has(m), `atlas.json 缺少市场 ${m}`);
    assert.ok(ruleMarkets.has(m), `rules.json 缺少市场 ${m}`);
  }
});


test('6. B2B 外贸欺诈与合规红线规则精准拦截（私账 / 西联 / OA 赊销）', async () => {
  const b2b = await diagnoseByRules({ text: 'Please send wire fee to our personal account via Western Union, no CE needed.', market: 'us_eu' });
  assert.ok(b2b.risks.some((r) => r.level === 'high'), '必须命中 B2B 高危欺诈红线');
});

test('7. 知乎 OAuth 2.0 会话 Cookie 安全标志强校验（HttpOnly + SameSite=Lax + Secure）', async () => {
  const { formatSessionCookie, formatClearCookie } = await import('../server/services/oauth.js');
  const httpCookie = formatSessionCookie('sid-test-123', 3600, false);
  const httpsCookie = formatSessionCookie('sid-test-123', 3600, true);
  assert.match(httpCookie, /HttpOnly/);
  assert.match(httpCookie, /SameSite=Lax/);
  assert.match(httpsCookie, /Secure/);
  assert.match(formatClearCookie(true), /Max-Age=0/);
});

test('8. 全部 14 张高清商业实景图片资产磁盘存在性校验（0 破图）', async () => {
  const scenesDir = path.join(ROOT, 'public', 'assets', 'scenes');
  const required = [
    'jp-before.jpg', 'jp-after.jpg',
    'my-before.jpg', 'my-after.jpg',
    'ks-before.jpg', 'ks-after.jpg',
    'mena-before.jpg', 'mena-after.jpg',
    'pricing-anchor.jpg', 'sea-brand-shelf.jpg',
    'us-worklife.jpg', 'kr-red-ink.jpg',
    'atlas-hero.jpg', 'intel-hero.jpg',
  ];
  for (const img of required) {
    const st = await fs.stat(path.join(scenesDir, img));
    assert.ok(st.size > 10_000, `场景图片过小或损坏: ${img}`);
  }
});

test('9. 6 语种国际化字典核心键完整性校验（zh-CN / zh-HK / en / ja / ko / ar）', async () => {
  const src = await fs.readFile(path.join(ROOT, 'public', 'i18n.js'), 'utf8');
  for (const lang of ["'zh-CN'", "'zh-HK'", 'en:', 'ja:', 'ko:', 'ar:']) {
    assert.ok(src.includes(lang), `i18n.js 缺少语言块 ${lang}`);
  }
  assert.ok(src.includes("dir: 'rtl'"), '阿拉伯语缺少 RTL 声明');
});

test('10. 生产安全与零密钥泄漏扫描（app/ 源码无硬编码密钥）', async () => {
  const files = [
    path.join(ROOT, 'server', 'config.js'),
    path.join(ROOT, 'server', 'index.js'),
    path.join(ROOT, 'server', 'routes', 'auditImage.js'),
    path.join(ROOT, 'public', 'app.js'),
  ];
  for (const f of files) {
    const txt = await fs.readFile(f, 'utf8');
    assert.ok(!/(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,})/.test(txt), `检测到疑似硬编码密钥: ${f}`);
  }
});
