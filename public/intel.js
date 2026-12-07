/* ============================================================
   Euphemia 欧菲米亚 · Tab 3「出海单证与情报中心」(v30)
   功能：
   1. 全球五大出海枢纽实时商务时区与宗教/休市作息看板
   2. 四大市场合规准入单证核验雷达（交互勾选 + 动态 SVG 环形就绪度图）
   3. 跨境定价锚点与落地成本结构可视化试算器（横向堆叠条形图 + 价格信号诊断）
   ============================================================ */
(function () {
  const STORAGE_KEY = 'eu_compliance_checks_v1';

  const FLAGS = {
    gba: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#DE2910"/><polygon points="6.5,3.5 7.4,6.2 10.2,6.2 7.9,7.8 8.8,10.5 6.5,8.8 4.2,10.5 5.1,7.8 2.8,6.2 5.6,6.2" fill="#FFDE00"/><circle cx="12.5" cy="3.8" r="0.85" fill="#FFDE00"/><circle cx="14.2" cy="6.2" r="0.85" fill="#FFDE00"/><circle cx="14.2" cy="9.2" r="0.85" fill="#FFDE00"/><circle cx="12.5" cy="11.5" r="0.85" fill="#FFDE00"/></svg>',
    japan: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#FFFFFF"/><circle cx="18" cy="12" r="6.4" fill="#BC002D"/></svg>',
    korea: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#FFFFFF"/><path d="M18 6.2a5.8 5.8 0 0 1 0 11.6 2.9 2.9 0 0 1 0-5.8 2.9 2.9 0 0 0 0-5.8z" fill="#CD2E3A"/><path d="M18 17.8a5.8 5.8 0 0 1 0-11.6 2.9 2.9 0 0 1 0 5.8 2.9 2.9 0 0 0 0 5.8z" fill="#0047A0"/><g stroke="#0F172A" stroke-width="1.35" stroke-linecap="square"><line x1="6.2" y1="6.8" x2="10.2" y2="3.8"/><line x1="7.5" y1="8.5" x2="11.5" y2="5.5"/><line x1="25.8" y1="3.8" x2="29.8" y2="6.8"/><line x1="24.5" y1="5.5" x2="28.5" y2="8.5"/><line x1="6.2" y1="17.2" x2="10.2" y2="20.2"/><line x1="7.5" y1="15.5" x2="11.5" y2="18.5"/><line x1="25.8" y1="20.2" x2="29.8" y2="17.2"/><line x1="24.5" y1="18.5" x2="28.5" y2="15.5"/></g></svg>',
    sea: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#FFFFFF"/><rect y="0" width="36" height="2.6" fill="#CC0001"/><rect y="5.2" width="36" height="2.6" fill="#CC0001"/><rect y="10.4" width="36" height="2.6" fill="#CC0001"/><rect y="15.6" width="36" height="2.6" fill="#CC0001"/><rect y="20.8" width="36" height="3.2" fill="#CC0001"/><rect width="18" height="13" fill="#010066"/><circle cx="7.6" cy="6.5" r="3.9" fill="#FFCC00"/><circle cx="8.9" cy="6.5" r="3.2" fill="#010066"/><circle cx="12.2" cy="6.5" r="1.6" fill="#FFCC00"/></svg>',
    us_eu: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#FFFFFF"/><rect y="0" width="36" height="2.6" fill="#B22234"/><rect y="5.2" width="36" height="2.6" fill="#B22234"/><rect y="10.4" width="36" height="2.6" fill="#B22234"/><rect y="15.6" width="36" height="2.6" fill="#B22234"/><rect y="20.8" width="36" height="3.2" fill="#B22234"/><rect width="16.5" height="13" fill="#3C3B6E"/><g fill="#FFFFFF"><circle cx="3.2" cy="3.1" r="0.9"/><circle cx="6.8" cy="3.1" r="0.9"/><circle cx="10.4" cy="3.1" r="0.9"/><circle cx="13.8" cy="3.1" r="0.9"/><circle cx="5" cy="6.5" r="0.9"/><circle cx="8.6" cy="6.5" r="0.9"/><circle cx="12.2" cy="6.5" r="0.9"/><circle cx="3.2" cy="9.9" r="0.9"/><circle cx="6.8" cy="9.9" r="0.9"/><circle cx="10.4" cy="9.9" r="0.9"/><circle cx="13.8" cy="9.9" r="0.9"/></g></svg>',
    mena: '<svg class="it-flag" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" rx="2.5" fill="#FFFFFF"/><rect x="9" y="0" width="27" height="8" fill="#00732F"/><rect x="9" y="16" width="27" height="8" fill="#0F172A"/><rect x="0" y="0" width="9.5" height="24" fill="#FF0000"/></svg>',
  };

  const HUBS = [
    { key: 'gba', city: '深圳 / 香港', tz: 'Asia/Shanghai', code: 'CST', work: [9, 19], weekend: [0, 6] },
    { key: 'japan', city: '东京 Tokyo', tz: 'Asia/Tokyo', code: 'JST', work: [9, 18], weekend: [0, 6] },
    { key: 'korea', city: '首尔 Seoul', tz: 'Asia/Seoul', code: 'KST', work: [9, 18], weekend: [0, 6] },
    { key: 'sea', city: '吉隆坡 KL', tz: 'Asia/Kuala_Lumpur', code: 'MYT', work: [9, 18], weekend: [0, 6] },
    { key: 'us_eu', city: '纽约 New York', tz: 'America/New_York', code: 'EST', work: [9, 18], weekend: [0, 6] },
    { key: 'mena', city: '迪拜 Dubai', tz: 'Asia/Dubai', code: 'GST', work: [9, 18], weekend: [5, 6], note: '周五主麻日慎催单' },
  ];

  const MARKETS = {
    japan: {
      name: '日本市场',
      channelHint: 'Amazon JP / 乐天 / 线下百货',
      dutyRate: 0.08,
      freightUsd: 6.5,
      platformFee: 0.15,
      cacRate: 0.22,
      healthyMultiplier: [3.2, 5.5],
      tip: '日本消费者厅严查《景品表示法》最上级宣称（No.1/最强）；电子产品必须完成 PSE 与技适（TELEC），礼盒需规避纯红与 4/9 件套。',
      docs: [
        { id: 'jp_pse', code: 'PSE / METI', tag: '强制认证', critical: true, title: '日本电气用品安全法认证与 METI 备案', desc: '带电/充电器类硬件进入日本清关及上架 Amazon JP 必备。' },
        { id: 'jp_telec', code: 'TELEC 技适', tag: '无线合规', critical: true, title: '蓝牙 / Wi-Fi 无线电波法技术基准认证', desc: '无技适标志在日使用无线设备涉嫌违法，众筹与电商均严审。' },
        { id: 'jp_keihin', code: '景品表示法', tag: '广告合规', critical: true, title: '详情页去除无第三方背书的「No.1 / 最强 / 世界初」', desc: '避免触发优良误认行政处罚与下架。' },
        { id: 'jp_pkg', code: '赠答视觉', tag: '包装规范', critical: false, title: '日文成分标签 + 规避纯红礼盒与 4/9 规格', desc: '建议改用黑金/和纸素色及 3/5 件套规格。' },
        { id: 'jp_b2b', code: '商贸敬语', tag: 'B2B 沟通', critical: false, title: '报价单含交期缓冲与标准日文クッション言葉', desc: '切忌英文直接回复 ASAP 或生硬拒绝。' },
      ],
    },
    korea: {
      name: '韩国市场',
      channelHint: 'Coupang / Naver / Wadiz 众筹',
      dutyRate: 0.08,
      freightUsd: 5.5,
      platformFee: 0.13,
      cacRate: 0.22,
      healthyMultiplier: [3.0, 5.0],
      tip: '韩国对带电与无线硬件严查 KC / KCC 认证，广告文案受《表示广告法》约束（禁无依据“1위/최고”）；定制卡片严忌红字写姓名，沟通必须使用标准敬语（존댓말）。',
      docs: [
        { id: 'kr_kc', code: 'KC / KCC', tag: '强制认证', critical: true, title: '韩国国家统一安全认证（KC）与无线电磁兼容（KCC）', desc: '电子/充电/蓝牙产品上架 Coupang 与 Wadiz 众筹的强制清关门槛。' },
        { id: 'kr_adlaw', code: '表示广告法', tag: '广告合规', critical: true, title: '清除无权威报告背书的「한국 1위 / 최고 / 100%」宣称', desc: '避免韩国公正交易委员会（KFTC）处罚与平台下架。' },
        { id: 'kr_mfds', code: 'MFDS 备案', tag: '美妆食品', critical: true, title: '韩国食药处（MFDS）功能性化妆品/食品成分合规备案', desc: '美妆与入口快消品清关必审文件。' },
        { id: 'kr_taboo', code: '视觉与敬语', tag: '本地化', critical: false, title: '贺卡避开红字姓名与数字 4，详情页统一标准敬语（존댓말）', desc: '规避文化冒犯与集中差评退货。' },
      ],
    },
    sea: {
      name: '东南亚（马来 / 印尼）',
      channelHint: 'Shopee / Lazada / TikTok Shop',
      dutyRate: 0.12,
      freightUsd: 4.0,
      platformFee: 0.12,
      cacRate: 0.20,
      healthyMultiplier: [2.4, 4.2],
      tip: '马来西亚与印尼拥有庞大穆斯林消费群体，食品/美妆/宠物包装严禁出现犬类、猪肉与酒精视觉暗示；同时需用本地实证替代“国内销量第一”。',
      docs: [
        { id: 'sea_halal', code: 'JAKIM / MUI', tag: '宗教合规', critical: true, title: '清真 Halal 合规筛查（MS 1500 / BPJPH）', desc: '食品、保健品、美妆及接触类快消进入主流渠道核心准入。' },
        { id: 'sea_sirim', code: 'SIRIM / SDPPI', tag: '强制认证', critical: true, title: '马来西亚 SIRIM 或印尼 SNI/SDPPI 电子认证', desc: '3C 电子与家电清关必需证书。' },
        { id: 'sea_visual', code: '视觉红线', tag: '包装审核', critical: true, title: '包装移除犬类写实爪印、猪与酒精元素', desc: '避免引发穆斯林消费者直接冒犯与渠道下架。' },
        { id: 'sea_lang', code: '双语标签', tag: '本地化', critical: false, title: '马来语 / 印尼语成分说明与本地售后联系渠道', desc: '提升货架信任感并符合当地消保法要求。' },
        { id: 'sea_price', code: '价格锚点', tag: '营销策略', critical: false, title: '替换“国内第一/轻奢”为本地 KOL 实测与质检报告', desc: '国内知名度无法直接跨海继承。' },
      ],
    },
    us_eu: {
      name: '欧美（美 / 欧）',
      channelHint: 'Amazon / Kickstarter / 独立站 / B2B',
      dutyRate: 0.14,
      freightUsd: 9.0,
      platformFee: 0.15,
      cacRate: 0.28,
      healthyMultiplier: [3.5, 6.0],
      tip: '欧美严查 FDA/FTC 绝对化疗效与参数宣称（如 cure / 100% waterproof）；硬件众筹切忌用远低于品类的超低价（易被判骗局），B2B 必须公对公结算。',
      docs: [
        { id: 'us_ce_fcc', code: 'CE / FCC / UL', tag: '强制认证', critical: true, title: '欧美电磁兼容与安规认证（含 UN38.3 电池报告）', desc: 'Amazon 上架、海空运及欧美 B2B 采购商一票否决项。' },
        { id: 'us_ftc', code: 'FTC / FDA', tag: '广告红线', critical: true, title: '清除医疗疗效（cure/heal）与绝对化（100%/best）宣称', desc: '防范 Listing 封店、FTC 罚款与律所 TRO 投诉。' },
        { id: 'us_epr', code: 'EPR / 欧代', tag: '清关单证', critical: true, title: '欧盟责任人（欧代/英代）与德国/法国包装法 EPR', desc: '发往欧盟仓与直邮包裹的强制合规要求。' },
        { id: 'us_story', code: '母语叙事', tag: '文案适配', critical: false, title: '消除中式英语（cheap/reply me）并转向痛点场景首屏', desc: '建立品牌信任感与专业度。' },
        { id: 'us_b2b', code: '公对公结算', tag: '外贸风控', critical: false, title: '提供公司对公 T/T、L/C 与合规商业发票（CI/PL）', desc: '杜绝私账/西联等触发反欺诈拉黑的表述。' },
      ],
    },
    mena: {
      name: '中东（阿联酋 / 沙特）',
      channelHint: 'Noon / Amazon AE / 迪拜 B2B 贸易',
      dutyRate: 0.10,
      freightUsd: 8.5,
      platformFee: 0.14,
      cacRate: 0.22,
      healthyMultiplier: [3.0, 5.2],
      tip: '海湾市场注重尊贵质感与伊斯兰习俗尊重：广告与实拍严禁酒杯、猪肉、左手递物与非伊斯兰节日元素；阿拉伯语需做完整 RTL 右起排版。',
      docs: [
        { id: 'me_saber', code: 'SABER / G-Mark', tag: '强制认证', critical: true, title: '沙特 SABER 清关系统注册与海湾 GCC G-Mark', desc: '进入沙特与海湾六国海关清关必备单证。' },
        { id: 'me_esma', code: 'ESMA / ECAS', tag: '阿联酋准入', critical: true, title: '阿联酋 ECAS/EQM 产品符合性认证（美妆/电子）', desc: '迪拜本地商超与 Amazon AE / Noon 必备。' },
        { id: 'me_taboo', code: '视觉禁忌', tag: '内容审查', critical: true, title: '移除酒精/猪肉/十字架/圣诞符号，确保右手持物展示', desc: '防范当地媒体审查拒审与品牌舆情抵制。' },
        { id: 'me_rtl', code: '阿拉伯语 RTL', tag: '本地化', critical: false, title: '包装与落地页支持阿英双语及阿拉伯语右起排版', desc: '显著提升海湾本地高端客群转化率。' },
        { id: 'me_ramadan', code: '作息与付款', tag: 'B2B 礼仪', critical: false, title: '避开周五主麻日排期，斋月加祝福并支持 L/C 信用证', desc: '海湾大额 B2B 采购看重关系信任与灵活结算。' },
      ],
    },
  };

  const state = {
    market: 'us_eu',
    exwCny: 95,
    retailUsd: 59,
    checks: {},
    clockTimer: null,
  };

  function loadChecks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state.checks = raw ? JSON.parse(raw) : { us_ce_fcc: true, us_ftc: true, jp_keihin: true, sea_visual: true, me_taboo: true };
    } catch {
      state.checks = { us_ce_fcc: true, us_ftc: true };
    }
  }

  function saveChecks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.checks));
    } catch {}
  }

  function getI() {
    const D = window.__EU_I18N__?.dict?.() || {};
    return { D, I: D.intel || {} };
  }

  function formatHubClock(hub) {
    const { I } = getI();
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: hub.tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
    const hour = Number(timeStr.split(':')[0]);
    const wdStr = new Intl.DateTimeFormat('en-US', { timeZone: hub.tz, weekday: 'short' }).format(now);
    const wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const wd = wdMap[wdStr] ?? 1;
    const isWeekend = hub.weekend.includes(wd);
    const isWork = !isWeekend && hour >= hub.work[0] && hour < hub.work[1];

    let badgeCls = 'is-off';
    let badgeText = I.clockOff || '非工作时段';
    if (hub.key === 'mena' && wd === 5) {
      badgeCls = 'is-warn';
      badgeText = I.clockFriday || '周五主麻日 · 慎催单';
    } else if (isWork) {
      badgeCls = 'is-open';
      badgeText = I.clockOpen || '商务营业中';
    } else if (isWeekend) {
      badgeCls = 'is-off';
      badgeText = I.clockWeekend || '当地周末';
    }
    return { timeStr, badgeCls, badgeText };
  }

  function renderClockBar() {
    const box = document.getElementById('intelClockBar');
    if (!box) return;
    const { D } = getI();
    box.innerHTML = HUBS.map((h) => {
      const c = formatHubClock(h);
      const city = D.hubs?.[h.key] || h.city;
      return `
        <div class="ic-card">
          <div class="ic-top">
            ${FLAGS[h.key] || ''}
            <span class="ic-city">${city}</span>
            <span class="ic-tz">${h.code}</span>
          </div>
          <div class="ic-bottom">
            <span class="ic-time">${c.timeStr}</span>
            <span class="ic-badge ${c.badgeCls}">${c.badgeText}</span>
          </div>
        </div>`;
    }).join('');
  }

  function renderReadiness() {
    const m = MARKETS[state.market] || MARKETS.us_eu;
    const total = m.docs.length;
    const doneCount = m.docs.filter((d) => state.checks[d.id]).length;
    const critMissing = m.docs.filter((d) => d.critical && !state.checks[d.id]);
    const pct = Math.round((doneCount / total) * 100);

    const r = 46;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - pct / 100);
    const ringColor = pct >= 80 ? '#10B981' : pct >= 50 ? '#2563EB' : '#F59E0B';

    const { I } = getI();
    const listEl = document.getElementById('intelDocsList');
    if (listEl) {
      listEl.innerHTML = m.docs
        .map((d) => {
          const checked = Boolean(state.checks[d.id]);
          return `
            <label class="id-item${checked ? ' is-done' : ''}">
              <input type="checkbox" data-doc-id="${d.id}" ${checked ? 'checked' : ''}>
              <div class="id-main">
                <div class="id-head">
                  <span class="id-code">${d.code}</span>
                  <span class="id-tag${d.critical ? ' is-crit' : ''}">${d.critical ? (I.certMandatory || '必审 · ') : ''}${d.tag}</span>
                </div>
                <div class="id-title">${d.title}</div>
                <div class="id-desc">${d.desc}</div>
              </div>
            </label>`;
        })
        .join('');

      listEl.querySelectorAll('[data-doc-id]').forEach((cb) => {
        cb.addEventListener('change', () => {
          state.checks[cb.dataset.docId] = cb.checked;
          saveChecks();
          renderReadiness();
        });
      });
    }

    const gaugeEl = document.getElementById('intelReadinessGauge');
    if (gaugeEl) {
      gaugeEl.innerHTML = `
        <div class="ir-donut-wrap">
          <svg viewBox="0 0 120 120" class="ir-donut-svg">
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="11"/>
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="${ringColor}" stroke-width="11"
              stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
              transform="rotate(-90 60 60)"/>
          </svg>
          <div class="ir-donut-center">
            <span class="ir-pct">${pct}%</span>
            <span class="ir-cap">${I.certReadyCap || '合规就绪度'}</span>
          </div>
        </div>
        <div class="ir-summary">
          <div class="ir-stat">${I.certStatPrefix || '已备齐'} <strong>${doneCount} / ${total}</strong> ${I.certStatSuffix || '项准入单证'}</div>
          <div class="ir-status ${critMissing.length ? 'is-warn' : 'is-ok'}">
            ${
              critMissing.length
                ? `${I.certCritPrefix || '尚缺'} ${critMissing.length} ${I.certCritSuffix || '项强制必审：'}${critMissing.map((x) => x.code).join(' · ')}`
                : (I.certAllReady || '全部强制认证与核心红线已就绪，可安全出货上架')
            }
          </div>
          <div class="ir-tip">
            <span class="ir-tip-k">${I.certTipPrefix || '市场情报提示 · '}${m.channelHint}</span>
            <p>${m.tip}</p>
          </div>
          <button type="button" class="mini-btn ir-export-btn" id="exportComplianceBtn">${I.certExportBtn || '导出合规缺口待办 (.md)'}</button>
        </div>`;

      document.getElementById('exportComplianceBtn')?.addEventListener('click', async () => {
        const lines = [
          `# Euphemia 出海合规单证核验清单 · ${m.name}`,
          `- 核验时间：${new Date().toLocaleString()}`,
          `- 当前就绪度：${pct}%（已备齐 ${doneCount}/${total} 项）`,
          '',
          '## 单证与合规明细',
          ...m.docs.map((d) => `- [${state.checks[d.id] ? 'x' : ' '}] **${d.code}**（${d.critical ? '强制必审' : d.tag}）：${d.title} — ${d.desc}`),
          '',
          '> 合规声明：本清单用于出海上线前风控初筛与团队对齐，最终清关、电气/医疗安规与法务认证请以目标国持证检测机构与执业律师为准。',
        ];
        try {
          await navigator.clipboard.writeText(lines.join('\n'));
          const toastEl = document.getElementById('toast');
          if (toastEl) {
            toastEl.textContent = '已复制合规缺口待办单（Markdown），可直接粘贴到飞书/钉钉/Jira';
            toastEl.classList.add('is-on');
            clearTimeout(toastEl._timer);
            toastEl._timer = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
          }
        } catch {}
      });
    }
  }

  function openProformaInvoice(m, exwUsd, freightDuty, retail, marginPct) {
    const fxLocal = {
      japan: { code: 'JPY', sym: '¥', rate: 152 },
      korea: { code: 'KRW', sym: '₩', rate: 1380 },
      sea: { code: 'MYR', sym: 'RM ', rate: 4.45 },
      us_eu: { code: 'USD', sym: '$', rate: 1 },
      mena: { code: 'AED', sym: 'AED ', rate: 3.67 },
    }[state.market] || { code: 'USD', sym: '$', rate: 1 };
    const localPrice = Math.round(retail * fxLocal.rate).toLocaleString();
    const fobUnit = (exwUsd * 1.18).toFixed(2);
    const cifUnit = (exwUsd * 1.18 + freightDuty).toFixed(2);
    const piNo = `PI-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const certs = m.docs.filter((d) => d.critical).map((d) => d.code).join(' / ');
    const today = new Date().toLocaleDateString();

    // 内联商业级 PI 形式发票弹窗（彻底规避 iframe / 弹窗拦截，100% 可用）
    let modal = document.getElementById('piPreviewModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-mask';
      modal.id = 'piPreviewModal';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-panel gtm-panel" role="dialog" aria-modal="true" aria-label="Proforma Invoice">
        <div class="modal-head">
          <div>
            <span class="kicker">PROFORMA INVOICE · 商业合规形式发票 (${piNo})</span>
            <h2>${m.name} · 出口报价与合规单证预审单</h2>
          </div>
          <button class="modal-close" id="piModalClose" type="button" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
          <div class="gtm-summary-bar">
            <span>单号：<strong>${piNo}</strong> · 日期：${today} · 渠道：${m.channelHint}</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="mini-btn" id="piCopyTxtBtn">复制报价摘要</button>
              <button type="button" class="btn-primary" id="piPrintBtn" style="height:32px;padding:0 14px;font-size:12px">打印 / 导出 PDF</button>
            </div>
          </div>
          <div class="gtm-table-wrap">
            <table class="gtm-table">
              <thead><tr><th>报价维度</th><th>美元核算 (USD)</th><th>当地零售参考 (${fxLocal.code})</th><th>合规与结算条款</th></tr></thead>
              <tbody>
                <tr><td><strong>FOB 深圳离岸参考价</strong></td><td>$${fobUnit} / unit</td><td>—</td><td>建议 T/T 30% 定金 + 出货前 70% 尾款</td></tr>
                <tr><td><strong>CIF 目的港含运费关税</strong></td><td>$${cifUnit} / unit</td><td>—</td><td>报价有效期 7 日，支持即期不可撤销 L/C</td></tr>
                <tr><td><strong>海外终端零售锚点</strong></td><td><strong>$${retail}</strong></td><td><strong>${fxLocal.sym}${localPrice}</strong></td><td>预估终端毛利率 ${marginPct}%</td></tr>
              </tbody>
            </table>
          </div>
          <div class="ai-impact-box" style="margin-top:12px">
            <strong>必备强制认证：</strong>${certs || 'CI / PL'}<br>
            <strong>市场合规提示：</strong>${m.tip}
          </div>
        </div>
      </div>`;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const close = () => { modal.hidden = true; document.body.style.overflow = ''; };
    document.getElementById('piModalClose')?.addEventListener('click', close);
    modal.onclick = (ev) => { if (ev.target === modal) close(); };
    document.getElementById('piPrintBtn')?.addEventListener('click', () => window.print());
    document.getElementById('piCopyTxtBtn')?.addEventListener('click', () => {
      const txt = `[PROFORMA INVOICE ${piNo}]\nMarket: ${m.name} (${m.channelHint})\nFOB Shenzhen: $${fobUnit}/unit | CIF: $${cifUnit}/unit\nTarget Retail: $${retail} (${fxLocal.sym}${localPrice}) | Est. Margin: ${marginPct}%\nMandatory Certs: ${certs || 'CI/PL'}`;
      navigator.clipboard?.writeText(txt).catch(() => {});
      const btn = document.getElementById('piCopyTxtBtn');
      if (btn) { btn.textContent = '已复制 ✓'; setTimeout(() => { btn.textContent = '复制报价摘要'; }, 1800); }
    });
  }

  function renderPricingCalc() {
    const m = MARKETS[state.market] || MARKETS.us_eu;
    const fx = 7.25;
    const localFxMap = {
      japan: { code: 'JPY', sym: '¥', rate: 152 },
      korea: { code: 'KRW', sym: '₩', rate: 1380 },
      sea: { code: 'MYR', sym: 'RM ', rate: 4.45 },
      us_eu: { code: 'EUR', sym: '€', rate: 0.92 },
      mena: { code: 'AED', sym: 'AED ', rate: 3.67 },
    };
    const lfx = localFxMap[state.market] || localFxMap.us_eu;
    const exwUsd = state.exwCny / fx;
    const freightDuty = m.freightUsd + exwUsd * m.dutyRate;
    const retail = Math.max(5, Number(state.retailUsd) || 59);
    const localRetailStr = `${lfx.sym}${Math.round(retail * lfx.rate).toLocaleString()}`;
    const platformUsd = retail * m.platformFee;
    const cacUsd = retail * m.cacRate;
    const totalCost = exwUsd + freightDuty + platformUsd + cacUsd;
    const marginUsd = retail - totalCost;
    const marginPct = Math.round((marginUsd / retail) * 100);

    const recLow = Math.round(exwUsd * m.healthyMultiplier[0]);
    const recHigh = Math.round(exwUsd * m.healthyMultiplier[1]);

    const { D } = getI();
    const P = D.pricing || {};
    const mLabel = D.markets?.[state.market] || m.name;
    let signalCls = 'is-ok';
    let signalTitle = P.sigOk || '健康品牌定价锚点区间';
    let signalDesc = `$${retail} (${localRetailStr}) · ${mLabel} ($${recLow}–$${recHigh}) · ${marginPct}%`;
    if (retail < recLow * 0.85 || marginPct < 10) {
      signalCls = 'is-risk';
      signalTitle = P.sigRisk || '预警：落入「低价骗局红旗 / 亏损区」';
      signalDesc = `$${retail} (${localRetailStr}) < ${mLabel} ($${recLow}–$${recHigh}) · ${marginPct}%`;
    } else if (retail > recHigh * 1.25) {
      signalCls = 'is-warn';
      signalTitle = P.sigWarn || '提示：进入「高溢价区」需强本地实证支撑';
      signalDesc = `$${retail} (${localRetailStr}) > ${mLabel} ($${recHigh}) · ${marginPct}%`;
    }

    const denom = Math.max(retail, totalCost);
    const pMgn = Math.max(0, Math.min(100, marginPct));
    const pFrt = Math.max(4, Math.round((freightDuty / denom) * 100));
    const pPlt = Math.max(4, Math.round((platformUsd / denom) * 100));
    const pCac = Math.max(4, Math.round((cacUsd / denom) * 100));
    const pExw = Math.max(4, 100 - pFrt - pPlt - pCac - pMgn);

    // SVG 成本构成环形图
    const r = 34;
    const c = 2 * Math.PI * r;
    const segs = [
      { pct: pExw, color: '#334155', label: P.segExw || '出厂' },
      { pct: pFrt, color: '#0284C7', label: P.segFrt || '物流税' },
      { pct: pPlt, color: '#7C3AED', label: P.segPlt || '平台' },
      { pct: pCac, color: '#F59E0B', label: P.segCac || '获客' },
      { pct: pMgn, color: '#10B981', label: P.segMgn || '毛利' },
    ];
    let acc = 0;
    const ringSegs = segs
      .filter((s) => s.pct > 0)
      .map((s) => {
        const len = (s.pct / 100) * c;
        const dashOffset = -acc;
        acc += len;
        return `<circle cx="44" cy="44" r="${r}" fill="none" stroke="${s.color}" stroke-width="10" stroke-dasharray="${len.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 44 44)"><title>${s.label} ${s.pct}%</title></circle>`;
      })
      .join('');

    const out = document.getElementById('intelPricingOut');
    if (!out) return;
    out.innerHTML = `
      <div class="ip-kpis">
        <div class="ip-kpi"><span>${P.exwUsd || '出厂折合'}</span><strong>$${exwUsd.toFixed(1)}</strong></div>
        <div class="ip-kpi is-fx"><span>${(P.localFx || '当地换算').replace('当地货币换算', '当地换算')} (${lfx.code})</span><strong>${localRetailStr}</strong></div>
        <div class="ip-kpi"><span>${P.recAnchor || '建议锚点'}</span><strong>$${recLow}–$${recHigh}</strong></div>
        <div class="ip-kpi ${marginUsd < 0 ? 'is-neg' : 'is-pos'}"><span>${P.estMargin || '预估毛利'}</span><strong>${marginPct}% ($${marginUsd.toFixed(1)})</strong></div>
      </div>
      <div class="ip-viz-row">
        <div class="ip-donut-box">
          <svg viewBox="0 0 88 88" class="ip-donut-svg">
            <circle cx="44" cy="44" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="10"/>
            ${ringSegs}
            <text x="44" y="42" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${marginPct}%</text>
            <text x="44" y="54" text-anchor="middle" font-size="8.5" fill="#64748B">${P.marginCap || '毛利率'}</text>
          </svg>
        </div>
        <div class="ip-bar-col">
          <div class="ip-stack-bar" aria-label="Cost & Margin Breakdown">
            <span class="ips is-exw" style="width:${pExw}%" title="${P.segExw || 'EXW'} $${exwUsd.toFixed(1)}">${P.segExw || '出厂'} ${pExw}%</span>
            <span class="ips is-frt" style="width:${pFrt}%" title="${P.segFrt || 'Freight'} $${freightDuty.toFixed(1)}">${P.segFrt || '物流税'} ${pFrt}%</span>
            <span class="ips is-plt" style="width:${pPlt}%" title="${P.segPlt || 'Platform'} $${platformUsd.toFixed(1)}">${P.segPlt || '平台'} ${pPlt}%</span>
            <span class="ips is-cac" style="width:${pCac}%" title="${P.segCac || 'CAC'} $${cacUsd.toFixed(1)}">${P.segCac || '获客'} ${pCac}%</span>
            ${pMgn > 0 ? `<span class="ips is-mgn" style="width:${pMgn}%" title="${P.segMgn || 'Margin'} $${marginUsd.toFixed(1)}">${P.segMgn || '毛利'} ${pMgn}%</span>` : ''}
          </div>
          <div class="ip-pi-row">
            <span class="hint">${P.fobRef || 'FOB 深圳参考'}: $${(exwUsd * 1.18).toFixed(1)} · ${P.cifRef || 'CIF 参考'}: $${(exwUsd * 1.18 + freightDuty).toFixed(1)}</span>
            <button type="button" class="mini-btn is-primary" id="exportPiBtn">${getI().I.pricePiBtn || '生成商业报价单 (PI) ↗'}</button>
          </div>
        </div>
      </div>
      <div class="ip-signal ${signalCls}">
        <span class="ip-sig-title">${signalTitle}</span>
        <p>${signalDesc}</p>
      </div>`;

    document.getElementById('exportPiBtn')?.addEventListener('click', () => {
      openProformaInvoice(m, exwUsd, freightDuty, retail, marginPct);
    });
  }

  const RFQ_SAMPLES = [
    {
      id: 'rfq_dubai',
      label: '迪拜买家 · CIF + L/C 60天',
      market: 'mena',
      text: 'Hello Supplier, we are a trading group in Dubai looking for 5,000 pcs luxury aroma diffusers. Please quote CIF Jebel Ali with L/C 60 days payment terms. Goods must pass ESMA / GCC certification and arrive before Ramadan. Please reply this Friday.',
    },
    {
      id: 'rfq_tokyo',
      label: '东京商社 · FOB + PSE 认证',
      market: 'japan',
      text: 'お世話になっております。東京の商社です。GaN急速充電器のOEM（初回MOQ 300個）を検討しております。FOB深圳価格、T/T 30%前払い・出荷前70%の条件、およびPSE・METI届出書類の有無をご教示いただけますでしょうか。',
    },
    {
      id: 'rfq_seoul',
      label: '首尔买手 · Coupang + KC 认证',
      market: 'korea',
      text: '안녕하세요. 서울 쿠팡/와디즈 전문 수입사입니다. 스마트 가습기 1,000개 FOB 심천 견적과 KC·KCC 인증 보유 여부를 문의드립니다. 결제 조건은 T/T 30/70 가능할까요?',
    },
    {
      id: 'rfq_us_risk',
      label: '欧美高危询盘 · OA 90天 + DDP',
      market: 'us_eu',
      text: 'Urgent order: 10,000 pcs wellness massagers needed. Quote DDP New York, payment OA 90 days after delivery. Also print "100% cure chronic pain" on packaging, no CE/FCC needed, send wire fee to our agent personal account.',
    },
  ];

  function parseRfqText(raw) {
    const t = String(raw || '');
    const low = t.toLowerCase();

    // 1. 目标市场识别
    let market = 'us_eu';
    let marketName = '欧美市场';
    if (/dubai|jebel ali|saudi|riyadh|ramadan|esma|gcc|uae|迪拜|沙特|中东/.test(low)) {
      market = 'mena';
      marketName = '中东（阿联酋 / 沙特）';
    } else if (/tokyo|japan|pse|meti|telec|お世話|東京|日本/.test(low)) {
      market = 'japan';
      marketName = '日本市场';
    } else if (/seoul|korea|coupang|wadiz|kc|kcc|mfds|안녕|서울|한국|韩国|首尔/.test(low)) {
      market = 'korea';
      marketName = '韩国市场';
    } else if (/malaysia|kl|jakarta|indonesia|halal|jakim|sirim|马来|印尼|东南亚/.test(low)) {
      market = 'sea';
      marketName = '东南亚（马来 / 印尼）';
    }

    const { D } = getI();
    const RT = D.rfqTerms || {};
    let incoterm = RT.fob || 'FOB（默认建议）';
    let incoLevel = 'ok';
    let incoNote = '卖方仅承担至装运港船上风险，权责清晰，适合常规出货。';
    if (/\bddp\b/.test(low)) {
      incoterm = RT.ddp || 'DDP（完税后交货）';
      incoLevel = 'risk';
      incoNote = '卖方需承担目的国清关、关税与查验滞港全责，报价前务必锁定货代双清包税成本。';
    } else if (/\bcif\b/.test(low)) {
      incoterm = RT.cif || 'CIF（成本+保险+运费）';
      incoLevel = 'warn';
      incoNote = '海运费波动期需写明报价有效期（7 天），并核实目的港高额滞箱费归属。';
    } else if (/\bfob\b/.test(low)) {
      incoterm = RT.fob || 'FOB（装运港船上交货）';
      incoLevel = 'ok';
      incoNote = '大湾区出口最稳妥术语，买方承担海运波动与目的港清关风险。';
    } else if (/\bexw\b/.test(low)) {
      incoterm = RT.exw || 'EXW（工厂交货）';
      incoLevel = 'ok';
      incoNote = '买方上门提货，但需确认出口报关与退税主体归属。';
    }

    // 3. 付款条款风控
    let payment = RT.payTbd || '待明确（建议 T/T 30/70）';
    let payLevel = 'warn';
    let payNote = '询盘未明确付款方式，回盘应主动锁定 30% 定金 + 见提单副本/验货后 70% 尾款。';
    if (/personal account|western union|wire fee|私账|西联/.test(low)) {
      payment = RT.fraud || '私账 / 代理费（极高危）';
      payLevel = 'risk';
      payNote = '典型外贸欺诈信号！严禁向私人账户汇款或支付前置“代理费”，坚持公司对公结算。';
    } else if (/\boa\s*\d+|open account|赊销/.test(low)) {
      payment = RT.oa || 'OA 远期赊销（高风险）';
      payLevel = 'risk';
      payNote = '新客首单严禁做 OA 赊销，无中信保授信时极易产生坏账，建议反提 T/T 或即期 L/C。';
    } else if (/l\/c|letter of credit|信用证/.test(low)) {
      payment = RT.lc || 'L/C 信用证（中风险）';
      payLevel = 'warn';
      payNote = '需核查开证行资信与软条款（不符点扣费），远期 60 天 L/C 需把贴现利息计入报价。';
    } else if (/t\/t|30%|前払い/.test(low)) {
      payment = RT.tt || 'T/T 30/70（安全标准）';
      payLevel = 'ok';
      payNote = '符合大湾区外贸稳健收款规范，风险可控。';
    }

    // 4. 采购量 & 认证提取
    const qtyMatch = t.match(/(\d[\d,]*)\s*(pcs|units|sets|個|件|台|개)/i);
    const qty = qtyMatch ? `${qtyMatch[1]} ${qtyMatch[2]}` : (RT.moqTbd || '待确认 MOQ');

    const certs = [];
    if (/\b(pse|meti|telec)\b/.test(low) || market === 'japan') certs.push('PSE / METI / TELEC');
    if (/\b(kc|kcc|mfds)\b/.test(low) || market === 'korea') certs.push('KC / KCC / MFDS');
    if (/\b(esma|gcc|saber)\b/.test(low) || market === 'mena') certs.push('ESMA / SABER / GCC');
    if (/\b(halal|jakim|sirim)\b/.test(low) || market === 'sea') certs.push('JAKIM Halal / SIRIM');
    if (/\b(ce|fcc|ul|fda)\b/.test(low) || market === 'us_eu') certs.push('CE / FCC / FDA');

    // 5. 风险信号与建议回盘草稿
    const alerts = [];
    if (payLevel === 'risk') alerts.push(`付款红线：${payNote}`);
    if (incoLevel === 'risk') alerts.push(`术语风险：${incoNote}`);
    if (/cure|heal|根治|治疗/.test(low)) alerts.push('产品文案红线：买方要求印制医疗疗效宣称（cure/heal），违反欧美 FDA/FTC 法规，必须书面拒绝并给出合规替代表述。');
    if (/friday|周五/.test(low) && market === 'mena') alerts.push('宗教作息提示：中东周五为主麻日，回盘宜表达对当地节假日的尊重并在周六–周四安排对接。');
    if (/no ce|no fcc|无需认证/.test(low)) alerts.push('清关合规红线：规避强制安规认证可能导致整批货物在目的港被海关扣押销毁。');
    if (!alerts.length) alerts.push('未发现明显欺诈红线，建议按目标市场商务礼仪快速出具正式带有效期的报价单（PI）。');

    const draftByMarket = {
      mena: `Ramadan Kareem & Greetings from Shenzhen. Thank you for your inquiry for 5,000 pcs aroma diffusers. We can support CIF Jebel Ali with ESMA/GCC compliance documentation. For payment, we accept irrevocable L/C at sight (or 30% T/T deposit + 70% balance before shipment). Respecting Friday Jumu'ah, we have scheduled our follow-up for Saturday morning GST.`,
      japan: `いつも大変お世話になっております。深圳メーカー担当でございます。GaN急速充電器（初回300個）のお問い合わせありがとうございます。PSEおよびMETI届出書類のご提出が可能でございます。FOB深圳価格とお見積書を添付いたしますので、恐れ入りますがご確認のほどよろしくお願い申し上げます。`,
      korea: `안녕하세요, 심천 제조사 담당자입니다. 쿠팡/와디즈용 제품 1,000개 문의 감사드립니다. 당사는 KC 및 KCC 인증 서류 제공이 가능하며, FOB 심천 기준 견적서와 T/T 30/70 결제 조건을 첨부해 드립니다. 확인 후 회신 부탁드립니다.`,
      us_eu: `Dear Procurement Team, thank you for your inquiry. To protect both parties under US/EU customs and FTC/FDA regulations, all shipments include verified CE/FCC test reports and compliant wellness labeling (no medical cure claims). For initial orders, we support FOB Shenzhen or CIF with company T/T 30/70 or confirmed L/C.`,
      sea: `Dear Partner, thank you for reaching out. Our products comply with regional quality standards and Halal-safe packaging guidelines (no sensitive animal/alcohol symbols). Please find our FOB Shenzhen quotation and sample lead time attached.`,
    };

    return {
      market,
      marketName,
      incoterm,
      incoLevel,
      incoNote,
      payment,
      payLevel,
      payNote,
      qty,
      certs: [...new Set(certs)],
      alerts,
      replyDraft: draftByMarket[market] || draftByMarket.us_eu,
    };
  }

  function renderRfqResult(raw) {
    const out = document.getElementById('rfqOutput');
    if (!out) return;
    const { D, I } = getI();
    const r = parseRfqText(raw);
    const localizedMarket = D.markets?.[r.market] || r.marketName;
    const overallCls = r.payLevel === 'risk' || r.incoLevel === 'risk'
      ? 'is-risk'
      : (r.payLevel === 'warn' || r.incoLevel === 'warn' ? 'is-warn' : 'is-ok');
    const overallLabel = overallCls === 'is-risk'
      ? (D.highRisk || '高危红线')
      : overallCls === 'is-warn'
        ? (D.medRisk || '需复核条款')
        : 'CLEAR · 安全可报';

    out.innerHTML = `
      <div class="rfq-dossier is-fresh">
        <div class="rfq-dossier-head">
          <span class="rfq-dh-title">STRUCTURED TRADE DOSSIER</span>
          <span class="rfq-dh-pill ${overallCls}"><span class="rfq-dh-dot"></span>${overallLabel}</span>
        </div>
        <div class="rfq-kpis">
          <div class="rfq-kpi">
            <span class="rk-k">${I.rfqFieldMarket || '识别目标市场'}</span>
            <strong class="rk-v">${FLAGS[r.market] || ''}${localizedMarket}</strong>
          </div>
          <div class="rfq-kpi">
            <span class="rk-k">${I.rfqFieldMoq || '采购量 (MOQ)'}</span>
            <strong class="rk-v">${r.qty}</strong>
          </div>
          <div class="rfq-kpi is-${r.incoLevel}">
            <span class="rk-k"><i class="rk-dot"></i>${I.rfqFieldIncoterm || '贸易术语'}</span>
            <strong class="rk-v">${r.incoterm}</strong>
          </div>
          <div class="rfq-kpi is-${r.payLevel}">
            <span class="rk-k"><i class="rk-dot"></i>${I.rfqFieldPay || '付款方式信号'}</span>
            <strong class="rk-v">${r.payment}</strong>
          </div>
        </div>
        <div class="rfq-certs">
          <span class="rfq-ck">${I.rfqFieldCert || '命中强制认证'}</span>
          <div class="rfq-cert-list">${r.certs.map((c) => `<span class="rfq-cert-tag">${c}</span>`).join('')}</div>
        </div>
        <div class="rfq-alerts">
          ${r.alerts.map((a) => `<div class="rfq-alert-item ${overallCls}">${a}</div>`).join('')}
        </div>
        <div class="rfq-actions">
          <button type="button" class="btn-primary rfq-cta-full" id="rfqJumpCalBtn">${I.rfqSendBtn || '一键带入工作台校验回盘 →'}</button>
        </div>
      </div>`;

    document.getElementById('rfqJumpCalBtn')?.addEventListener('click', () => {
      // 联动跳回 Tab 1 并预填市场、B2B 询盘渠道与建议回盘
      const calTab = document.querySelector('.tab[data-tab="calibrate"]');
      calTab?.click();
      const mChip = document.querySelector(`#marketGroup .chip[data-market="${r.market}"]`);
      mChip?.click();
      const chChip = document.querySelector('#channelGroup .chip[data-channel="b2b_inquiry"]');
      chChip?.click();
      const input = document.getElementById('inputText');
      if (input) {
        input.value = r.replyDraft;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus();
      }
    });
  }

  function renderIntelView() {
    const root = document.getElementById('intelDashboard');
    if (!root) return;
    const { D, I } = getI();
    const prevRfq = document.getElementById('rfqInput')?.value || RFQ_SAMPLES[0].text;

    root.innerHTML = `
      <div class="intel-section-head">
        <span class="label">${I.clockKicker || 'GLOBAL TRADE CLOCK · 全球出海枢纽实时商务作息'}</span>
        <span class="hint">${I.clockSub || '实时同步大湾区与五大目标市场时差及宗教休市提醒'}</span>
      </div>
      <div class="intel-clock-bar" id="intelClockBar"></div>

      <!-- 外贸询盘结构化解析器（RFQ Parser） -->
      <div class="intel-card rfq-card">
        <div class="rfq-card-head">
          <div class="rfq-ch-left">
            <h3 class="rfq-ch-title">${I.rfqTitle || '外贸客户询盘一键解析'}</h3>
            <p class="rfq-ch-sub">${I.rfqSub || '粘贴英文 / 日文 / 韩文采购邮件，自动提取目标市场、MOQ、贸易术语、结算红线与强制认证。'}</p>
          </div>
          <span class="rfq-ch-badge">B2B RFQ ENGINE</span>
        </div>
        <div class="rfq-grid">
          <div class="rfq-left">
            <div class="rfq-samples" id="rfqSampleBar">
              ${RFQ_SAMPLES.map((s, idx) => {
                const mKey = s.id.includes('dubai') ? 'mena' : s.id.includes('tokyo') ? 'japan' : s.id.includes('seoul') ? 'korea' : 'us_eu';
                const on = prevRfq === s.text ? ' is-active' : '';
                return `<button type="button" class="rfq-sbtn${on}" data-rfq-id="${s.id}">${FLAGS[mKey] || ''}<span>${(I.rfqSamples && I.rfqSamples[idx]) || s.label}</span></button>`;
              }).join('')}
            </div>
            <div class="rfq-editor-shell">
              <textarea id="rfqInput" class="input-area rfq-textarea" placeholder="${I.rfqPlaceholder || '粘贴海外买家询盘邮件……'}">${prevRfq}</textarea>
              <div class="rfq-editor-foot">
                <span class="rfq-ef-hint">EN / JA / KO / ZH · Auto-Extract</span>
                <button type="button" class="mini-btn rfq-parse-btn" id="rfqParseBtn">${I.rfqParseBtn || '立即结构化解析'}</button>
              </div>
            </div>
          </div>
          <div class="rfq-right" id="rfqOutput"></div>
        </div>
      </div>

      <div class="intel-market-tabs" id="intelMarketTabs" role="tablist">
        ${Object.entries(MARKETS)
          .map(
            ([k, v]) => `
          <button type="button" class="im-tab${state.market === k ? ' is-active' : ''}" data-im="${k}">
            ${FLAGS[k] || ''}<span>${D.markets?.[k] || v.name}</span>
          </button>`,
          )
          .join('')}
      </div>

      <div class="intel-grid">
        <div class="intel-card">
          <div class="matrix-head">
            <span class="label">${I.certTitle || '出货前强制认证与单证核验清单'}</span>
            <span class="hint">${I.certSub || '勾选已备齐项，实时计算就绪度'}</span>
          </div>
          <div class="intel-docs-layout">
            <div class="intel-docs-list" id="intelDocsList"></div>
            <div class="intel-readiness-gauge" id="intelReadinessGauge"></div>
          </div>
        </div>

        <div class="intel-card">
          <div class="matrix-head">
            <span class="label">${I.priceTitle || '海外多币种定价锚点与落地利润试算'}</span>
            <span class="hint">${I.priceSub || '识别低价骗局红旗与无支撑高溢价'}</span>
          </div>
          <div class="ip-controls">
            <label class="ip-field">
              <span>${I.priceExwLabel || '产品出厂成本（EXW 人民币 ¥）'}</span>
              <div class="ip-input-row">
                <input type="range" id="exwRange" min="20" max="600" step="5" value="${state.exwCny}">
                <input type="number" id="exwNum" min="5" max="10000" value="${state.exwCny}">
              </div>
            </label>
            <label class="ip-field">
              <span>${I.priceRetailLabel || '计划海外零售价（USD $）'}</span>
              <div class="ip-input-row">
                <input type="range" id="retailRange" min="15" max="300" step="1" value="${state.retailUsd}">
                <input type="number" id="retailNum" min="5" max="5000" value="${state.retailUsd}">
              </div>
            </label>
          </div>
          <div id="intelPricingOut"></div>
        </div>
      </div>`;

    root.querySelectorAll('[data-im]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.market = btn.dataset.im;
        root.querySelectorAll('[data-im]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderReadiness();
        renderPricingCalc();
      });
    });

    const syncPricing = (exw, retail) => {
      state.exwCny = Math.max(5, Number(exw) || 95);
      state.retailUsd = Math.max(5, Number(retail) || 59);
      const er = document.getElementById('exwRange');
      const en = document.getElementById('exwNum');
      const rr = document.getElementById('retailRange');
      const rn = document.getElementById('retailNum');
      if (er) er.value = Math.min(600, state.exwCny);
      if (en) en.value = state.exwCny;
      if (rr) rr.value = Math.min(300, state.retailUsd);
      if (rn) rn.value = state.retailUsd;
      renderPricingCalc();
    };

    document.getElementById('exwRange')?.addEventListener('input', (e) => syncPricing(e.target.value, state.retailUsd));
    document.getElementById('exwNum')?.addEventListener('input', (e) => syncPricing(e.target.value, state.retailUsd));
    document.getElementById('retailRange')?.addEventListener('input', (e) => syncPricing(state.exwCny, e.target.value));
    document.getElementById('retailNum')?.addEventListener('input', (e) => syncPricing(state.exwCny, e.target.value));

    renderClockBar();
    renderRfqResult(prevRfq);
    renderReadiness();
    renderPricingCalc();

    root.querySelectorAll('.rfq-sbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = RFQ_SAMPLES.find((x) => x.id === btn.dataset.rfqId);
        const ta = document.getElementById('rfqInput');
        root.querySelectorAll('.rfq-sbtn').forEach((b) => b.classList.toggle('is-active', b === btn));
        if (sample && ta) {
          ta.value = sample.text;
          renderRfqResult(sample.text);
        }
      });
    });
    document.getElementById('rfqInput')?.addEventListener('input', (ev) => {
      renderRfqResult(ev.target.value);
    });
    document.getElementById('rfqParseBtn')?.addEventListener('click', () => {
      const val = document.getElementById('rfqInput')?.value || '';
      renderRfqResult(val);
    });

    clearInterval(state.clockTimer);
    state.clockTimer = setInterval(renderClockBar, 30000);
  }

  function initIntel() {
    loadChecks();
    renderIntelView();
  }

  window.__EU_INTEL_RERENDER__ = () => {
    if (document.getElementById('intelDashboard')?.children.length) {
      renderIntelView();
    }
  };

  window.__EU_INTEL__ = { initIntel, renderIntelView };
})();
