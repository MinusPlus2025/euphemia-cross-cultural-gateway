/* ============================================================
   Euphemia v73 · Signature Attention Choreography & Motion Engine
   对标 Stripe / Linear / Writer.com / Airwallex 的 60fps 动效系统：
   1. 鼠标跟随微光聚光灯（Stripe / Linear 卡片质感）
   2. IntersectionObserver 滚动错峰入场编排（引导视线逐层阅读）
   3. Hero 实时视差卡平滑雾化切换动效
   4. 数字弹性滚动递增（Airwallex / Stripe 指标质感）
   5. 校准执行时的沉浸式扫描光束反馈
   ============================================================ */
(function () {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Stripe / Linear 级卡片鼠标跟随微光（纯 CSS 变量，60fps 零重排）
  function initCursorSpotlight() {
    if (reduced) return;
    const SELECTOR = '.preset-card, .atlas-card.is-visual, .hero-visual, .ic-card, .rfq-dossier';
    document.addEventListener(
      'pointermove',
      (ev) => {
        const card = ev.target && ev.target.closest ? ev.target.closest(SELECTOR) : null;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(ev.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(ev.clientY - rect.top).toFixed(1)}px`);
      },
      { passive: true },
    );
  }

  // 2. IntersectionObserver 滚动错峰入场编排
  let revealObserver = null;
  function initScrollChoreography() {
    if (reduced || !('IntersectionObserver' in window)) return;
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );
    observeRevealTargets(document);

    // 监听动态渲染区域（Tab 2 图谱、Tab 3 情报、Tab 1 结果区）
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) observeRevealTargets(node);
        });
      }
    });
    const main = document.querySelector('main.wrap');
    if (main) mo.observe(main, { childList: true, subtree: true });
  }

  function observeRevealTargets(root) {
    if (!revealObserver) return;
    const targets = root.querySelectorAll
      ? root.querySelectorAll('.preset-card, .atlas-card, .ic-card, .intel-card, .risk-card, .panel.input-panel')
      : [];
    targets.forEach((el, idx) => {
      if (el.dataset.euRevealBound) return;
      el.dataset.euRevealBound = '1';
      el.classList.add('eu-reveal');
      el.style.setProperty('--reveal-delay', `${Math.min((idx % 6) * 45, 220)}ms`);
      revealObserver.observe(el);
    });
  }

  // 3. Writer.com 级聚焦专注模式（光标进入输入框时，工作台柔和升起聚焦）
  function initWorkspaceFocus() {
    const input = document.getElementById('inputText');
    const panel = document.querySelector('.panel.input-panel.is-workspace');
    if (!input || !panel) return;
    input.addEventListener('focus', () => panel.classList.add('is-focused-canvas'));
    input.addEventListener('blur', () => panel.classList.remove('is-focused-canvas'));
  }

  // 4. 校准执行时的沉浸式扫描光束（监听 #submitBtn.disabled 与 statusText）
  function initScanBeamFeedback() {
    const panel = document.querySelector('.panel.input-panel.is-workspace');
    const status = document.getElementById('statusText');
    if (!panel || !status) return;
    const syncScan = () => {
      const txt = (status.textContent || '').trim();
      const scanning = /正在|检索|分析|calibrat|audit|analyz/i.test(txt);
      panel.classList.toggle('is-scanning', scanning);
    };
    const obs = new MutationObserver(syncScan);
    obs.observe(status, { childList: true, characterData: true, subtree: true });
  }

  // 5. 数字弹性滚动递增（Airwallex / Stripe 指标质感）
  function animateNumber(el, target, duration = 680) {
    if (!el || reduced) return;
    const end = Number(target);
    if (!Number.isFinite(end)) return;
    const start = 0;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(start + (end - start) * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function initGaugeRollUp() {
    const resArea = document.getElementById('resultArea');
    if (!resArea || reduced) return;
    let lastScore = 0;
    const mo = new MutationObserver(() => {
      const scoreEl = resArea.querySelector('.gauge-num');
      if (scoreEl) {
        const val = parseInt(scoreEl.textContent, 10);
        if (Number.isFinite(val) && val > 0 && val !== lastScore) {
          const from = lastScore > 0 ? lastScore : 0;
          lastScore = val;
          if (from === 0) {
            animateNumber(scoreEl, val, 640);
          } else {
            const t0 = performance.now();
            const step = (now) => {
              const p = Math.min(1, (now - t0) / 480);
              const eased = 1 - Math.pow(1 - p, 3);
              scoreEl.textContent = String(Math.round(from + (val - from) * eased));
              if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }
        }
      }
      // 全部风险采纳达成 READY TO SHIP 时触发祖母绿放行光波庆祝反馈
      const seal = resArea.querySelector('#allResolvedSeal');
      if (seal && !seal.hidden && !seal.dataset.celebrated) {
        seal.dataset.celebrated = '1';
        seal.classList.add('is-stamp-in');
        const gaugeBox = resArea.querySelector('.gauge-box, .gauge-wrap');
        if (gaugeBox) {
          gaugeBox.classList.remove('is-ship-celebrate');
          void gaugeBox.offsetWidth;
          gaugeBox.classList.add('is-ship-celebrate');
        }
      } else if (seal && seal.hidden) {
        delete seal.dataset.celebrated;
      }
    });
    mo.observe(resArea, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  // 6. Hero 实时视差卡雾化平滑过渡（3 秒自动叙事演进）
  function initHeroParallaxMorph() {
    if (reduced) return;
    const cnEl = document.getElementById('hvCn');
    const body = document.getElementById('hvBody');
    if (!cnEl || !body) return;
    const mo = new MutationObserver(() => {
      body.classList.remove('is-morphing');
      void body.offsetWidth;
      body.classList.add('is-morphing');
    });
    mo.observe(cnEl, { childList: true, characterData: true, subtree: true });
  }

  // 7. Tab 2 & Tab 3 无缝羽化融图多场景自动轮播（4.8s 丝滑叠化）
  function initHeroBleedCarousels() {
    document.querySelectorAll('[data-hero-carousel]').forEach((stage) => {
      const slides = [...stage.querySelectorAll('.hbs-slide')];
      const dots = [...stage.querySelectorAll('.hbs-dots button')];
      const locEl = stage.querySelector('.hbs-loc-txt');
      if (slides.length < 2) return;
      let idx = 0;
      const show = (next) => {
        idx = (next + slides.length) % slides.length;
        slides.forEach((img, i) => img.classList.toggle('is-on', i === idx));
        dots.forEach((btn, i) => btn.classList.toggle('is-on', i === idx));
        if (locEl) locEl.textContent = slides[idx].dataset.loc || '';
      };
      dots.forEach((btn) => {
        btn.addEventListener('click', () => show(Number(btn.dataset.idx) || 0));
      });
      if (!reduced) {
        let timer = setInterval(() => show(idx + 1), 4800);
        stage.addEventListener('mouseenter', () => clearInterval(timer));
        stage.addEventListener('mouseleave', () => {
          clearInterval(timer);
          timer = setInterval(() => show(idx + 1), 4800);
        });
      }
    });
  }

  // 8. Apple / Linear 级平滑滑动胶囊（选中态物理滑块 + 鼠标划过跟随滑影）
  function attachSlidingRail(container, itemSelector, activeClass) {
    if (!container || container.dataset.slideBound) return;
    container.dataset.slideBound = '1';
    container.classList.add('has-slide-rail');

    const hoverEl = document.createElement('span');
    hoverEl.className = 'eu-slide-hover';
    hoverEl.setAttribute('aria-hidden', 'true');

    const activeEl = document.createElement('span');
    activeEl.className = 'eu-slide-active';
    activeEl.setAttribute('aria-hidden', 'true');

    container.prepend(activeEl);
    container.prepend(hoverEl);

    const place = (el, target, show = true) => {
      if (!target) {
        el.style.opacity = '0';
        return;
      }
      const cRect = container.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      if (tRect.width === 0) return;
      el.style.width = `${tRect.width}px`;
      el.style.height = `${tRect.height}px`;
      el.style.transform = `translate3d(${(tRect.left - cRect.left).toFixed(1)}px, ${(tRect.top - cRect.top).toFixed(1)}px, 0)`;
      el.style.opacity = show ? '1' : '0';
    };

    const syncActive = () => {
      const cur = container.querySelector(`${itemSelector}.${activeClass}`);
      place(activeEl, cur, Boolean(cur));
    };

    container.addEventListener('pointermove', (ev) => {
      const item = ev.target && ev.target.closest ? ev.target.closest(itemSelector) : null;
      if (item && container.contains(item)) {
        place(hoverEl, item, true);
      }
    });
    container.addEventListener('pointerleave', () => {
      hoverEl.style.opacity = '0';
    });
    container.addEventListener('click', () => {
      requestAnimationFrame(syncActive);
    });

    const mo = new MutationObserver(() => requestAnimationFrame(syncActive));
    mo.observe(container, { attributes: true, subtree: true, attributeFilter: ['class'] });
    window.addEventListener('resize', syncActive);
    requestAnimationFrame(syncActive);
    setTimeout(syncActive, 180);
  }

  function initSlidingRails() {
    attachSlidingRail(document.getElementById('marketGroup'), '.market-card', 'is-on');
    attachSlidingRail(document.querySelector('.topbar .tabs'), '.tab', 'is-active');

    // Tab 3 市场条是动态渲染的，通过 MutationObserver 自动绑定平滑滑块
    const intelRoot = document.getElementById('intelDashboard');
    if (intelRoot) {
      const bindIntelRail = () => {
        const bar = document.getElementById('intelMarketTabs');
        if (bar) attachSlidingRail(bar, '.im-tab', 'is-active');
      };
      bindIntelRail();
      new MutationObserver(bindIntelRail).observe(intelRoot, { childList: true, subtree: true });
    }
  }

  // 9. 工作台视觉引导状态（空态引导聚焦输入 / 输入满10字后引导聚焦主按钮）
  function initWorkspaceGuideState() {
    const input = document.getElementById('inputText');
    const panel = document.querySelector('.panel.input-panel.is-workspace');
    if (!input || !panel) return;
    const sync = () => {
      const len = input.value.trim().length;
      panel.classList.toggle('is-empty-guide', len < 10);
      panel.classList.toggle('is-ready-guide', len >= 10);
    };
    input.addEventListener('input', sync);
    sync();
  }

  // 10. 首屏 3 大价值卡 & 深曜石 KPI 条：鼠标跟随高光 + 数字滚入 + 法规底座巡航呼吸
  function initHeroPillarsAndKpiMotion() {
    if (reduced) return;
    const targets = document.querySelectorAll('.hero-value-grid .hvg-item, .hero-kpi-bar');
    targets.forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }, { passive: true });
    });

    const kpiBar = document.querySelector('.hero-kpi-bar');
    if (kpiBar) {
      let counted = false;
      const runKpiCountUp = () => {
        if (counted) return;
        counted = true;
        const items = kpiBar.querySelectorAll('.hk-item');
        items.forEach((item, idx) => {
          const numEl = item.querySelector('.hk-num');
          if (!numEl) return;
          const firstNode = numEl.firstChild;
          if (firstNode && firstNode.nodeType === Node.TEXT_NODE) {
            const raw = firstNode.textContent.trim();
            if (/^\d+$/.test(raw)) {
              const target = parseInt(raw, 10);
              if (target > 0) {
                const dur = 680 + idx * 140;
                const t0 = performance.now();
                const step = (now) => {
                  const p = Math.min(1, (now - t0) / dur);
                  const eased = 1 - Math.pow(1 - p, 3);
                  firstNode.textContent = String(Math.round(target * eased));
                  if (p < 1) requestAnimationFrame(step);
                  else {
                    firstNode.textContent = String(target);
                    item.classList.add('is-pulse');
                  }
                };
                firstNode.textContent = '0';
                requestAnimationFrame(step);
              } else {
                setTimeout(() => item.classList.add('is-pulse'), 450 + idx * 120);
              }
            } else {
              setTimeout(() => item.classList.add('is-pulse'), 620 + idx * 100);
            }
          }
        });
      };

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((en) => en.isIntersecting)) {
            runKpiCountUp();
            io.disconnect();
          }
        }, { threshold: 0.25 });
        io.observe(kpiBar);
      } else {
        runKpiCountUp();
      }

      // 法规底座巡航呼吸灯（每 2.1s 依次点亮一条权威法规标准）
      const spans = Array.from(kpiBar.querySelectorAll('.hk-authority-strip span'));
      if (spans.length) {
        let cur = 0;
        const tick = () => {
          spans.forEach((s, i) => s.classList.toggle('is-lit', i === cur));
          cur = (cur + 1) % spans.length;
        };
        tick();
        setInterval(tick, 2100);
      }
    }
  }

  // 11. 首屏 WRITER Research 同款逐字符 Canvas 噪声注入 → 标红拦截 → 钴蓝校准修复引擎 + 双翼圆形实景微对比
  function initHeroLivingCultureStage() {
    if (reduced) return;
    const stage = document.getElementById('heroInteractiveStage');
    const matrix = document.getElementById('heroLivingMatrix');
    const trail = document.getElementById('heroSceneTrail');
    if (!stage || !matrix || !trail) return;

    // 1. 逐字符固定栅格 Canvas：零重排抖动，鼠标划过即注入跨文化冲突字符（红）并逐字平滑修复（钴蓝→纯净）
    matrix.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hlm-canvas';
    matrix.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const linesCorpus = [
      'JP 景品表示法準拠  黒金和紙化粧箱 3点セット  JIS照度実測基準  贈答規範準拠  1年間国内保証付き  ',
      'US FTC & FDA Substantiated  Low-Glare Optical Engine  Precision-Engineered $149  Value-Anchored  ',
      'MY JAKIM Halal MS 1500 Verified  Alcohol-Free Botanical Formula  Geometric Crest  Clean Label  ',
      'KR 표시광고법 준수  KC 인증 완료  묵금 인쇄 패키지  격식체 경어 교정  소비자 신뢰 기준 통과  ',
      'MENA ESMA & SABER CoC Ready  Gulf Retail Compliance Verified  Ramadan Courtesy  Zero Taboo  ',
      'B2B Trade Shield  T/T 30% + L/C Verified  Sinosure Credit Guard  Dual-Source URL Whitelist  ',
    ];
    const noisePool = '✗!红4?誤訳§禁#%×&@忌*';

    const CELL_W = 11.5;
    const CELL_H = 21;
    let cols = 0;
    let rows = 0;
    let cells = [];
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = 0;
    let viewH = 0;

    function buildGrid() {
      const rect = matrix.getBoundingClientRect();
      viewW = Math.max(320, Math.floor(rect.width));
      viewH = Math.max(320, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;

      cols = Math.floor((viewW - 32) / CELL_W);
      rows = Math.floor((viewH - 24) / CELL_H);
      cells = new Array(cols * rows);

      for (let r = 0; r < rows; r += 1) {
        const line = linesCorpus[r % linesCorpus.length];
        const offset = (r * 17) % line.length;
        for (let c = 0; c < cols; c += 1) {
          const ch = line[(c + offset) % line.length];
          cells[r * cols + c] = {
            ch,
            x: 16 + c * CELL_W,
            y: 18 + r * CELL_H,
            state: 0,      // 0=clean, 1=flagged(noise/red), 2=repaired(cobalt)
            timer: 0,
            noise: ch,
            jitterX: 0,
            jitterY: 0,
          };
        }
      }
    }

    buildGrid();
    window.addEventListener('resize', buildGrid, { passive: true });

    function injectBrush(mx, my) {
      const brushR = 52;
      const minC = Math.max(0, Math.floor((mx - brushR - 16) / CELL_W));
      const maxC = Math.min(cols - 1, Math.ceil((mx + brushR - 16) / CELL_W));
      const minR = Math.max(0, Math.floor((my - brushR - 18) / CELL_H));
      const maxR = Math.min(rows - 1, Math.ceil((my + brushR - 18) / CELL_H));

      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          const cell = cells[r * cols + c];
          if (!cell || cell.ch === ' ') continue;
          const dist = Math.hypot(cell.x - mx, cell.y - my);
          if (dist < brushR) {
            const prob = (1 - dist / brushR) * 0.72;
            if (cell.state === 0 && Math.random() < prob) {
              cell.state = 1;
              cell.timer = 460 + Math.random() * 440;
              cell.noise = noisePool[Math.floor(Math.random() * noisePool.length)];
              cell.jitterX = (Math.random() - 0.5) * 2.2;
              cell.jitterY = (Math.random() - 0.5) * 2.0;
            }
          }
        }
      }
    }

    let lastFrame = performance.now();
    function renderCanvas(now) {
      const dt = Math.min(48, now - lastFrame);
      lastFrame = now;

      if (!document.hidden && viewW > 0 && viewH > 0) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, viewW, viewH);
        ctx.font = '500 11.5px ui-monospace, SFMono-Regular, Menlo, Monaco, "PingFang SC", monospace';
        ctx.textBaseline = 'middle';

        const baseColor = isDark ? 'rgba(248, 250, 252, 0.20)' : 'rgba(15, 23, 42, 0.19)';
        const redBg = isDark ? 'rgba(239, 68, 68, 0.24)' : 'rgba(239, 68, 68, 0.13)';
        const redFg = isDark ? '#FCA5A5' : '#DC2626';
        const blueBg = isDark ? 'rgba(59, 130, 246, 0.24)' : 'rgba(29, 78, 216, 0.12)';
        const blueFg = isDark ? '#93C5FD' : '#1D4ED8';

        for (let i = 0; i < cells.length; i += 1) {
          const cell = cells[i];
          if (cell.ch === ' ') continue;

          if (cell.state === 1) {
            cell.timer -= dt;
            // 高频微扰动字符（模拟噪声检测）
            if (Math.random() < 0.08) {
              cell.noise = noisePool[Math.floor(Math.random() * noisePool.length)];
            }
            ctx.fillStyle = redBg;
            ctx.fillRect(cell.x - 1.5, cell.y - 8.5, CELL_W + 1, 17);
            ctx.fillStyle = redFg;
            ctx.fillText(cell.noise, cell.x + cell.jitterX, cell.y + cell.jitterY);
            if (cell.timer <= 0) {
              cell.state = 2;
              cell.timer = 520 + Math.random() * 280;
            }
          } else if (cell.state === 2) {
            cell.timer -= dt;
            const alpha = Math.max(0, Math.min(1, cell.timer / 520));
            ctx.save();
            ctx.globalAlpha = 0.25 + alpha * 0.75;
            ctx.fillStyle = blueBg;
            ctx.fillRect(cell.x - 1.5, cell.y - 8.5, CELL_W + 1, 17);
            ctx.fillStyle = blueFg;
            ctx.fillText(cell.ch, cell.x, cell.y);
            ctx.restore();
            if (cell.timer <= 0) {
              cell.state = 0;
            }
          } else {
            ctx.fillStyle = baseColor;
            ctx.fillText(cell.ch, cell.x, cell.y);
          }
        }
      }
      requestAnimationFrame(renderCanvas);
    }
    requestAnimationFrame(renderCanvas);

    // 2. 双翼圆形实景微对比卡片（外翼安全区，零遮挡正中文案）
    const scenes = [
      {
        img: './assets/scenes/jp-after.jpg',
        city: 'TOKYO · JP',
        bad: '✗ 正红4件套 · 葬礼与谐音忌讳',
        good: '✓ 黑金和纸3件 · 景品法放行',
      },
      {
        img: './assets/scenes/my-after.jpg',
        city: 'KUALA LUMPUR · MY',
        bad: '✗ 萌宠狗爪印 · 触碰清真禁忌',
        good: '✓ 几何星月纹 · JAKIM 合规',
      },
      {
        img: './assets/scenes/kr-red-ink.jpg',
        city: 'SEOUL · KR',
        bad: '✗ 红字印姓名 · 韩国丧葬红线',
        good: '✓ 烫金敬语版 · KC 认证放行',
      },
      {
        img: './assets/scenes/mena-after.jpg',
        city: 'DUBAI · MENA',
        bad: '✗ 斋月买一送一 · 宗教语境失礼',
        good: '✓ 斋月礼遇祝福 · SABER 就绪',
      },
      {
        img: './assets/scenes/ks-after.jpg',
        city: 'NEW YORK · US',
        bad: '✗ 医疗级$19 · FDA高危+低价贬值',
        good: '✓ 光学实测 · $149 价值锚定',
      },
    ];
    let sceneIdx = 0;
    let lastSpawnAt = 0;
    let lastX = 0;
    let lastY = 0;

    function getWingBounds() {
      const rect = stage.getBoundingClientRect();
      const copyEl = stage.querySelector('.hero-copy');
      const copyRect = copyEl ? copyEl.getBoundingClientRect() : null;
      const cardHalfW = 118;
      const gap = 24;
      const leftMax = copyRect ? (copyRect.left - rect.left - gap - cardHalfW) : (rect.width * 0.16);
      const rightMin = copyRect ? (copyRect.right - rect.left + gap + cardHalfW) : (rect.width * 0.84);
      const minX = cardHalfW + 14;
      const maxX = rect.width - cardHalfW - 14;
      return {
        rect,
        hasLeft: leftMax >= minX,
        hasRight: rightMin <= maxX,
        leftMin: minX,
        leftMax,
        rightMin,
        rightMax: maxX,
      };
    }

    function spawnSceneCard(side, rawY) {
      if (trail.childElementCount >= 3) return;
      const b = getWingBounds();
      if (side === 'left' && !b.hasLeft) return;
      if (side === 'right' && !b.hasRight) return;
      const x = side === 'left'
        ? (b.leftMin + b.leftMax) / 2
        : (b.rightMin + b.rightMax) / 2;
      const y = Math.max(84, Math.min(392, rawY));
      const s = scenes[sceneIdx % scenes.length];
      sceneIdx += 1;
      const card = document.createElement('div');
      card.className = 'hst-card';
      const rot = (Math.random() * 3 - 1.5).toFixed(1) + 'deg';
      card.style.left = `${x}px`;
      card.style.top = `${y}px`;
      card.style.setProperty('--rot', rot);
      card.innerHTML =
        `<div class="hst-orb"><img src="${s.img}" alt="" loading="lazy"></div>` +
        `<div class="hst-body">` +
          `<div class="hst-city">${s.city}</div>` +
          `<div class="hst-bad">${s.bad}</div>` +
          `<div class="hst-good">${s.good}</div>` +
        `</div>`;
      trail.appendChild(card);
      setTimeout(() => card.remove(), 3450);
    }

    stage.addEventListener('pointermove', (e) => {
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();

      // 1. 鼠标随意滑过字阵：逐字符注入红线噪声 → 自动标红拦截 → 钴蓝平滑修复
      if (y >= 0 && y <= viewH) {
        injectBrush(x, y);
      }

      // 2. 左右全高两翼安全区浮现圆形实景微对比卡片
      const b = getWingBounds();
      const inLeft = b.hasLeft && x <= b.leftMax + 90;
      const inRight = b.hasRight && x >= b.rightMin - 90;
      const dist = Math.hypot(x - lastX, y - lastY);
      if ((inLeft || inRight) && y < 440 && dist > 64 && now - lastSpawnAt > 720) {
        lastSpawnAt = now;
        lastX = x;
        lastY = y;
        spawnSceneCard(inLeft ? 'left' : 'right', y);
      }
    }, { passive: true });

    // 首屏加载：左右两翼轻柔扫过一笔逐字修复波 + 呈现三枚圆形实景对比
    setTimeout(() => {
      if (viewW > 600) {
        injectBrush(160, 110);
        setTimeout(() => injectBrush(viewW - 180, 150), 260);
        setTimeout(() => injectBrush(190, 340), 520);
      }
      spawnSceneCard('left', 136);
      setTimeout(() => spawnSceneCard('left', 362), 380);
      setTimeout(() => spawnSceneCard('right', 338), 680);
    }, 420);

    // 静默状态下每 2.4s 在左右外翼轻柔触发一次逐字修复涟漪与圆形实景轮巡
    const slots = [
      ['left', 132],
      ['right', 356],
      ['left', 362],
      ['right', 148],
    ];
    let autoTick = 0;
    setInterval(() => {
      if (document.hidden) return;
      autoTick += 1;
      const isLeftWave = autoTick % 2 === 0;
      const wx = isLeftWave ? (90 + Math.random() * 190) : (viewW - 90 - Math.random() * 190);
      const wy = 70 + Math.random() * 310;
      injectBrush(wx, wy);
      if (trail.childElementCount < 3) {
        const [side, slotY] = slots[autoTick % slots.length];
        spawnSceneCard(side, slotY + (Math.random() * 26 - 13));
      }
    }, 2400);
  }

  function boot() {
    initCursorSpotlight();
    initScrollChoreography();
    initWorkspaceFocus();
    initScanBeamFeedback();
    initGaugeRollUp();
    initHeroParallaxMorph();
    initHeroBleedCarousels();
    initSlidingRails();
    initWorkspaceGuideState();
    initHeroPillarsAndKpiMotion();
    initHeroLivingCultureStage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.__EU_MOTION__ = { animateNumber };
})();
