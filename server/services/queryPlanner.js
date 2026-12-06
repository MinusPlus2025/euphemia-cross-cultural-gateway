/**
 * 输入 → 检索式规划（M0）
 *
 * 设计目标：用最少的请求拿到最有用的证据。
 * 每条检索式都会同时打给知乎搜索与全网搜索，因此检索式数量直接决定额度消耗。
 * 默认 2 条检索式 = 4 次请求，是可接受的上限。
 */

/** 市场的中英文表述映射 */
const MARKET_TERMS = {
  japan: { zh: ['日本', '日本市场'], en: ['Japan', 'Japanese'] },
  korea: { zh: ['韩国', '韩国市场', 'Coupang'], en: ['South Korea', 'Korean', 'Seoul'] },
  sea: { zh: ['东南亚', '马来西亚', '印尼'], en: ['Southeast Asia', 'Malaysia', 'Indonesia'] },
  us_eu: { zh: ['欧美', '美国', '欧洲'], en: ['US', 'Europe', 'American'] },
  mena: { zh: ['中东', '沙特', '阿联酋'], en: ['Middle East', 'Saudi', 'UAE'] },
};

/** 品类的检索补充词 */
const CATEGORY_TERMS = {
  hardware_3c: { zh: '硬件 数码 3C', en: 'hardware gadget' },
  consumer_goods: { zh: '消费品 包装', en: 'consumer product packaging' },
  beauty: { zh: '美妆 个护', en: 'beauty skincare' },
  food: { zh: '食品 饮料', en: 'food beverage' },
  other: { zh: '', en: '' },
};

/**
 * 生成检索计划。
 * @param {{text:string, market:string, category:string}} input
 * @returns {{zhihu:string[], global:string[]}}
 */
export function buildQueryPlan({ market = 'us_eu', category = 'other' } = {}) {
  const m = MARKET_TERMS[market] || MARKET_TERMS.us_eu;
  const c = CATEGORY_TERMS[category] || CATEGORY_TERMS.other;
  const zhMarket = m.zh[0];
  const enMarket = m.en[0];

  const zhihuQueries = [
    `${zhMarket} 出海 文化禁忌 踩坑`.trim(),
    `${zhMarket} ${c.zh} 营销 翻车 消费者 反感`.replace(/\s+/g, ' ').trim(),
  ];

  const globalQueries = [
    `${enMarket} consumer cultural taboos marketing mistakes`,
    `${enMarket} ${c.en} localize brand messaging backlash`.replace(/\s+/g, ' ').trim(),
  ];

  return { zhihu: dedupe(zhihuQueries), global: dedupe(globalQueries) };
}

function dedupe(list) {
  return [...new Set(list.filter((q) => q && q.length > 0))];
}

/** 从文案中粗判是否包含价格信息，决定是否展示定价模块 */
export function detectPricing(text = '') {
  const patterns = [
    /[$¥￥€£]\s?\d/,           // 货币符号 + 数字
    /\d+(\.\d+)?\s?(美元|元|刀|USD|EUR|GBP|AED|SAR|JPY)/i,
    /(定价|售价|价格|价位|客单价|MSRP|retail price|price)/i,
  ];
  const hits = patterns.filter((re) => re.test(text));
  return { detected: hits.length > 0, signalCount: hits.length };
}
