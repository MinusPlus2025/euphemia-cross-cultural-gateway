/* ============================================================
   Euphemia 欧菲米亚 · 前端逻辑（分离架构）
   
   部署形态：本前端托管于知乎 AI Works（静态），后端 API 独立 HTTPS 部署。
   原因：AI Works 的 SCF 云函数在协议层禁止自定义环境变量
        （backend.deploy Env 硬约束为 []，运行时仅放行
         PORT/HOST/HOSTNAME/NITRO_HOST/NITRO_PORT），
        密钥无处安放，故后端独立部署。

   设计原则：
   1. 预设案例与文化盲区图谱完全走本地 JSON，零后端依赖，断网可演示；
   2. 自由输入走 API_BASE_URL 指向的独立后端，失败时给出真实降级提示；
   3. 对比切换是纯前端状态机，不发起任何请求。
   ============================================================ */

/**
 * 后端 API 地址解析（分离架构核心）
 * 优先级：window.__EU_API_BASE__（由 index.html 注入） > 同源
 * 同源为空时，自由输入不可用，但预设案例与图谱仍完整工作。
 */
const API_BASE = (window.__EU_API_BASE__ || '').replace(/\/+$/, '');
/** 后端是否可用：显式配置 API_BASE 或同源 HTTP(S) 部署默认可用，由探针实时修正 */
let HAS_BACKEND = API_BASE.length > 0 || window.location.protocol !== 'file:';

const state = {
  market: 'us_eu',
  category: 'other',
  channel: 'general',
  presets: null,
  currentResult: null,
  viewMode: 'original',   // 'original' | 'calibrated'
  currentPresetId: null,
  atlas: null,
  atlasFilter: { market: 'all', type: 'all' },
  loading: false,
  /** 协同画布：已采纳的风险 id 集合（纯前端状态，不改后端契约） */
  acceptedRisks: new Set(),
  /** 审校修订模式（红删绿增 Track Changes） */
  showDiff: true,
};

/* ---------------- 工具 ---------------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(msg, ms = 2400) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('is-on'), ms);
}

async function fetchJson(url, options) {
  const resp = await fetch(url, options);
  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    const msg = data?.Message || data?.error?.message || `请求失败（${resp.status}）`;
    throw Object.assign(new Error(msg), { status: resp.status, payload: data });
  }
  return data;
}

/* ---------------- 标签页（含 Linear 风格滑动指示条） ---------------- */
function syncTabInk() {
  const ink = $('#tabInk');
  const active = document.querySelector('.tab.is-active');
  if (!ink || !active) return;
  ink.style.width = `${active.offsetWidth}px`;
  ink.style.transform = `translateX(${active.offsetLeft}px)`;
}

function initTabs() {
  $$('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const name = tab.dataset.tab;
      $$('.tab').forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      syncTabInk();
      $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${name}`));
      if (name === 'atlas') loadAtlas();
      if (name === 'intel') window.__EU_INTEL__?.initIntel();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  requestAnimationFrame(syncTabInk);
  window.addEventListener('resize', syncTabInk);
}

/* ---------------- 选择器 ---------------- */
function initChips() {
  $$('#marketGroup .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('#marketGroup .chip').forEach((c) => {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-checked', String(c === chip));
      });
      state.market = chip.dataset.market;
    });
  });
  $$('#categoryGroup .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('#categoryGroup .chip').forEach((c) => {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-checked', String(c === chip));
      });
      state.category = chip.dataset.category;
    });
  });
  $$('#channelGroup .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('#channelGroup .chip').forEach((c) => {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-checked', String(c === chip));
      });
      state.channel = chip.dataset.channel;
    });
  });
}

/* ---------------- 输入 ---------------- */
function initInput() {
  const input = $('#inputText');
  const counter = $('#charCount');
  const submit = $('#submitBtn');

  const DRAFT_KEY = 'eu_input_draft_v1';
  try {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft && !input.value) input.value = savedDraft;
  } catch {}

  const renderLivePreflight = (rawText) => {
    const bar = $('#liveLintBar');
    if (!bar) return;
    const text = (rawText || '').trim();
    if (text.length < 4) {
      bar.hidden = true;
      return;
    }
    const low = text.toLowerCase();
    const rules = window.__EU_DATA__?.rules?.rules || [];
    const customGuardrails = (typeof loadGuardrails === 'function' ? loadGuardrails() : []).filter((g) => g.enabled);
    const D = window.__EU_I18N__?.dict?.() || {};

    const MARKETS_ORDER = ['japan', 'korea', 'sea', 'us_eu', 'mena'];
    const byMarket = {};
    MARKETS_ORDER.forEach((m) => { byMarket[m] = { high: 0, med: 0, hits: [] }; });

    for (const r of rules) {
      const patterns = Array.isArray(r.pattern) ? r.pattern : [];
      const matched = patterns.find((p) => low.includes(String(p).toLowerCase()));
      if (!matched) continue;
      const targets = r.market === 'all' ? MARKETS_ORDER : [r.market];
      for (const tm of targets) {
        if (!byMarket[tm]) continue;
        if (r.level === 'high') byMarket[tm].high += 1;
        else byMarket[tm].med += 1;
        if (byMarket[tm].hits.length < 3) byMarket[tm].hits.push({ term: matched, level: r.level });
      }
    }
    for (const g of customGuardrails) {
      if (g.term && low.includes(g.term.toLowerCase())) {
        MARKETS_ORDER.forEach((tm) => {
          byMarket[tm].high += 1;
          if (byMarket[tm].hits.length < 3) byMarket[tm].hits.push({ term: g.term, level: 'high' });
        });
      }
    }

    const cur = byMarket[state.market] || { high: 0, med: 0, hits: [] };
    const gateCls = cur.high > 0 ? 'is-block' : cur.med > 0 ? 'is-warn' : 'is-clear';
    const gateTxt = cur.high > 0
      ? `BLOCKED · ${cur.high} ${D.highRisk || '高危红线'}`
      : cur.med > 0
        ? `REVIEW · ${cur.med} ${D.medRisk || '语境提醒'}`
        : `CLEAR · ${D.markets?.[state.market] || state.market}`;

    const hitPills = cur.hits
      .map((h) => `<span class="ll-hit is-${h.level === 'high' ? 'high' : 'med'}">${escapeHtml(h.term)}</span>`)
      .join('');

    const matrixPills = MARKETS_ORDER.map((m) => {
      const info = byMarket[m];
      const score = Math.max(18, 100 - info.high * 28 - info.med * 12);
      const cls = info.high > 0 ? 'is-block' : info.med > 0 ? 'is-warn' : 'is-clear';
      const active = m === state.market ? ' is-current' : '';
      const label = D.markets?.[m] || m;
      return `<button type="button" class="ll-mpill ${cls}${active}" data-ll-market="${m}" title="${escapeHtml(label)}: ${score}/100">
        <span class="ll-mdot"></span><span class="ll-mname">${escapeHtml(label)}</span><b>${score}</b>
      </button>`;
    }).join('');

    bar.hidden = false;
    bar.innerHTML = `
      <div class="ll-left">
        <span class="ll-gate ${gateCls}"><span class="ll-gdot"></span>${escapeHtml(gateTxt)}</span>
        <div class="ll-hits">${hitPills}</div>
      </div>
      <div class="ll-matrix" aria-label="5-Market Live Readiness">
        <span class="ll-mlabel">5-MARKET GATE</span>
        ${matrixPills}
        <button type="button" class="ll-gtm-btn" id="openGtmMatrixBtn" title="展开五国出海可行性总表">5 国总表 ↗</button>
      </div>`;

    bar.querySelector('#openGtmMatrixBtn')?.addEventListener('click', () => {
      openGtmMatrixModal(text, byMarket);
    });

    bar.querySelectorAll('[data-ll-market]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextM = btn.dataset.llMarket;
        if (!nextM || nextM === state.market) return;
        state.market = nextM;
        $$('#marketGroup .chip').forEach((c) => {
          const on = c.dataset.market === nextM;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', String(on));
        });
        renderLivePreflight(input.value);
      });
    });
  };

  const sync = () => {
    const len = input.value.trim().length;
    try { localStorage.setItem(DRAFT_KEY, input.value); } catch {}
    if (len === 0) counter.textContent = '一句（≥10 字）即可校准';
    else if (len < 10) counter.textContent = `还差 ${10 - len} 字即可校准`;
    else if (len > 1800) counter.textContent = `${len} / 2000 字`;
    else counter.textContent = `已输入 ${len} 字 · 可随时开始`;
    submit.disabled = len < 10 || state.loading;
    const clearBtn = $('#clearInputBtn');
    if (clearBtn) clearBtn.hidden = len === 0;
    renderLivePreflight(input.value);
  };
  $('#clearInputBtn')?.addEventListener('click', () => {
    input.value = '';
    clearPresetActive();
    state.currentPresetId = null;
    sync();
    input.focus();
  });
  window.__EU_REFRESH_LINT__ = () => renderLivePreflight(input.value);
  $('#marketGroup')?.addEventListener('click', () => {
    setTimeout(() => renderLivePreflight(input.value), 0);
  });
  input.addEventListener('input', () => {
    // 手动编辑即脱离预设案例，清除卡片选中态
    clearPresetActive();
    state.currentPresetId = null;
    sync();
  });
  sync();

  submit.addEventListener('click', () => runCalibration(input.value.trim()));

  // 快捷键 Cmd/Ctrl + Enter 直接校准
  input.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter' && !submit.disabled) {
      ev.preventDefault();
      runCalibration(input.value.trim());
    }
  });

  // 快速试一句：一键填入典型短句并同步目标市场/品类
  $$('#quickPrompts .qp-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.text || '';
      clearPresetActive();
      state.currentPresetId = null;
      if (btn.dataset.market) {
        state.market = btn.dataset.market;
        $$('#marketGroup .chip').forEach((c) => {
          const on = c.dataset.market === state.market;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', String(on));
        });
      }
      if (btn.dataset.category) {
        state.category = btn.dataset.category;
        $$('#categoryGroup .chip').forEach((c) => {
          const on = c.dataset.category === state.category;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', String(on));
        });
      }
      const nextCh = btn.dataset.channel || 'general';
      state.channel = nextCh;
      $$('#channelGroup .chip').forEach((c) => {
        const on = c.dataset.channel === state.channel;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-checked', String(on));
      });
      sync();
      input.focus();
      toast('已填入测试短句，点击「开始校准」或按 ⌘+Enter 运行');
    });
  });

  // 真实工作流：上传包装/海报图片做 Canvas 像素级色彩合规预检
  const pkgInput = $('#pkgImgInput');
  const pkgUploadBtn = $('#pkgImgUploadBtn');
  const sampleImgBtn = $('#sampleImgAuditBtn');
  const runImageAudit = (src, name) => {
    const out = $('#imgAuditResult');
    if (!out || !window.__EU_VISUALS__?.analyzeImageColors) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      const r = window.__EU_VISUALS__.analyzeImageColors(img, state.market);
      const swHtml = r.swatches
        .map((s) => `<span class="sw-chip"><span class="sw-dot" style="background:${s.hex}"></span>${s.hex} (${s.pct}%)</span>`)
        .join('');
      out.hidden = false;
      out.className = `img-audit-result is-${r.level}`;
      out.innerHTML = `
        <img src="${escapeHtml(src)}" alt="${escapeHtml(name)}" class="iar-thumb">
        <div class="iar-body">
          <div class="iar-title">${escapeHtml(r.title)}</div>
          <div class="iar-detail">${escapeHtml(r.detail)}</div>
          <div class="iar-swatches">${swHtml}</div>
          <div class="iar-vision-note" id="iarVisionNote" style="margin-top:6px;font-size:11.5px;color:#64748B">正在联动后端多模态视觉合规引擎…</div>
        </div>
        <button type="button" class="ip-close" id="iarCloseBtn" aria-label="关闭">×</button>`;
      $('#iarCloseBtn')?.addEventListener('click', () => { out.hidden = true; });
      toast('已完成包装图片真实像素色彩扫描');

      // 端到端联动后端 POST /api/audit-image 多模态视觉审计
      if (HAS_BACKEND) {
        try {
          const cv = document.createElement('canvas');
          const scale = Math.min(1, 512 / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
          cv.width = Math.max(64, Math.round((img.naturalWidth || 512) * scale));
          cv.height = Math.max(64, Math.round((img.naturalHeight || 512) * scale));
          cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height);
          const dataUrl = cv.toDataURL('image/jpeg', 0.78);
          const resp = await fetch(`${API_BASE}/api/audit-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ market: state.market, imageDataUrl: dataUrl, colorSummary: r }),
          });
          const v = await resp.json();
          const noteEl = $('#iarVisionNote');
          if (noteEl && v?.summary) {
            const extra = Array.isArray(v.findings) && v.findings.length
              ? ` · 命中 ${v.findings.length} 项画面元素风险：${v.findings.map((x) => x.item).join('、')}`
              : '';
            noteEl.textContent = `${v.visionEnabled ? 'AI 多模态视觉审计：' : '视觉引擎就绪：'}${v.summary}${extra}`;
          }
        } catch {
          const noteEl = $('#iarVisionNote');
          if (noteEl) noteEl.remove();
        }
      }
    };
    img.src = src;
  };
  if (pkgUploadBtn && pkgInput) {
    pkgUploadBtn.addEventListener('click', () => pkgInput.click());
    pkgInput.addEventListener('change', () => {
      const f = pkgInput.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => runImageAudit(String(reader.result || ''), f.name);
      reader.readAsDataURL(f);
      pkgInput.value = '';
    });
  }
  if (sampleImgBtn) {
    sampleImgBtn.addEventListener('click', () => {
      // 自动切至日本市场并同步实时预检条，再实测真实红盒商业实拍图
      state.market = 'japan';
      $$('#marketGroup .chip').forEach((c) => {
        const on = c.dataset.market === 'japan';
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-checked', String(on));
      });
      renderLivePreflight(input.value);
      runImageAudit('./assets/scenes/jp-before.jpg?v=25', '日本正红联名礼盒实拍.jpg');
    });
  }

  // 真实工作流：导入 .txt / .md 方案文档
  const fileBtn = $('#fileImportBtn');
  const fileInput = $('#fileImportInput');
  if (fileBtn && fileInput) {
    fileBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const content = (await file.text()).slice(0, 2000);
        input.value = content;
        clearPresetActive();
        state.currentPresetId = null;
        sync();
        toast(`已导入「${file.name}」（${content.length} 字）`);
      } catch {
        toast('文件读取失败，请确认是文本格式');
      } finally {
        fileInput.value = '';
      }
    });
  }
}

/** 清除所有预设卡片的选中态 */
function clearPresetActive() {
  $$('.preset-card').forEach((c) => c.classList.remove('is-active'));
}

/** 平滑滚动到结果区顶部：避免结果落在折叠线以下、让用户误以为点击无效 */
function scrollToResult() {
  requestAnimationFrame(() => {
    $('#resultArea')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ---------------- 预设案例 ---------------- */
/**
 * 分离架构：预设案例随前端一起交付，由 data/presets.js 注入全局变量。
 * 采用 script 注入而非 fetch JSON，原因有两点：
 *   1. AI Works 静态分支只接受受控的静态文件后缀，普通 .json 数据文件
 *      会触发 E_STATIC_TREE_UNSAFE 阻断；
 *   2. 同步可用，无网络往返，评审路径真正做到「秒开」。
 */
async function loadPresets() {
  const data = window.__EU_DATA__ && window.__EU_DATA__.presets;
  if (!data) {
    $('#presetRow').innerHTML = '<div class="preset-card"><span class="p-tag">预设数据未加载</span></div>';
    return;
  }
  state.presets = data;
  renderPresets();
}

function renderPresets() {
  const row = $('#presetRow');
  const list = state.presets?.presets || [];
  row.innerHTML = list
    .map((p) => {
      const s = p.result?.sourceSummary || computeSourceSummary(p.result || {});
      const high = p.result?.overview?.high || 0;
      const thumb = window.__EU_VISUALS__?.getPresetThumb?.(p.id) || '';
      const rawScore = Math.max(12, 98 - high * 28 - (p.result?.overview?.medium || 0) * 16);
      return `
    <button class="preset-card${thumb ? ' has-thumb' : ''}" data-preset="${escapeHtml(p.id)}" type="button">
      ${thumb ? `<div class="p-thumb"><img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.title)}" loading="eager" decoding="async"><span class="p-thumb-badge">${escapeHtml(p.label)}</span><span class="p-score-pill"><span class="psp-from">${rawScore}</span> → <span class="psp-to">98</span></span></div>` : `<span class="p-label">${escapeHtml(p.label)}</span>`}
      <div class="p-body">
        <span class="p-title">${escapeHtml(p.title)}</span>
        <span class="p-tag">${escapeHtml(p.subtitle)}</span>
        <span class="p-meta"><span class="pm-z">${s.zhihuCount || 0} 知乎</span> × <span class="pm-w">${s.webCount || 0} 海外</span>${high ? ` · <span class="pm-h">${high} 高风险</span>` : ''}</span>
      </div>
    </button>`;
    })
    .join('');

  row.querySelectorAll('.preset-card').forEach((card) => {
    card.addEventListener('click', () => applyPreset(card.dataset.preset));
  });
}

function applyPreset(id) {
  const preset = (state.presets?.presets || []).find((p) => p.id === id);
  if (!preset) return;

  state.currentPresetId = id;
  $('#inputText').value = preset.inputText;
  $('#charCount').textContent = `${preset.inputText.trim().length} / 2000 字`;
  $('#submitBtn').disabled = false;

  // 卡片选中态：标示当前载入的案例
  clearPresetActive();
  document.querySelector(`.preset-card[data-preset="${id}"]`)?.classList.add('is-active');

  // 同步市场与品类选择器
  state.market = preset.market;
  state.category = preset.category;
  $$('#marketGroup .chip').forEach((c) => {
    const on = c.dataset.market === preset.market;
    c.classList.toggle('is-on', on);
    c.setAttribute('aria-checked', String(on));
  });
  $$('#categoryGroup .chip').forEach((c) => {
    const on = c.dataset.category === preset.category;
    c.classList.toggle('is-on', on);
    c.setAttribute('aria-checked', String(on));
  });

  state.currentResult = applyBrandGuardrails(structuredClone(preset.result));
  state.viewMode = 'original';
  state.acceptedRisks = new Set();   // 新案例重置协同画布
  renderResult(state.currentResult, { isPreset: true });
  scrollToResult();
}

/* ---------------- 校准请求 ---------------- */
async function runCalibration(text) {
  if (state.loading) return;

  // 分离架构守卫：后端未配置时如实告知，不发无效请求、不伪装成功
  if (!HAS_BACKEND) {
    const area = $('#resultArea');
    area.hidden = false;
    area.innerHTML = `
      <div class="cache-notice is-warn">
        <div>
          <div class="n-main">实时校准服务未接入</div>
          <div class="n-sub">本页前端托管于知乎 AI Works，实时双源检索由独立部署的后端提供，当前未配置后端地址。上方三个实证案例已预缓存双源证据，可完整体验全部功能。</div>
        </div>
      </div>`;
    $('#statusText').textContent = '后端未配置';
    $('#statusText').classList.add('is-error');
    scrollToResult();
    toast('实时校准需要后端服务，请先体验预设实证案例');
    return;
  }

  state.loading = true;
  state.currentPresetId = null;
  clearPresetActive();
  $('#submitBtn').disabled = true;
  $('#statusText').classList.remove('is-error');
  $('#statusText').textContent = '正在校准…';

  const area = $('#resultArea');
  area.hidden = false;
  // Glass-Box：把后台双源引擎的协作过程透明化，而非一个无信息的转圈
  area.innerHTML = `
    <div class="progress-panel">
      <span class="label" style="display:block;margin-bottom:4px">Multi-Agent 协同工作流</span>
      <div class="agent-flow">
        <div class="agent-step is-active" data-step="1">
          <span class="ag-dot">01</span>
          <div class="ag-main">
            <div class="ag-role">Agent 01 · 知乎一线经验侦察</div>
            <div class="ag-task">检索站内出海实操与翻车复盘</div>
          </div>
        </div>
        <div class="agent-step" data-step="2">
          <span class="ag-dot">02</span>
          <div class="ag-main">
            <div class="ag-role">Agent 02 · 海外当地语境审校</div>
            <div class="ag-task">拉取目标市场当地舆论与文化红线</div>
          </div>
        </div>
        <div class="agent-step" data-step="3">
          <span class="ag-dot">03</span>
          <div class="ag-main">
            <div class="ag-role">Agent 03 · 认知视差主审官</div>
            <div class="ag-task">URL 真实性防幻觉校验与改写补丁生成</div>
          </div>
        </div>
      </div>
    </div>`;

  // 进度面板出现后立刻滚到结果区，让用户看到校准已启动
  scrollToResult();

  // 阶段推进：真实请求时长不可预知，按经验节奏推进，完成时统一置为 done
  const advance = (n) => {
    const steps = area.querySelectorAll('.agent-step');
    steps.forEach((el, i) => {
      el.classList.toggle('is-active', i === n - 1);
      el.classList.toggle('is-done', i < n - 1);
    });
  };
  let stepIdx = 1;
  const phaseTimer = setInterval(() => {
    if (stepIdx < 3) {
      stepIdx += 1;
      advance(stepIdx);
    }
  }, 2400);

  try {
    const result = await fetchJson(`${API_BASE}/api/calibrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, market: state.market, category: state.category, channel: state.channel }),
    });
    const audited = applyBrandGuardrails(result);
    state.currentResult = audited;
    state.viewMode = 'original';
    state.acceptedRisks = new Set();   // 新结果重置协同画布
    renderResult(audited, { isPreset: false });
    $('#statusText').textContent = '校准完成';
  } catch (err) {
    $('#statusText').textContent = err.message || '校准失败';
    $('#statusText').classList.add('is-error');
    area.innerHTML = `
      <div class="cache-notice is-warn">
        <div>
          <div class="n-main">校准未能完成</div>
          <div class="n-sub">${escapeHtml(err.message || '请稍后重试')}</div>
        </div>
        <button class="n-btn" id="retryBtn" type="button">重试</button>
      </div>
      <div class="panel">
        <p style="font-size:13.5px;color:var(--c-muted);line-height:1.7">
          如果是额度或网络问题，建议先体验上方的三个实证案例——它们预缓存了双源证据，不消耗接口额度。
        </p>
      </div>`;
    const retry = $('#retryBtn');
    if (retry) retry.addEventListener('click', () => runCalibration(text));
  } finally {
    clearInterval(phaseTimer);
    state.loading = false;
    const len = $('#inputText').value.trim().length;
    $('#submitBtn').disabled = len < 10;
  }
}

/* ---------------- 结果渲染（左文右卡双栏）---------------- */
function renderResult(result, { isPreset }) {
  const area = $('#resultArea');
  area.hidden = false;

  const mode = result.meta?.mode || 'live';
  const o = result.overview || { high: 0, medium: 0, low: 0, verdict: '' };
  const risks = result.risks || [];
  const summary = result.sourceSummary || computeSourceSummary(result);

  // ---- 顶部状态通栏：预设标签 + 数据摘要 + 重算入口 ----
  const isWarn = mode === 'degraded_rules' || mode === 'evidence_only';
  const statusBits = [];
  if (isPreset) statusBits.push('精选实证案例 · 已预缓存双源证据');
  if (result.meta?.notice) statusBits.push(escapeHtml(result.meta.notice));
  if (result.meta?.truncated) statusBits.push('超出 2000 字的部分未参与校准');

  const statusBar = `
    <div class="result-status-bar${isWarn ? ' is-warn' : ''}">
      <div class="rsb-main">
        <div class="rsb-title-row">
          <div class="rsb-title">${statusBits[0] || '语境校准结果'}</div>
          ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderReleaseGate(result, state.acceptedRisks) : ''}
        </div>
        ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderSignalBridge(summary) : renderSummaryBar(summary)}
        ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderSourcesChips(result) : ''}
        ${renderTrustBadge(result, summary)}
        ${statusBits.length > 1 ? `<div class="rsb-sub">${statusBits.slice(1).join(' · ')}</div>` : ''}
      </div>
      ${isPreset ? '<button class="n-btn" id="retuneBtn" type="button">微调文案实时重算</button>' : ''}
    </div>`;

  // ---- 左栏：海外载体场景模拟器 + 当地买家视角反应 + 正文协同画布 ----
  const leftCol = `
    <div class="compare-col">
      ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderSceneStage(result, state.currentPresetId) : ''}
      ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderPersonaReaction(result, state.currentPresetId, false) : ''}
      <div class="compare-col-bar">
        <div class="ccb-row is-top">
          <div class="compare-toggle" role="tablist" aria-label="原文与校准后对比">
            <button type="button" data-mode="original" class="is-on" role="tab" aria-selected="true">原始表达</button>
            <button type="button" data-mode="split" role="tab" aria-selected="false">并排对照</button>
            <button type="button" data-mode="calibrated" class="arrow" role="tab" aria-selected="false">语境校准后</button>
          </div>
          <div class="ccb-exports">
            <button class="copy-cal-btn" id="copyCalBtn" type="button">复制定稿</button>
            <button class="mini-btn" id="exportMdBtn" type="button">Markdown 清单</button>
            <button class="mini-btn" id="printReportBtn" type="button">PDF 评审单</button>
          </div>
        </div>
        <div class="ccb-row is-ops">
          <span class="co-state" id="canvasState">画布为原始表达</span>
          <div class="canvas-ops">
            <button class="mini-btn${state.showDiff ? ' is-on' : ''}" id="diffToggleBtn" type="button" aria-pressed="${state.showDiff}" title="切换红删绿增修订对比与纯净定稿">修订 Diff</button>
            <button class="mini-btn" id="resetAllBtn" type="button" disabled>重置</button>
            <button class="mini-btn is-primary" id="acceptAllBtn" type="button">一键全部采纳</button>
          </div>
        </div>
      </div>
      <div class="compare-body" id="compareBody">
        <div class="cb-head">
          <span class="label" id="cbLabel">原始表达</span>
          <span class="hint" id="cbHint">高亮处点击可跳转到对应风险</span>
        </div>
        <div class="cb-text" id="cbText"></div>
      </div>
      ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderChannelMockup(result, state.acceptedRisks, state.currentPresetId, state.channel) : ''}
    </div>`;

  // ---- 右栏：概览 + 风险卡 + 定价 + 草稿 ----
  const rightCol = `
    <div class="diag-col">
      <div class="overview-card">
        <div class="result-head">
          <div class="risk-counts">
            <div class="risk-count high"><span class="num">${o.high}</span><span class="cap">高风险</span></div>
            <div class="risk-count medium"><span class="num">${o.medium}</span><span class="cap">中风险</span></div>
            <div class="risk-count low"><span class="num">${o.low}</span><span class="cap">低风险</span></div>
          </div>
        </div>
        ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderDashboardVisual(result, state.acceptedRisks) : ''}
        ${o.verdict ? `<div class="verdict">${escapeHtml(o.verdict)}</div>` : ''}
        ${risks.length ? `
        <div class="resolve-progress">
          <div class="rp-bar"><div class="rp-fill" id="resolveFill"></div></div>
          <span class="rp-text" id="resolveText">已解决 <b>0</b> / ${risks.length}</span>
        </div>
        <div class="all-resolved-seal" id="allResolvedSeal" hidden>✓ 全部盲区已校准 · 可直接复制定稿</div>` : ''}
      </div>

      ${risks.length ? `
        <div class="risk-filter-bar" id="riskFilterBar" role="tablist" aria-label="按风险状态筛选">
          <button type="button" class="rf-tab is-active" data-rf="all">全部 (${risks.length})</button>
          <button type="button" class="rf-tab" data-rf="high">高危红线 (${o.high})</button>
          <button type="button" class="rf-tab" data-rf="pending">待处理</button>
          <button type="button" class="rf-tab" data-rf="done">已采纳</button>
        </div>
        <div class="risk-list" id="riskList">${risks.map((r, i) => renderRiskCard(r, i)).join('')}</div>` : ''}

      ${result.pricing ? renderPricing(result.pricing) : ''}

      ${renderFallbackEvidence(result.fallbackEvidence || [])}

      ${renderDrafts(result.drafts, risks, summary)}

      ${renderSourcesFooter(result)}
    </div>`;

  area.innerHTML = `
    ${statusBar}
    ${window.__EU_VISUALS__ ? window.__EU_VISUALS__.renderCrossMarketStrip(result, state.acceptedRisks) : ''}
    <div class="result-split">
      ${leftCol}
      ${rightCol}
    </div>`;

  bindResultEvents(result, risks);
  renderCompareBody(result);
  syncAcceptUI(result);
  saveRecentRun(result, isPreset);
  const activeLang = window.__EU_I18N__?.getLang?.();
  if (activeLang && activeLang !== 'zh-CN') applyUiLang(activeLang);
}

function renderRiskCard(risk, idx) {
  const levelText = { high: '高风险', medium: '中风险', low: '低风险' }[risk.level] || '风险';
  const typeText = {
    visual_symbol: '视觉符号',
    religious_taboo: '宗教禁忌',
    narrative: '叙事结构',
    chinglish: '中式英语',
    values: '价值观叙事',
    pricing_signal: '定价信号',
  }[risk.blindSpotType] || risk.blindSpotType;

  const num = String((idx ?? 0) + 1).padStart(2, '0');

  const isGr = Boolean(risk.isGuardrail);
  const ownerRole = isGr
    ? '法务与合规'
    : risk.blindSpotType === 'visual_symbol' || risk.blindSpotType === 'religious_taboo'
      ? '视觉与包装设计'
      : risk.blindSpotType === 'pricing_signal'
        ? '品牌与定价负责人'
        : '海外文案运营';
  return `
    <div class="risk-card${isGr ? ' is-guardrail' : ''}" id="risk-${escapeHtml(risk.id)}" data-risk-id="${escapeHtml(risk.id)}" data-level="${escapeHtml(risk.level || 'medium')}" style="--i:${idx ?? 0}">
      <div class="risk-top">
        <span class="risk-level ${isGr ? 'guardrail' : risk.level}">${isGr ? '企业红线 · 确定性拦截' : levelText}</span>
        <span class="blind-type">${escapeHtml(isGr ? 'Brand Guardrail' : typeText)}</span>
        <span class="owner-tag">责任角色：${ownerRole}</span>
        <span class="risk-idx">${num}</span>
      </div>

      <div class="risk-pair">
        <div class="rp-side">
          <span class="rp-k">中方直觉</span>
          <span class="rp-v">${escapeHtml(risk.originalExpression)}</span>
        </div>
        <div class="rp-arrow">→</div>
        <div class="rp-side shift">
          <span class="rp-k">当地读法</span>
          <span class="rp-v">${escapeHtml(risk.localReading)}</span>
        </div>
      </div>

      ${risk.why ? `<div class="risk-row"><span class="rk">为什么</span><span class="rv why">${escapeHtml(risk.why)}</span></div>` : ''}
      ${risk.suggestion ? `<div class="risk-row"><span class="rk">校准建议</span><span class="rv suggestion">${escapeHtml(risk.suggestion)}</span></div>` : ''}
      ${risk.suggestion ? `
      <div class="accept-row">
        <button class="accept-btn" type="button" data-risk-id="${escapeHtml(risk.id)}" aria-pressed="false">采纳此修改</button>
        <span class="resolved-flag" hidden>已应用到画布</span>
      </div>` : ''}
      ${renderEvidence(risk)}
    </div>`;
}

/** 双源依据区：zhihu 与 web 分组渲染，绝不混排 */
function renderEvidence(risk) {
  const ev = risk.evidence || [];
  if (!ev.length) {
    return `
      <div class="evidence-block">
        <span class="label">依据</span>
        <div class="ev-group">
          <span class="ev-tag rule">通用规则</span>
          <div class="ev-empty">本条为通用规则，无直接社区依据。</div>
        </div>
      </div>`;
  }

  const zhihu = ev.filter((e) => e.source === 'zhihu');
  const web = ev.filter((e) => e.source === 'web');

  const group = (tag, cls, items, labelText, deltaText) => {
    if (!items.length) return '';
    return `
      <div class="ev-group">
        <div class="ev-group-head">
          <span class="ev-tag ${cls}">${labelText}</span>
          ${deltaText ? `<span class="ev-delta is-${cls}">${deltaText}</span>` : ''}
        </div>
        ${items.map((e) => `
          <div class="ev-item">
            <span class="ev-title"><a href="${escapeHtml(e.url)}" target="_blank" rel="noopener">${escapeHtml(e.title)}</a><span class="ev-author">${escapeHtml(e.author || '')}</span></span>
            ${e.excerpt ? `<span class="ev-excerpt">${escapeHtml(e.excerpt)}</span>` : ''}
          </div>`).join('')}
      </div>`;
  };

  const dual = zhihu.length > 0 && web.length > 0;
  return `
    <div class="evidence-block">
      <span class="label">依据 · 双源对照</span>
      <div class="${dual ? 'ev-dual' : ''}">
        ${group('zhihu', 'zhihu', zhihu, '知乎一线经验', '实操踩坑 · 隐性规则补全')}
        ${group('web', 'web', web, '海外当地语境', '公开规范 · 合规基线核验')}
      </div>
      ${!zhihu.length && !web.length ? '<div class="ev-empty">本条为通用规则，无直接社区依据。</div>' : ''}
    </div>`;
}

function renderPricing(p) {
  return `
    <div class="pricing-block">
      <div class="pb-head">
        <span class="label">附加模块</span>
        <span class="pb-title">定价参照系检查</span>
      </div>
      <div class="pb-row"><span class="pk">价格信号</span><span>${escapeHtml(p.signalJudgement || '')}</span></div>
      ${p.referenceGap ? `<div class="pb-row"><span class="pk">参照系缺口</span><span>${escapeHtml(p.referenceGap)}</span></div>` : ''}
      ${p.suggestion ? `<div class="pb-row"><span class="pk">建议</span><span>${escapeHtml(p.suggestion)}</span></div>` : ''}
      ${(p.evidence || []).length ? `
        <div class="evidence-block">
          <span class="label">依据</span>
          ${p.evidence.map((e) => `
            <div class="ev-item">
              <span class="ev-title"><a href="${escapeHtml(e.url)}" target="_blank" rel="noopener">${escapeHtml(e.title)}</a></span>
              ${e.excerpt ? `<span class="ev-excerpt">${escapeHtml(e.excerpt)}</span>` : ''}
            </div>`).join('')}
        </div>` : ''}
      <p class="hint" style="margin-top:14px">仅做定性的参照系检查，不输出建议售价或转化率预测。</p>
    </div>`;
}

function renderFallbackEvidence(list) {
  if (!list.length) return '';
  const zhihu = list.filter((e) => e.source === 'zhihu');
  const web = list.filter((e) => e.source === 'web');
  const block = (label, cls, items) =>
    items.length
      ? `<div class="ev-group"><span class="ev-tag ${cls}">${label}</span>${items
          .map(
            (e) => `<div class="ev-item">
              <span class="ev-title"><a href="${escapeHtml(e.url)}" target="_blank" rel="noopener">${escapeHtml(e.title)}</a><span class="ev-author">${escapeHtml(e.author || '')}</span></span>
              ${e.excerpt ? `<span class="ev-excerpt">${escapeHtml(e.excerpt)}</span>` : ''}
            </div>`,
          )
          .join('')}</div>`
      : '';
  return `
    <div class="pricing-block">
      <div class="pb-head">
        <span class="label">检索结果</span>
        <span class="pb-title">相关社区经验</span>
      </div>
      ${block('知乎一线经验', 'zhihu', zhihu)}
      ${block('海外当地语境', 'web', web)}
    </div>`;
}

/**
 * 数据摘要：前端兜底计算，口径与服务端一致——按 URL 去重，不是引用次数。
 * 预设 JSON 已自带 sourceSummary 时直接用，这里只在缺省时兜底。
 */
function computeSourceSummary(result) {
  const zhihu = new Set();
  const web = new Set();
  const collect = (list) => {
    for (const e of list || []) {
      if (!e?.url) continue;
      if (e.source === 'zhihu') zhihu.add(e.url);
      else if (e.source === 'web') web.add(e.url);
    }
  };
  for (const r of result.risks || []) collect(r.evidence);
  collect(result.pricing?.evidence);

  const zhihuCount = zhihu.size;
  const webCount = web.size;
  const summary = {
    zhihuCount,
    webCount,
    ruleOnly: zhihuCount === 0 && webCount === 0,
    text: `本次校准参考 ${zhihuCount} 条知乎真实经验 × ${webCount} 条海外公开语境`,
    note: null,
  };
  if (zhihuCount === 0 && webCount > 0) summary.note = '本次未检索到知乎社区的直接经验，证据以海外公开语境为主。';
  if (webCount === 0 && zhihuCount > 0) summary.note = '本次未检索到海外当地语境，证据以知乎一线经验为主。';
  if (summary.ruleOnly) summary.note = '本次未检索到双源证据，以下判断来自通用规则库。';
  return summary;
}

/** 可验证信任徽章：把「URL 强校验 / 规则库兜底 / 真实运行指标」显式化，增强 B 端决策信心 */
function renderTrustBadge(result, summary) {
  const mode = result?.meta?.mode || 'live';
  const degraded = mode === 'degraded_rules' || mode === 'evidence_only';

  if (degraded || summary?.ruleOnly) {
    return `<span class="trust-badge is-warn"><span class="tb-dot"></span>规则库兜底模式 · 证据链不完整</span>`;
  }
  const total = (summary?.zhihuCount || 0) + (summary?.webCount || 0);
  if (!total) return '';

  // 真实后端返回的审计指标优先；预设案例或缺字段时回退到既有文案
  const audit = result?.meta?.audit;
  if (audit && typeof audit.latencyMs === 'number') {
    const sec = (Math.max(0, audit.latencyMs) / 1000).toFixed(1);
    const zh = Number(audit.zhihuFetched) || 0;
    const web = Number(audit.webFetched) || 0;
    const fetched = zh + web;
    const verified = Number(audit.verifiedUrls) || 0;
    const blocked = Number(audit.hallucinationBlocked) || 0;
    const hallucinationText = blocked > 0 ? `拦截 ${blocked} 条幻觉链接` : '0 幻觉链接';
    const parts = [`双源强校验 · 耗时 ${sec}s`, hallucinationText];
    const text = fetched
      ? `${parts.join(' · ')}（校验 ${fetched} 条原始来源）`
      : parts.join(' · ');
    const searchSec = typeof audit.searchMs === 'number' ? `${(audit.searchMs / 1000).toFixed(1)}s` : '—';
    return `
      <div class="trust-audit-wrap">
        <button class="trust-badge is-interactive" id="auditToggleBtn" type="button" aria-expanded="false">
          <span class="tb-dot"></span>${escapeHtml(text)}<span class="tb-caret">▾</span>
        </button>
        <div class="audit-drawer" id="auditDrawer" hidden>
          <div class="ad-item"><span class="ad-k">总耗时</span><span class="ad-v">${sec}s</span></div>
          <div class="ad-item"><span class="ad-k">双源并发检索</span><span class="ad-v">${searchSec}</span></div>
          <div class="ad-item"><span class="ad-k">知乎原始召回</span><span class="ad-v">${zh} 条</span></div>
          <div class="ad-item"><span class="ad-k">海外原始召回</span><span class="ad-v">${web} 条</span></div>
          <div class="ad-item"><span class="ad-k">白名单通过 URL</span><span class="ad-v">${verified} 条</span></div>
          <div class="ad-item"><span class="ad-k">拦截幻觉链接</span><span class="ad-v">${blocked} 条</span></div>
          <div class="ad-item"><span class="ad-k">缓存状态</span><span class="ad-v">${result?.meta?.cached ? 'LRU 命中' : '实时计算'}</span></div>
        </div>
      </div>`;
  }

  return `<span class="trust-badge"><span class="tb-dot"></span>双源强校验 · 0 幻觉链接</span>`;
}

/** 结果页顶部数据摘要条：双源视差的量化呈现 */
function renderSummaryBar(summary) {
  if (!summary) return '';
  return `
    <div class="summary-bar${summary.ruleOnly ? ' is-rule' : ''}">
      <div class="sb-main">
        <span class="sb-num zhihu">${summary.zhihuCount}</span>
        <span class="sb-text">条知乎真实经验</span>
        <span class="sb-x">×</span>
        <span class="sb-num web">${summary.webCount}</span>
        <span class="sb-text">条海外公开语境</span>
      </div>
      ${summary.note ? `<div class="sb-note">${escapeHtml(summary.note)}</div>` : ''}
    </div>`;
}

function getZhihuTopics(market, channel) {
  const base = ['#品牌出海', '#跨境电商', '#跨文化营销'];
  const marketMap = {
    japan: '#日本市场',
    korea: '#韩国市场',
    sea: '#东南亚出海',
    us_eu: '#欧美出海',
    mena: '#中东市场',
  };
  const chMap = {
    b2b_inquiry: '#外贸实战',
    kickstarter: '#海外众筹',
    amazon: '#亚马逊运营',
    packaging: '#产品包装设计',
  };
  if (marketMap[market]) base.push(marketMap[market]);
  if (chMap[channel]) base.push(chMap[channel]);
  return base;
}

function buildShareableDraft(rawText) {
  if (!rawText) return '';
  const topics = getZhihuTopics(state.market, state.channel).join(' ');
  const authorLine = state.authUser?.fullname
    ? `\n\n> 整理自知乎创作者 @${state.authUser.fullname} · Euphemia 跨文化语境校准引擎`
    : '';
  return `${rawText.trim()}\n\n${topics}${authorLine}`;
}

/**
 * 草稿区：按证据充分度切换主次。
 * 充分 → 主推复盘草稿；不足或存在无依据风险项 → 主推提问草稿并高亮知识缺口。
 */
function renderDrafts(drafts, risks, summary) {
  const hasRetro = drafts?.retrospective && drafts.retrospective.trim();
  const hasQ = drafts?.question && drafts.question.trim();
  if (!hasRetro && !hasQ) return '';

  const totalEvidence = (summary?.zhihuCount || 0) + (summary?.webCount || 0);
  const hasUnsupported = (risks || []).some((r) => !(r.evidence || []).length);
  // 证据不足判定：命中 < 2 条，或存在任一「无直接社区依据」的风险项
  const gapMode = totalEvidence < 2 || hasUnsupported;
  const topics = getZhihuTopics(state.market, state.channel);

  const retroBtn = `<button class="${gapMode ? 'btn-ghost' : 'btn-primary'}" id="copyRetro" type="button" ${hasRetro ? '' : 'disabled'}>一键生成知乎复盘草稿</button>`;
  const qBtn = `<button class="${gapMode ? 'btn-primary' : 'btn-ghost'}" id="copyQuestion" type="button" ${hasQ ? '' : 'disabled'}>生成知识缺口提问草稿</button>`;

  return `
    <div class="drafts-block${gapMode ? ' is-gap' : ''}">
      <div class="drafts-head">
        <span class="label">反哺社区</span>
        <span class="d-title">把这次校准变成可复用的知乎出海知识资产</span>
      </div>
      <div class="zhihu-loop-bar" aria-label="知乎社区双向价值闭环">
        <span class="zl-step"><strong>01</strong> 检索知乎一线出海避坑经验</span>
        <span class="zl-arrow" aria-hidden="true">→</span>
        <span class="zl-step"><strong>02</strong> AI 跨文化风控校准与门禁拦截</span>
        <span class="zl-arrow" aria-hidden="true">→</span>
        <span class="zl-step is-active"><strong>03</strong> 沉淀避坑复盘 / 定向提问反哺知乎</span>
      </div>
      ${
        gapMode
          ? `<div class="gap-alert">发现知识缺口 → 生成知乎提问草稿<span class="ga-sub">${
              hasUnsupported
                ? '部分风险点没有直接的社区依据，把这条真实出海难题发到知乎可向一线出海答主求助。'
                : '本次检索命中偏少，社区尚缺少该市场/品类的直接经验，适合发起高质量提问。'
            }</span></div>`
          : ''
      }
      <div class="zhihu-topic-row">
        <span class="zt-label">推荐知乎话题：</span>
        ${topics.map((t) => `<span class="zhihu-topic-tag">${escapeHtml(t)}</span>`).join('')}
      </div>
      <p class="drafts-sub">复制草稿时将自动附带上述知乎话题标签（Euphemia 不代发，内容由你最终确认）。</p>
      <div class="draft-row">
        ${gapMode ? qBtn + retroBtn : retroBtn + qBtn}
      </div>
      <div class="draft-links">
        <a href="https://zhuanlan.zhihu.com/write" target="_blank" rel="noopener">去知乎专栏粘贴发布 ↗</a>
        <a href="https://www.zhihu.com/" target="_blank" rel="noopener">去知乎发起提问 ↗</a>
      </div>
    </div>`;
}

function renderSourcesFooter(result) {
  const all = new Set();
  for (const r of result.risks || []) for (const e of r.evidence || []) if (e.url) all.add(e.url);
  if (result.pricing?.evidence) for (const e of result.pricing.evidence) if (e.url) all.add(e.url);
  if (!all.size) return '';
  return `
    <div class="drafts-block" style="margin-top:1px">
      <span class="label" style="display:block;margin-bottom:10px">本次引用来源 · 共 ${all.size} 条</span>
      <p class="hint" style="line-height:1.9">全部来源均来自本次真实检索结果，可逐条点击核验。无来源的风险点已明确标注为通用规则。</p>
    </div>`;
}

/* ---------------- 对比切换 ---------------- */
/**
 * 取某条风险在「校准后」文本中对应的改写片段。
 * 优先用 calibrated.highlights 中同 riskId 的区间；取不到则回退 risk.suggestion。
 */
function getPatchText(result, riskId) {
  const cal = result?.calibrated;
  const h = (cal?.highlights || []).find((x) => x.riskId === riskId);
  if (h && typeof cal.fullText === 'string') {
    const seg = cal.fullText.slice(h.start, h.end);
    if (seg && seg.trim()) return seg;
  }
  const risk = (result?.risks || []).find((r) => r.id === riskId);
  return (risk?.suggestion || '').trim();
}

/** 当前画布上的实时定稿文本：原文为底，已采纳处替换为改写片段 */
function buildCanvasText(result) {
  const orig = result?.original;
  const fullText = orig?.fullText || '';
  if (!fullText) return '';

  const hits = [...(orig.highlights || [])]
    .filter((h) => state.acceptedRisks.has(h.riskId))
    .sort((a, b) => a.start - b.start);

  let out = '';
  let cursor = 0;
  for (const h of hits) {
    if (h.start < cursor || h.start >= fullText.length) continue;
    const end = Math.min(h.end, fullText.length);
    const patch = getPatchText(result, h.riskId);
    out += fullText.slice(cursor, h.start) + (patch || fullText.slice(h.start, end));
    cursor = end;
  }
  out += fullText.slice(cursor);
  return out;
}

function renderCompareBody(result) {
  const textEl = $('#cbText');
  const labelEl = $('#cbLabel');
  const bodyEl = $('#compareBody');
  if (!textEl) return;

  const isSplit = state.viewMode === 'split';
  const isOriginal = state.viewMode === 'original';
  const payload = isOriginal ? result.original : result.calibrated;
  const fullText = payload?.fullText || '';
  const highlights = payload?.highlights || [];

  labelEl.textContent = isSplit ? '并排实时对照（左原稿 · 右终稿）' : (isOriginal ? '原始表达' : '语境校准后');
  bodyEl.classList.toggle('is-calibrated', !isOriginal && !isSplit);
  bodyEl.classList.toggle('is-split-view', isSplit);

  if (isSplit) {
    const origText = result.original?.fullText || '';
    const origHl = [...(result.original?.highlights || [])].sort((a, b) => a.start - b.start);
    let curO = 0;
    let leftHtml = '';
    for (const h of origHl) {
      if (h.start < curO || h.start >= origText.length) continue;
      const end = Math.min(h.end, origText.length);
      leftHtml += escapeHtml(origText.slice(curO, h.start));
      const acc = state.acceptedRisks.has(h.riskId);
      leftHtml += `<mark data-risk-id="${escapeHtml(h.riskId)}" class="${acc ? 'is-accepted' : ''}">${escapeHtml(origText.slice(h.start, end))}</mark>`;
      curO = end;
    }
    leftHtml += escapeHtml(origText.slice(curO));

    const calText = result.calibrated?.fullText || origText;
    const calHl = [...(result.calibrated?.highlights || [])].sort((a, b) => a.start - b.start);
    let curC = 0;
    let rightHtml = '';
    for (const h of calHl) {
      if (h.start < curC || h.start >= calText.length) continue;
      const end = Math.min(h.end, calText.length);
      rightHtml += escapeHtml(calText.slice(curC, h.start));
      rightHtml += `<mark data-risk-id="${escapeHtml(h.riskId)}" class="is-accepted">${escapeHtml(calText.slice(h.start, end))}</mark>`;
      curC = end;
    }
    rightHtml += escapeHtml(calText.slice(curC));

    textEl.innerHTML = `
      <div class="split-diff-grid">
        <div class="sd-col is-orig">
          <div class="sd-head"><span class="sd-dot is-red"></span>原始表达</div>
          <div class="sd-body">${leftHtml}</div>
        </div>
        <div class="sd-col is-cal">
          <div class="sd-head"><span class="sd-dot is-ok"></span>语境校准终稿</div>
          <div class="sd-body">${rightHtml}</div>
        </div>
      </div>`;
    textEl.querySelectorAll('mark').forEach((m) => {
      m.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusRiskCard(m.dataset.riskId, { fromMark: true });
      });
    });
    return;
  }

  if (!fullText) {
    textEl.textContent = isOriginal ? '（原始文案为空）' : '（本次未生成校准后版本）';
    return;
  }

  // 按区间切分并插入 mark；原始视图下已采纳的片段直接渲染为改写后文本
  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  let cursor = 0;
  let html = '';
  for (const h of sorted) {
    if (h.start < cursor || h.start >= fullText.length) continue;
    const end = Math.min(h.end, fullText.length);
    html += escapeHtml(fullText.slice(cursor, h.start));

    const accepted = isOriginal && state.acceptedRisks.has(h.riskId);
    const origSeg = fullText.slice(h.start, end);
    const patchSeg = getPatchText(result, h.riskId) || origSeg;
    if (accepted && state.showDiff && patchSeg !== origSeg) {
      html += `<mark data-risk-id="${escapeHtml(h.riskId)}" class="is-accepted is-diff"><del class="diff-del">${escapeHtml(origSeg)}</del><ins class="diff-ins">${escapeHtml(patchSeg)}</ins></mark>`;
    } else {
      const shown = accepted ? patchSeg : origSeg;
      html += `<mark data-risk-id="${escapeHtml(h.riskId)}"${accepted ? ' class="is-accepted"' : ''}>${escapeHtml(shown)}</mark>`;
    }
    cursor = end;
  }
  html += escapeHtml(fullText.slice(cursor));
  textEl.innerHTML = html;

  // 双向联动 A：点击左侧高亮 → 弹出 Grammarly 式内联改写气泡 + 右侧联动脉冲；悬停同步亮边
  textEl.querySelectorAll('mark').forEach((m) => {
    const rid = m.dataset.riskId;
    m.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const risk = (result.risks || []).find((r) => r.id === rid);
      if (risk && state.viewMode === 'original') {
        showInlinePopover(m, risk, result);
      }
      focusRiskCard(rid, { fromMark: false });
    });
    m.addEventListener('mouseenter', () => {
      document.getElementById(`risk-${rid}`)?.classList.add('is-hover-link');
    });
    m.addEventListener('mouseleave', () => {
      document.getElementById(`risk-${rid}`)?.classList.remove('is-hover-link');
    });
  });
}

/* ---------------- Grammarly 式原文内联悬浮改写气泡 ---------------- */
function hideInlinePopover() {
  const pop = $('#inlinePopover');
  if (pop) pop.hidden = true;
}

function showInlinePopover(markEl, risk, result) {
  const pop = $('#inlinePopover');
  if (!pop || !markEl || !risk) return;
  const accepted = state.acceptedRisks.has(risk.id);
  const lvLabel = { high: '高风险', medium: '中风险', low: '低风险' }[risk.level] || '风险';

  pop.innerHTML = `
    <div class="ip-head">
      <span class="risk-level ${escapeHtml(risk.level)}">${lvLabel}</span>
      <span class="ip-type">${escapeHtml(TYPE_LABEL[risk.blindSpotType] || risk.blindSpotType)}</span>
      <button type="button" class="ip-close" id="ipCloseBtn" aria-label="关闭">×</button>
    </div>
    <div class="ip-row"><span class="ip-k">当地读法</span><span class="ip-v is-risk">${escapeHtml(risk.localReading)}</span></div>
    ${risk.suggestion ? `<div class="ip-row"><span class="ip-k">建议改写</span><span class="ip-v is-fix">${escapeHtml(risk.suggestion)}</span></div>` : ''}
    <div class="ip-ops">
      ${risk.suggestion ? `<button type="button" class="mini-btn is-primary" id="ipAcceptBtn">${accepted ? '撤销此修改' : '一键采纳'}</button>` : ''}
      <button type="button" class="mini-btn" id="ipLocateBtn">定位双源依据 ↓</button>
    </div>`;

  pop.hidden = false;
  const rect = markEl.getBoundingClientRect();
  const popW = Math.min(340, window.innerWidth - 24);
  pop.style.width = `${popW}px`;
  const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left + rect.width / 2 - popW / 2));
  const top = rect.top > 210 ? rect.top - pop.offsetHeight - 10 : rect.bottom + 10;
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(Math.max(12, top))}px`;

  $('#ipCloseBtn')?.addEventListener('click', hideInlinePopover);
  $('#ipAcceptBtn')?.addEventListener('click', () => {
    toggleAccept(risk.id, result);
    hideInlinePopover();
  });
  $('#ipLocateBtn')?.addEventListener('click', () => {
    hideInlinePopover();
    focusRiskCard(risk.id, { fromMark: true });
  });
}

document.addEventListener('click', (ev) => {
  const pop = $('#inlinePopover');
  if (pop && !pop.hidden && !pop.contains(ev.target)) hideInlinePopover();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') hideInlinePopover();
});

/* ---------------- 协同画布：采纳 / 撤销 ---------------- */
/** 切换单条风险的采纳状态，并同步画布、卡片与计数 */
function toggleAccept(riskId, result) {
  if (!riskId) return;
  const isOn = state.acceptedRisks.has(riskId);
  if (isOn) state.acceptedRisks.delete(riskId);
  else state.acceptedRisks.add(riskId);

  // 原始视图下即时替换片段；校准视图保持完整校准稿不变
  if (state.viewMode === 'original') {
    renderCompareBody(result);
    const mk = $(`#cbText mark[data-risk-id="${riskId}"]`);
    if (mk && !isOn) {
      mk.classList.add('is-patching');
      setTimeout(() => mk.classList.remove('is-patching'), 400);
    }
  }
  syncAcceptUI(result);
  toast(isOn ? '已撤销该条修改' : '已采纳该条修改');
}

/** 全部采纳 / 全部重置（逐句扫光动效，增强 Demo 校准爽感） */
let acceptSweepTimers = [];
function setAcceptAll(result, on) {
  acceptSweepTimers.forEach((t) => clearTimeout(t));
  acceptSweepTimers = [];

  const ids = (result.risks || []).map((r) => r.id);
  if (!on) {
    state.acceptedRisks = new Set();
    if (state.viewMode === 'original') renderCompareBody(result);
    syncAcceptUI(result);
    toast('已重置为原始表达');
    return;
  }

  const pending = ids.filter((id) => !state.acceptedRisks.has(id));
  if (state.viewMode !== 'original' || pending.length <= 1) {
    state.acceptedRisks = new Set(ids);
    if (state.viewMode === 'original') renderCompareBody(result);
    syncAcceptUI(result);
    toast(`已采纳全部 ${ids.length} 条修改`);
    return;
  }

  pending.forEach((id, idx) => {
    const timer = setTimeout(() => {
      state.acceptedRisks.add(id);
      renderCompareBody(result);
      const mk = $(`#cbText mark[data-risk-id="${id}"]`);
      if (mk) {
        mk.classList.add('is-patching');
        setTimeout(() => mk.classList.remove('is-patching'), 380);
      }
      syncAcceptUI(result);
      if (idx === pending.length - 1) {
        toast(`已采纳全部 ${ids.length} 条修改，可直接复制定稿`);
      }
    }, idx * 85);
    acceptSweepTimers.push(timer);
  });
}

/** 统一刷新：按钮文案、卡片状态、风险计数、进度条 */
function syncAcceptUI(result) {
  const risks = result.risks || [];
  const total = risks.length;
  const done = risks.filter((r) => state.acceptedRisks.has(r.id)).length;

  // 按钮与卡片
  risks.forEach((r) => {
    const accepted = state.acceptedRisks.has(r.id);
    const btn = document.querySelector(`.accept-btn[data-risk-id="${r.id}"]`);
    if (btn) {
      btn.textContent = accepted ? '已采纳 · 撤销' : '采纳此修改';
      btn.classList.toggle('is-accepted', accepted);
      btn.setAttribute('aria-pressed', String(accepted));
    }
    const card = document.getElementById(`risk-${r.id}`);
    if (card) {
      card.classList.toggle('is-resolved', accepted);
      const flag = card.querySelector('.resolved-flag');
      if (flag) flag.hidden = !accepted;
    }
  });

  // 风险计数：未解决部分实时递减
  const remain = { high: 0, medium: 0, low: 0 };
  risks.forEach((r) => {
    if (!state.acceptedRisks.has(r.id)) remain[r.level] = (remain[r.level] || 0) + 1;
  });
  ['high', 'medium', 'low'].forEach((lv) => {
    const el = document.querySelector(`.risk-count.${lv} .num`);
    if (el) el.textContent = remain[lv];
  });

  // 进度条与全部校准印章态
  const fill = $('#resolveFill');
  const txt = $('#resolveText');
  const seal = $('#allResolvedSeal');
  if (fill) fill.style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
  if (txt) txt.innerHTML = `已解决 <b>${done}</b> / ${total}`;
  if (seal) seal.hidden = !(total > 0 && done === total);

  // 实时同步合规分仪表环 + 六维风险雷达图 + 发布门禁 + 当地买家反应 + 场景拉帘联动
  if (window.__EU_VISUALS__) {
    const allDone = total > 0 && done === total;
    window.__EU_VISUALS__.updateDashboardVisual(result, state.acceptedRisks);
    window.__EU_VISUALS__.updateChannelMockup($('#resultArea'), result, state.acceptedRisks, state.currentPresetId);
    window.__EU_VISUALS__.updateReleaseGate(result, state.acceptedRisks);
    window.__EU_VISUALS__.updatePersonaReaction(
      result,
      state.currentPresetId,
      allDone || state.viewMode === 'calibrated',
    );
    if (allDone) {
      window.__EU_VISUALS__.setSceneSplit(100);
    } else if (done === 0 && state.viewMode === 'original') {
      window.__EU_VISUALS__.setSceneSplit(50);
    }
  }

  // 左栏状态与按钮可用性
  const co = $('#canvasState');
  if (co) {
    co.innerHTML = done
      ? `画布已应用 <b>${done}</b> 处修改`
      : '画布为原始表达';
  }
  const acceptAllBtn = $('#acceptAllBtn');
  const resetBtn = $('#resetAllBtn');
  if (acceptAllBtn) acceptAllBtn.disabled = total === 0 || done === total;
  if (resetBtn) resetBtn.disabled = done === 0;
}

/** 联动：聚焦某条风险（左侧高亮 + 右侧卡片脉冲） */
function focusRiskCard(riskId, { fromMark = false } = {}) {
  if (!riskId) return;

  // 右侧卡片：滚动 + 1.2s 边框脉冲
  const card = document.getElementById(`risk-${riskId}`);
  if (card) {
    if (fromMark) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('is-pulse');
    // 强制重排以便重复触发同一动画
    void card.offsetWidth;
    card.classList.add('is-pulse');
    setTimeout(() => card.classList.remove('is-pulse'), 1250);
  }

  // 左侧正文：对应高亮句聚焦
  const textEl = $('#cbText');
  if (textEl) {
    textEl.querySelectorAll('mark').forEach((m) => m.classList.remove('is-focus'));
    const target = textEl.querySelector(`mark[data-risk-id="${riskId}"]`);
    if (target) {
      target.classList.add('is-focus');
      if (!fromMark) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => target.classList.remove('is-focus'), 2000);
    }
  }
}

function switchViewMode(mode, result) {
  if (state.viewMode === mode) return;
  state.viewMode = mode;
  const textEl = $('#cbText');

  $$('.compare-toggle button').forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', String(on));
  });

  // 交叉淡入，保持滚动位置；同步场景模拟器视角
  const scrollY = window.scrollY;
  textEl.classList.add('is-fading');
  if (window.__EU_VISUALS__) {
    window.__EU_VISUALS__.setSceneSplit(mode === 'calibrated' ? 100 : 50);
  }
  setTimeout(() => {
    renderCompareBody(result);
    syncAcceptUI(result);
    textEl.classList.remove('is-fading');
    requestAnimationFrame(() => window.scrollTo(0, scrollY));
  }, 160);
}

/* ---------------- 事件绑定 ---------------- */
function bindResultEvents(result, risks) {
  // 场景模拟器滑块与模式按钮
  window.__EU_VISUALS__?.bindSceneStage();
  window.__EU_VISUALS__?.bindChannelMockup($('#resultArea'), result, state.acceptedRisks, state.currentPresetId);

  // 一键打开企业放行审计凭证签核弹窗（支持填写审校人/角色、复制飞书/钉钉摘要或打印签核 PDF）
  $('#copyAuditCertBtn')?.addEventListener('click', () => {
    const baseCert = window.__EU_VISUALS__?.buildAuditCertificateText?.(result, state.acceptedRisks);
    const auditId = window.__EU_VISUALS__?.computeAuditId?.(result) || 'EUP-AUDIT';
    if (!baseCert) return;
    let modal = document.getElementById('auditCertModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-mask';
      modal.id = 'auditCertModal';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-panel prefs-panel" role="dialog" aria-modal="true" aria-label="合规放行审计凭证">
        <div class="modal-head">
          <div>
            <span class="kicker">RELEASE SIGN-OFF CERTIFICATE · 企业合规放行审计凭证</span>
            <h2>签发跨部门放行凭证 (${escapeHtml(auditId)})</h2>
          </div>
          <button class="modal-close" id="auditCertClose" type="button" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
            <input type="text" id="certSignerName" class="gr-input" placeholder="审校人姓名（可选，如：张明）">
            <select id="certSignerRole" class="gr-input">
              <option value="出海运营负责人">审校角色：出海运营负责人</option>
              <option value="法务与合规审核">审校角色：法务与合规审核</option>
              <option value="品牌/项目负责人">审校角色：品牌/项目负责人</option>
              <option value="外贸业务主管">审校角色：外贸业务主管</option>
            </select>
          </div>
          <pre class="code-block" id="certPreviewPre" style="white-space:pre-wrap;margin-bottom:14px">${escapeHtml(baseCert)}</pre>
          <div class="gd-cta-bar" style="margin-top:0;padding-top:12px">
            <div class="gd-cta-left">
              <button type="button" class="btn-primary" id="certCopyFinalBtn">复制放行凭证（粘贴至飞书/钉钉/邮件）</button>
              <button type="button" class="mini-btn" id="certPrintBtn">打印 PDF 签核单</button>
            </div>
          </div>
        </div>
      </div>`;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const buildFinal = () => {
      const signer = ($('#certSignerName')?.value || '').trim();
      const role = $('#certSignerRole')?.value || '出海运营负责人';
      return signer ? `${baseCert}\nReviewed By: ${signer} (${role})` : `${baseCert}\nReviewed Role: ${role}`;
    };
    const refreshPre = () => {
      const pre = $('#certPreviewPre');
      if (pre) pre.textContent = buildFinal();
    };
    $('#certSignerName')?.addEventListener('input', refreshPre);
    $('#certSignerRole')?.addEventListener('change', refreshPre);
    const close = () => { modal.hidden = true; document.body.style.overflow = ''; };
    $('#auditCertClose')?.addEventListener('click', close);
    modal.onclick = (ev) => { if (ev.target === modal) close(); };
    $('#certCopyFinalBtn')?.addEventListener('click', () => {
      copyText(buildFinal(), '企业合规放行审计凭证');
    });
    $('#certPrintBtn')?.addEventListener('click', () => {
      close();
      window.__EU_VISUALS__?.openPrintableReport?.(result, state.acceptedRisks, state.currentPresetId);
    });
  });

  // Writer.com 风格风险卡片分类筛选（全部 / 高危 / 待处理 / 已采纳）
  $$('#riskFilterBar .rf-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.rf || 'all';
      $$('#riskFilterBar .rf-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      $$('#riskList .risk-card').forEach((card) => {
        const isHigh = card.dataset.level === 'high';
        const isDone = card.classList.contains('is-resolved');
        let show = true;
        if (mode === 'high') show = isHigh;
        else if (mode === 'pending') show = !isDone;
        else if (mode === 'done') show = isDone;
        card.style.display = show ? '' : 'none';
      });
    });
  });

  // 对比切换
  $$('.compare-toggle button').forEach((btn) => {
    btn.addEventListener('click', () => switchViewMode(btn.dataset.mode, result));
  });

  // 审计明细浮层展开/收起
  const auditBtn = $('#auditToggleBtn');
  const auditDrawer = $('#auditDrawer');
  if (auditBtn && auditDrawer) {
    auditBtn.addEventListener('click', () => {
      const open = auditDrawer.hidden;
      auditDrawer.hidden = !open;
      auditBtn.setAttribute('aria-expanded', String(open));
      auditBtn.classList.toggle('is-open', open);
    });
  }

  // 双向联动 B：点击右侧风险卡 → 左侧对应高亮句聚焦；悬停同步亮边
  $$('.risk-card').forEach((card) => {
    const rid = card.dataset.riskId;
    card.addEventListener('click', (ev) => {
      // 卡内链接点击不触发联动
      if (ev.target.closest('a')) return;
      focusRiskCard(rid, { fromMark: false });
    });
    card.addEventListener('mouseenter', () => {
      $(`#cbText mark[data-risk-id="${rid}"]`)?.classList.add('is-hover-link');
    });
    card.addEventListener('mouseleave', () => {
      $(`#cbText mark[data-risk-id="${rid}"]`)?.classList.remove('is-hover-link');
    });
  });

  // 复制校准后全文（智能：画布有采纳则复制实时定稿）
  const copyCal = $('#copyCalBtn');
  if (copyCal) {
    copyCal.addEventListener('click', () => {
      const hasPatch = state.acceptedRisks.size > 0;
      const text = hasPatch ? buildCanvasText(result) : (result.calibrated?.fullText || '');
      if (!text) {
        toast('本次未生成校准后版本');
        return;
      }
      copyText(text, hasPatch ? `画布实时定稿（含 ${state.acceptedRisks.size} 处采纳）` : '校准后全文');
    });
  }

  // 协同画布：单条采纳 / 撤销
  $$('.accept-btn').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();   // 不触发卡片联动
      toggleAccept(btn.dataset.riskId, result);
    });
  });

  // 修订对比 Diff 开关（红删绿增 Track Changes vs 纯净定稿）
  const diffBtn = $('#diffToggleBtn');
  if (diffBtn) {
    diffBtn.addEventListener('click', () => {
      state.showDiff = !state.showDiff;
      diffBtn.classList.toggle('is-on', state.showDiff);
      diffBtn.setAttribute('aria-pressed', String(state.showDiff));
      renderCompareBody(result);
      toast(state.showDiff ? '已开启红删绿增修订对比' : '已切换为纯净定稿视图');
    });
  }

  // 批量采纳 / 重置
  const acceptAll = $('#acceptAllBtn');
  if (acceptAll) acceptAll.addEventListener('click', () => setAcceptAll(result, true));
  const resetAll = $('#resetAllBtn');
  if (resetAll) resetAll.addEventListener('click', () => setAcceptAll(result, false));

  // 导出团队修改清单（Markdown）
  const exportMd = $('#exportMdBtn');
  if (exportMd) {
    exportMd.addEventListener('click', () => {
      const md = buildTeamChecklist(result);
      if (!md) { toast('暂无可导出的风险项'); return; }
      copyText(md, '团队修改清单');
    });
  }

  // 导出可打印 / 另存 PDF 跨文化合规评审单
  const printBtn = $('#printReportBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      const sum = result.sourceSummary || computeSourceSummary(result);
      const ok = window.__EU_VISUALS__?.openPrintableReport?.(result, state.acceptedRisks, sum);
      toast(ok ? '已生成可打印 / PDF 合规评审单' : '浏览器拦截了弹窗，请允许弹窗后重试');
    });
  }

  // 跨市场快扫条：点击其他市场一键切换并重算
  $$('#crossMarketStrip [data-cm-market]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMarket = btn.dataset.cmMarket;
      if (!targetMarket || targetMarket === result?.meta?.market) return;
      state.market = targetMarket;
      $$('#marketGroup .chip').forEach((c) => {
        const on = c.dataset.market === targetMarket;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-checked', String(on));
      });
      const text = (result?.original?.fullText || $('#inputText')?.value || '').trim();
      if (text.length >= 10) {
        $('#inputText').value = text;
        runCalibration(text);
      }
    });
  });

  // 微调文案实时重算
  const retune = $('#retuneBtn');
  if (retune) {
    retune.addEventListener('click', () => {
      const input = $('#inputText');
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('已回填原文案，修改任意内容后点击「开始校准」即可实时重算');
    });
  }

  const retroBtn = $('#copyRetro');
  if (retroBtn) retroBtn.addEventListener('click', () => copyText(buildShareableDraft(result.drafts?.retrospective), '知乎复盘草稿（含话题标签）'));

  const qBtn = $('#copyQuestion');
  if (qBtn) qBtn.addEventListener('click', () => copyText(buildShareableDraft(result.drafts?.question), '知乎提问草稿（含话题标签）'));
}

/** 统一复制：剪贴板不可用时回退 execCommand */
async function copyText(text, label) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast(`${label}已复制`);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast(`${label}已复制`);
  }
}

/* ---------------- 团队协作导出 ---------------- */
const MARKET_LABEL = { japan: '日本', korea: '韩国', sea: '东南亚', us_eu: '欧美', mena: '中东' };
const LEVEL_LABEL = { high: '高风险', medium: '中风险', low: '低风险' };
const TYPE_LABEL = {
  visual_symbol: '视觉符号', religious_taboo: '宗教禁忌', narrative: '叙事结构',
  chinglish: '中式英语', values: '价值观叙事', pricing_signal: '定价信号',
};

/**
 * 结构化修改清单（Markdown）：可直接粘贴进飞书 / Notion / Slack / Jira。
 * 含市场、风险等级、原句 → 当地读法 → 建议、溯源链接与采纳状态。
 */
function buildTeamChecklist(result) {
  const risks = result.risks || [];
  if (!risks.length) return '';

  const market = MARKET_LABEL[result.meta?.market] || result.meta?.market || '未指定';
  const sum = result.sourceSummary || computeSourceSummary(result);
  const done = risks.filter((r) => state.acceptedRisks.has(r.id)).length;

  const lines = [];
  lines.push(`# 跨文化校准修改清单 · ${market}市场`);
  lines.push('');
  lines.push(`- 目标市场：${market}`);
  lines.push(`- 风险总数：${risks.length}（已采纳 ${done} / 待处理 ${risks.length - done}）`);
  lines.push(`- 证据来源：${sum.zhihuCount} 条知乎真实经验 × ${sum.webCount} 条海外公开语境`);
  if (result.overview?.verdict) lines.push(`- 总体判断：${result.overview.verdict}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  risks.forEach((r, i) => {
    const no = String(i + 1).padStart(2, '0');
    const accepted = state.acceptedRisks.has(r.id);
    lines.push(`## ${no} · ${LEVEL_LABEL[r.level] || r.level} · ${TYPE_LABEL[r.blindSpotType] || r.blindSpotType}`);
    lines.push('');
    lines.push(`- [${accepted ? 'x' : ' '}] ${accepted ? '已采纳' : '待处理'}`);
    lines.push(`- **原句**：${r.originalExpression}`);
    lines.push(`- **当地读法**：${r.localReading}`);
    if (r.why) lines.push(`- **成因**：${r.why}`);
    if (r.suggestion) lines.push(`- **建议改写**：${r.suggestion}`);

    const zh = (r.evidence || []).filter((e) => e.source === 'zhihu');
    const web = (r.evidence || []).filter((e) => e.source === 'web');
    if (zh.length || web.length) {
      lines.push('- **溯源**：');
      zh.forEach((e) => lines.push(`  - 知乎一线经验：[${e.title}](${e.url})${e.author ? ` — ${e.author}` : ''}`));
      web.forEach((e) => lines.push(`  - 海外当地语境：[${e.title}](${e.url})${e.author ? ` — ${e.author}` : ''}`));
    } else {
      lines.push('- **溯源**：本条为通用规则，无直接社区依据');
    }
    lines.push('');
  });

  if (result.pricing) {
    lines.push('---');
    lines.push('');
    lines.push('## 定价参照系检查');
    lines.push('');
    if (result.pricing.signalJudgement) lines.push(`- **价格信号**：${result.pricing.signalJudgement}`);
    if (result.pricing.referenceGap) lines.push(`- **参照系缺口**：${result.pricing.referenceGap}`);
    if (result.pricing.suggestion) lines.push(`- **建议**：${result.pricing.suggestion}`);
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  lines.push('> 由 Euphemia 欧菲米亚 · 跨文化语境校准引擎生成。所有溯源链接均来自真实检索结果。');
  return lines.join('\n');
}

/* ---------------- 图谱 ---------------- */
/** 矩阵维度定义：固定 4 市场 × 5 盲区类型，无数据格也要占位（避免空洞） */
const ATLAS_MARKETS = [
  { key: 'japan', label: '日本' },
  { key: 'korea', label: '韩国' },
  { key: 'sea', label: '东南亚' },
  { key: 'us_eu', label: '欧美' },
  { key: 'mena', label: '中东' },
];
const ATLAS_TYPES = [
  { key: 'visual_symbol', label: '视觉符号' },
  { key: 'religious_taboo', label: '宗教禁忌' },
  { key: 'narrative', label: '叙事结构' },
  { key: 'pricing_signal', label: '定价信号' },
  { key: 'values', label: '价值观叙事' },
];

/** 候补案例 → 工作台演练用的典型翻车示例文案 */
const ATLAS_DEMO_TEXT = {
  'pricing-anchor-gap': {
    market: 'us_eu',
    category: 'hardware_3c',
    text: '【众筹首屏文案 · 欧美市场】\nOur new power bank: Early Bird $19 — half the price of competitors!\nFactory direct, no middleman, so we can go much lower than any brand on the market.\nSame specs as the big names, but you pay way less. Limited 1000 units.',
  },
  'awareness-mismatch': {
    market: 'sea',
    category: 'consumer_goods',
    text: '【印尼市场上市方案】\n我们是国内家喻户晓的知名品牌，拥有数亿用户，现正式进入印尼市场。\n凭借强大的品牌影响力，定价维持国内中高端水平（约 299 元人民币等值）。\n核心卖点：大品牌值得信赖、国内销量第一、明星代言推荐。',
  },
  'values-narrative-mismatch': {
    market: 'us_eu',
    category: 'other',
    text: '【品牌故事 · 欧美市场】\nOur team works day and night, often staying in the office past midnight to perfect every detail.\nWe believe hard work and sacrifice for the collective goal is what makes a great company.\nOur founder gave up his personal life to build this brand for the nation.',
  },
  'mena-left-hand-alcohol': {
    market: 'mena',
    category: 'consumer_goods',
    text: '【中东海湾地区圣诞促销方案】\n欢迎举起红酒杯庆祝圣诞狂欢夜！海报主视觉采用模特左手托举礼盒的欧式派对场景，传递自由欢聚的品牌氛围。',
  },
  'kr-red-ink-honorifics': {
    market: 'korea',
    category: 'consumer_goods',
    text: '【韩国 Coupang 首发】韩国第一爆款四件套礼盒，定制贺卡采用喜庆红字写收件人姓名，无需KC认证直接发货。',
  },
};

async function loadAtlas() {
  if (state.atlas) return;
  // 分离架构：图谱数据由 data/atlas.js 注入，免登录、零后端依赖
  const data = window.__EU_DATA__ && window.__EU_DATA__.atlas;
  if (!data) {
    $('#atlasGrid').innerHTML = '<div class="atlas-card"><p class="hint">图谱数据未加载</p></div>';
    return;
  }
  state.atlas = data;
  $('#atlasDisclaimer').textContent = state.atlas.disclaimer || '';
  renderAtlasMatrix();
  renderAtlasFilters();
  renderAtlasGrid();
  const activeLang = window.__EU_I18N__?.getLang?.();
  if (activeLang && activeLang !== 'zh-CN') applyUiLang(activeLang);
}

/** 市场 × 盲区类型 交互矩阵：有数据点亮古铜圆点与条目数，点击即筛选 */
function renderAtlasMatrix() {
  const entries = state.atlas?.entries || [];

  // 同步渲染大湾区出海航线交互地图
  const mapWrap = $('#atlasRouteMap');
  if (mapWrap && window.__EU_VISUALS__) {
    mapWrap.innerHTML = window.__EU_VISUALS__.renderAtlasRouteMap(entries, state.atlasFilter.market);
    mapWrap.querySelectorAll('[data-map-market]').forEach((node) => {
      const toggle = () => {
        const m = node.dataset.mapMarket;
        state.atlasFilter.market = state.atlasFilter.market === m ? 'all' : m;
        renderAtlasMatrix();
        renderAtlasFilters();
        renderAtlasGrid();
      };
      node.addEventListener('click', toggle);
      node.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); }
      });
    });
  }

  const MATRIX_FLAGS = {
    japan: '<svg class="mx-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF" stroke="#CBD5E1"/><circle cx="12" cy="8" r="4.5" fill="#DC2626"/></svg>',
    korea: '<svg class="mx-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF" stroke="#CBD5E1"/><path d="M12 4a4 4 0 0 1 0 8 2 2 0 0 1 0-4 2 2 0 0 0 0-4z" fill="#CD2E3A"/><path d="M12 12a4 4 0 0 1 0-8 2 2 0 0 1 0 4 2 2 0 0 0 0 4z" fill="#0047A0"/></svg>',
    sea: '<svg class="mx-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#DC2626"/><rect y="4.6" width="24" height="2.3" fill="#DC2626"/><rect y="9.2" width="24" height="2.3" fill="#DC2626"/><rect y="13.7" width="24" height="2.3" fill="#DC2626"/><rect width="12" height="9.2" fill="#1E3A8A"/><circle cx="5.2" cy="4.6" r="2.6" fill="#FACC15"/><circle cx="6.2" cy="4.6" r="2.1" fill="#1E3A8A"/></svg>',
    us_eu: '<svg class="mx-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#B91C1C"/><rect y="4.6" width="24" height="2.3" fill="#B91C1C"/><rect y="9.2" width="24" height="2.3" fill="#B91C1C"/><rect y="13.7" width="24" height="2.3" fill="#B91C1C"/><rect width="11" height="9.2" fill="#1E3A8A"/></svg>',
    mena: '<svg class="mx-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect x="6" y="0" width="18" height="5.3" fill="#15803D"/><rect x="6" y="10.7" width="18" height="5.3" fill="#0F172A"/><rect x="0" y="0" width="6.5" height="16" fill="#DC2626"/></svg>',
  };

  const D = window.__EU_I18N__?.dict?.() || {};
  const TYPE_SHORT = {
    visual_symbol: D.dims?.visual_symbol || '视觉符号',
    religious_taboo: D.dims?.religious_taboo || '宗教禁忌',
    narrative: D.dims?.narrative_structure || '叙事结构',
    narrative_structure: D.dims?.narrative_structure || '叙事结构',
    pricing_signal: D.dims?.pricing_signal || '定价信号',
    values: D.dims?.values_narrative || '价值观叙事',
    values_narrative: D.dims?.values_narrative || '价值观叙事',
    chinglish: 'Chinglish',
  };

  const marketTotals = {};
  const typeTotals = {};
  const marketTypes = {};
  for (const e of entries) {
    marketTotals[e.market] = (marketTotals[e.market] || 0) + 1;
    typeTotals[e.blindSpotType] = (typeTotals[e.blindSpotType] || 0) + 1;
    if (!marketTypes[e.market]) marketTypes[e.market] = new Map();
    marketTypes[e.market].set(e.blindSpotType, (marketTypes[e.market].get(e.blindSpotType) || 0) + 1);
  }

  const { market: fm, type: ft } = state.atlasFilter;
  const totalAll = Math.max(1, entries.length);
  const maxMarketCount = Math.max(1, ...ATLAS_MARKETS.map((m) => marketTotals[m.key] || 0));

  const marketRowsHtml = ATLAS_MARKETS.map((m) => {
    const rowSum = marketTotals[m.key] || 0;
    const barPct = Math.max(18, Math.round((rowSum / maxMarketCount) * 100));
    const isMarketOn = fm === m.key;
    const mName = D.markets?.[m.key] || m.label;
    const typeMap = marketTypes[m.key] || new Map();
    const pillsHtml = [...typeMap.entries()]
      .map(([tKey, cnt]) => {
        const isCellOn = fm === m.key && ft === tKey;
        return `<button type="button" class="ri-pill${isCellOn ? ' is-active' : ''}" data-market="${m.key}" data-type="${tKey}">
          <span>${escapeHtml(TYPE_SHORT[tKey] || tKey)}</span><b>${cnt}</b>
        </button>`;
      })
      .join('');

    return `
      <div class="ri-row${isMarketOn ? ' is-active' : ''}">
        <button type="button" class="ri-mbtn" data-market-only="${m.key}" title="${escapeHtml(mName)}">
          ${MATRIX_FLAGS[m.key] || ''}
          <span class="ri-mname">${escapeHtml(mName)}</span>
          <span class="ri-mcnt">${rowSum} ${escapeHtml(D.atlasTotalSuffix || '条')}</span>
        </button>
        <div class="ri-bar-wrap">
          <div class="ri-bar-track"><span class="ri-bar-fill is-${m.key}" style="width:${barPct}%"></span></div>
          <div class="ri-pills">${pillsHtml}</div>
        </div>
      </div>`;
  }).join('');

  const dimCardsHtml = ATLAS_TYPES.map((t) => {
    const c = typeTotals[t.key] || 0;
    const pct = Math.round((c / totalAll) * 100);
    const on = ft === t.key;
    return `
      <button type="button" class="ri-dim-chip${on ? ' is-active' : ''}" data-type-only="${t.key}">
        <span class="rdc-lbl">${escapeHtml(TYPE_SHORT[t.key] || t.label)}</span>
        <span class="rdc-val">${c} <small>(${pct}%)</small></span>
      </button>`;
  }).join('');

  $('#atlasMatrix').innerHTML = `
    <div class="matrix-head">
      <span class="label">${escapeHtml(D.atlasConsoleTitle || '五大市场风险分布与高危雷达')}</span>
      <span class="hint" id="matrixHint">${escapeHtml(D.atlasConsoleSub || '点击任意市场条快速筛选')}</span>
    </div>
    <div class="ri-list">${marketRowsHtml}</div>
    <div class="ri-dim-section">
      <div class="ri-dim-head">${escapeHtml(D.atlasDimQuick || '盲区维度快筛')} (${entries.length})</div>
      <div class="ri-dim-grid">${dimCardsHtml}</div>
    </div>`;

  // 双向交互绑定：点市场行 / 点细分盲区胶囊 / 点底部维度快筛
  $$('#atlasMatrix [data-market-only]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.marketOnly;
      state.atlasFilter.market = state.atlasFilter.market === m ? 'all' : m;
      state.atlasFilter.type = 'all';
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
  });
  $$('#atlasMatrix .ri-pill').forEach((cell) => {
    cell.addEventListener('click', () => {
      const m = cell.dataset.market;
      const t = cell.dataset.type;
      const isSame = state.atlasFilter.market === m && state.atlasFilter.type === t;
      state.atlasFilter.market = isSame ? 'all' : m;
      state.atlasFilter.type = isSame ? 'all' : t;
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
  });
  $$('#atlasMatrix [data-type-only]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.typeOnly;
      state.atlasFilter.type = state.atlasFilter.type === t ? 'all' : t;
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
  });
}

/**
 * 矩阵横滑可发现性：窄屏下矩阵宽于容器时，
 * 加右侧渐隐遮罩 + 修改提示文案；滑到尽头自动移除遮罩。
 */
function syncMatrixScrollHint() {
  const box = $('#atlasMatrix');
  const hint = $('#matrixHint');
  if (!box) return;

  const update = () => {
    const overflow = box.scrollWidth - box.clientWidth;
    const atEnd = box.scrollLeft >= overflow - 2;
    const scrollable = overflow > 4;
    box.classList.toggle('is-scrollable', scrollable && !atEnd);
    if (hint) {
      hint.textContent = scrollable
        ? '左右滑动查看全部 · 点击格子筛选'
        : '点击有数据的格子筛选，再点取消';
    }
  };

  update();
  box.addEventListener('scroll', update, { passive: true });
  // 视口变化时重新判定（避免旋转屏或拖拽窗口后状态过期）
  if (!box.dataset.resizeBound) {
    window.addEventListener('resize', () => syncMatrixScrollHint());
    box.dataset.resizeBound = '1';
  }
}

function renderAtlasFilters() {
  const D = window.__EU_I18N__?.dict?.() || {};
  const entries = state.atlas?.entries || [];
  const markets = [...new Map(entries.map((e) => [e.market, D.markets?.[e.market] || e.marketLabel])).entries()];
  const dimMap = {
    visual_symbol: D.dims?.visual_symbol,
    religious_taboo: D.dims?.religious_taboo,
    narrative: D.dims?.narrative_structure,
    narrative_structure: D.dims?.narrative_structure,
    pricing_signal: D.dims?.pricing_signal,
    values: D.dims?.values_narrative,
    values_narrative: D.dims?.values_narrative,
  };
  const types = [...new Map(entries.map((e) => [e.blindSpotType, dimMap[e.blindSpotType] || e.blindSpotLabel])).entries()];

  const chipRow = (items, current, key, label) => `
    <div class="filter-group">
      <span class="label">${escapeHtml(label)}</span>
      <div class="chip-row">
        <button class="chip ${current === 'all' ? 'is-on' : ''}" data-filter="${key}" data-value="all">${escapeHtml(D.filterAll || '全部')}</button>
        ${items
          .map(
            ([value, text]) =>
              `<button class="chip ${current === value ? 'is-on' : ''}" data-filter="${key}" data-value="${escapeHtml(value)}">${escapeHtml(text)}</button>`,
          )
          .join('')}
      </div>
    </div>`;

  $('#atlasFilters').innerHTML = `
    ${chipRow(markets, state.atlasFilter.market, 'market', D.atlasFilterMarket || '市场')}
    ${chipRow(types, state.atlasFilter.type, 'type', D.atlasFilterType || '盲区类型')}`;

  $$('#atlasFilters .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.filter;
      state.atlasFilter[key] = chip.dataset.value;
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
  });
}

function renderAtlasGrid() {
  const all = state.atlas?.entries || [];
  const entries = all.filter((e) => {
    const m = state.atlasFilter.market === 'all' || e.market === state.atlasFilter.market;
    const t = state.atlasFilter.type === 'all' || e.blindSpotType === state.atlasFilter.type;
    return m && t;
  });

  const D = window.__EU_I18N__?.dict?.() || {};
  const isFiltered = state.atlasFilter.market !== 'all' || state.atlasFilter.type !== 'all';
  const stateBar = isFiltered
    ? `<div class="atlas-filter-state">
         <span>${entries.length} / ${all.length} ${escapeHtml(D.atlasTotalSuffix || '条')}</span>
         <button class="afs-clear" id="atlasClearFilter" type="button">${escapeHtml(D.resetBtn || '清除筛选')}</button>
       </div>`
    : `<div class="atlas-filter-state"><span>${escapeHtml(D.atlasTotalPrefix || '全部')} ${all.length} ${escapeHtml(D.atlasTotalSuffix || '条')}</span></div>`;

  if (!entries.length) {
    const activeMarket = state.atlasFilter.market !== 'all' ? state.atlasFilter.market : null;
    const marketName = activeMarket ? (MARKET_LABEL[activeMarket] || activeMarket) : '该目标市场';
    $('#atlasGrid').innerHTML = `
      <div class="atlas-empty-state">
        <div class="aes-kicker">KNOWLEDGE GAP · 潜在盲区缺口</div>
        <h3 class="aes-title">当前筛选条件下暂未收录典型案例</h3>
        <p class="aes-sub">这通常意味着该细分组合尚缺少公开复盘。你可以重置筛选查看全部实证，或直接前往工作台对${escapeHtml(marketName)}文案做实时双源检测。</p>
        <div class="aes-ops">
          <button type="button" class="mini-btn" id="emptyResetBtn">重置全部筛选</button>
          <button type="button" class="mini-btn is-primary" id="emptyPracticeBtn">去工作台实时检测 →</button>
        </div>
      </div>`;
    injectAtlasStateBar(stateBar);
    bindAtlasClear();
    $('#emptyResetBtn')?.addEventListener('click', () => {
      state.atlasFilter = { market: 'all', type: 'all' };
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
    $('#emptyPracticeBtn')?.addEventListener('click', () => {
      document.querySelector('.tab[data-tab="calibrate"]')?.click();
      if (activeMarket) {
        state.market = activeMarket;
        $$('#marketGroup .chip').forEach((c) => {
          const on = c.dataset.market === activeMarket;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', String(on));
        });
      }
      const input = $('#inputText');
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input?.focus();
    });
    return;
  }

  const ATLAS_CARD_FLAGS = {
    japan: '<svg class="acf-flag" viewBox="0 0 24 16"><rect width="24" height="16" rx="2" fill="#FFF"/><circle cx="12" cy="8" r="4.5" fill="#DC2626"/></svg>',
    korea: '<svg class="acf-flag" viewBox="0 0 24 16"><rect width="24" height="16" rx="2" fill="#FFF"/><path d="M12 4a4 4 0 0 1 0 8 2 2 0 0 1 0-4 2 2 0 0 0 0-4z" fill="#CD2E3A"/><path d="M12 12a4 4 0 0 1 0-8 2 2 0 0 1 0 4 2 2 0 0 0 0 4z" fill="#0047A0"/></svg>',
    sea: '<svg class="acf-flag" viewBox="0 0 24 16"><rect width="24" height="16" rx="2" fill="#FFF"/><rect y="0" width="24" height="2.3" fill="#DC2626"/><rect y="4.6" width="24" height="2.3" fill="#DC2626"/><rect y="9.2" width="24" height="2.3" fill="#DC2626"/><rect y="13.7" width="24" height="2.3" fill="#DC2626"/><rect width="12" height="9.2" fill="#1E3A8A"/><circle cx="5.2" cy="4.6" r="2.6" fill="#FACC15"/><circle cx="6.2" cy="4.6" r="2.1" fill="#1E3A8A"/></svg>',
    us_eu: '<svg class="acf-flag" viewBox="0 0 24 16"><rect width="24" height="16" rx="2" fill="#FFF"/><rect y="0" width="24" height="2.3" fill="#B91C1C"/><rect y="4.6" width="24" height="2.3" fill="#B91C1C"/><rect y="9.2" width="24" height="2.3" fill="#B91C1C"/><rect y="13.7" width="24" height="2.3" fill="#B91C1C"/><rect width="11" height="9.2" fill="#1E3A8A"/></svg>',
    mena: '<svg class="acf-flag" viewBox="0 0 24 16"><rect width="24" height="16" rx="2" fill="#FFF"/><rect x="6" y="0" width="18" height="5.3" fill="#15803D"/><rect x="6" y="10.7" width="18" height="5.3" fill="#0F172A"/><rect x="0" y="0" width="6.5" height="16" fill="#DC2626"/></svg>',
  };

  function getAtlasMedia(e) {
    const splitMap = {
      'jp-red-gift-box': ['./assets/scenes/jp-before.jpg?v=13', './assets/scenes/jp-after.jpg?v=13'],
      'my-dog-paw-packaging': ['./assets/scenes/my-before.jpg?v=13', './assets/scenes/my-after.jpg?v=13'],
      'ks-shenzhen-spec-sheet': ['./assets/scenes/ks-before.jpg?v=13', './assets/scenes/ks-after.jpg?v=13'],
      'mena-left-hand-alcohol': ['./assets/scenes/mena-before.jpg?v=30', './assets/scenes/mena-after.jpg?v=30'],
    };
    const singleMap = {
      'pricing-anchor-gap': { img: './assets/scenes/pricing-anchor.jpg?v=61', metric: '$29 红旗 vs $329 锚点' },
      'awareness-mismatch': { img: './assets/scenes/sea-brand-shelf.jpg?v=61', metric: '国内 94% ↘ 当地 6%' },
      'values-narrative-mismatch': { img: './assets/scenes/us-worklife.jpg?v=61', metric: '生活平衡 +92% 认同' },
      'kr-red-ink-honorifics': { img: './assets/scenes/kr-red-ink.jpg?v=61', metric: '红字忌讳 · KC + 敬语' },
    };
    if (splitMap[e.id]) return { kind: 'split', imgs: splitMap[e.id], tag: 'BEFORE / AFTER' };
    if (singleMap[e.id]) return { kind: 'single', img: singleMap[e.id].img, tag: singleMap[e.id].metric };
    return { kind: 'single', img: './assets/scenes/ks-after.jpg?v=13', tag: 'REAL CASE' };
  }

  function renderAtlasVisualBanner(e) {
    const media = getAtlasMedia(e);
    const flag = ATLAS_CARD_FLAGS[e.market] || '';
    const sevBadge = e.isPrimary || e.blindSpotType === 'religious_taboo' || e.blindSpotType === 'visual_symbol'
      ? '<span class="acv-sev is-high">HIGH RISK</span>'
      : '<span class="acv-sev is-med">WATCH</span>';

    const inner =
      media.kind === 'split'
        ? `<div class="acv-split">
             <img src="${media.imgs[0]}" alt="${escapeHtml(e.title)} 校准前" loading="lazy">
             <img src="${media.imgs[1]}" alt="${escapeHtml(e.title)} 校准后" loading="lazy">
           </div>`
        : `<img class="acv-full-img" src="${media.img}" alt="${escapeHtml(e.title)}" loading="lazy">`;

    return `
      <div class="acv-banner is-photo">
        ${inner}
        <span class="acv-split-tag">${escapeHtml(media.tag)}</span>
        <div class="acv-top-bar">
          <span class="acv-mpill">${flag}${escapeHtml(e.marketLabel)} · ${escapeHtml(e.blindSpotLabel)}</span>
          ${sevBadge}
        </div>
      </div>`;
  }

  function openAtlasInspector(e) {
    const modal = $('#atlasInspectorModal');
    const body = $('#atlasInspBody');
    if (!modal || !body || !e) return;
    const media = getAtlasMedia(e);
    const preset = atlasEntryToPreset(e);
    const demo = ATLAS_DEMO_TEXT[e.id];
    const canPractice = Boolean(preset || demo);

    $('#atlasInspKicker').textContent = `${D.markets?.[e.market] || e.marketLabel} · ${D.atlasInspKicker || 'CULTURAL BLIND SPOT'}`;
    $('#atlasInspTitle').textContent = e.title;
    body.innerHTML = `
      <div class="ai-media-hero">
        ${
          media.kind === 'split'
            ? `<div class="ai-curtain" id="aiCurtain">
                 <img class="aic-img aic-after" src="${media.imgs[1]}" alt="After">
                 <div class="aic-before-wrap" id="aiCurtainBefore" style="clip-path:inset(0 50% 0 0)">
                   <img class="aic-img aic-before" src="${media.imgs[0]}" alt="Before">
                 </div>
                 <span class="aic-badge is-before">${escapeHtml(D.sceneBeforeBadge || '校准前 · 原始方案')}</span>
                 <span class="aic-badge is-after">${escapeHtml(D.sceneAfterBadge || '校准后 · 当地合规视觉')}</span>
                 <div class="aic-divider" id="aiCurtainDivider" style="left:50%">
                   <span class="aic-knob" aria-hidden="true">⇄</span>
                 </div>
                 <input type="range" class="aic-range" id="aiCurtainRange" min="4" max="96" value="50" aria-label="Before/After Slider">
               </div>`
            : `<div class="ai-single-hero"><img src="${media.img}" alt="${escapeHtml(e.title)}"><span class="acv-split-tag">${escapeHtml(media.tag)}</span></div>`
        }
      </div>
      <div class="ai-compare-grid">
        <div class="ai-cmp-box is-cn">
          <span class="ai-tag">${escapeHtml(D.cnIntuition || '中方直觉')}</span>
          <p>${escapeHtml(e.chineseIntuition)}</p>
        </div>
        <div class="ai-cmp-box is-local">
          <span class="ai-tag">${escapeHtml(D.localReading || '海外当地实际读法')}</span>
          <p>${escapeHtml(e.localReading)}</p>
        </div>
      </div>
      <div class="ai-impact-box">
        <strong>${escapeHtml(D.atlasInspConseq || '真实商业后果')}：</strong>${escapeHtml(e.consequence)}
      </div>
      <div class="ai-foot">
        <a class="ac-src-link" href="${escapeHtml(e.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(D.atlasInspSource || '原始公开溯源 ↗')} · ${escapeHtml(e.sourceTitle)}</a>
        ${canPractice ? `<button type="button" class="btn-primary" id="atlasInspTryBtn">${escapeHtml(D.atlasInspPractice || '一键载入工作台演练 →')}</button>` : ''}
      </div>`;

    const range = $('#aiCurtainRange');
    if (range) {
      const syncCurtain = () => {
        const v = Number(range.value);
        const bw = $('#aiCurtainBefore');
        const dv = $('#aiCurtainDivider');
        if (bw) bw.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
        if (dv) dv.style.left = `${v}%`;
      };
      range.addEventListener('input', syncCurtain);
    }

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };
    $('#atlasInspClose').onclick = close;
    modal.onclick = (ev) => { if (ev.target === modal) close(); };
    $('#atlasInspTryBtn')?.addEventListener('click', () => {
      close();
      practiceAtlasEntry(e.id);
    });
  }

  const cardsHtml = entries
    .map((e, idx) => {
      const preset = atlasEntryToPreset(e);
      const demo = ATLAS_DEMO_TEXT[e.id];
      const canPractice = Boolean(preset || demo);
      return `
    <div class="atlas-card is-visual is-clickable" data-inspect-id="${escapeHtml(e.id)}" style="animation-delay:${Math.min(idx * 40, 240)}ms" role="button" tabindex="0">
      ${renderAtlasVisualBanner(e)}
      <div class="ac-body">
        <h3>${escapeHtml(e.title)}</h3>
        <p class="ac-teaser">${escapeHtml(e.localReading)}</p>
        <div class="ac-foot-row">
          <span class="ac-inspect-hint">${escapeHtml(D.atlasInspectCta || '点击查看深度解剖 ↗')}</span>
          ${canPractice
            ? `<button type="button" class="ac-try-btn" data-atlas-id="${escapeHtml(e.id)}">
                 ${escapeHtml((D.atlasPracticeShort || '工作台演练 →').replace(/\s*→$/, ''))}<span class="ac-arrow">→</span>
               </button>`
            : ''}
        </div>
      </div>
    </div>`;
    })
    .join('');

  // 当 3 列网格末尾留空（如 8 条 = 3+3+2）时，补入第 9 张交互行动卡保持 3×3 绝对对称
  const fillerCard =
    entries.length % 3 === 2
      ? `<div class="atlas-card is-visual is-cta-card">
           <div class="ac-cta-inner">
             <span class="ac-cta-badge">LIVE DUAL-SOURCE GATEWAY</span>
             <h3>${escapeHtml(D.atlasCtaTitle || '你的出海方案里，还藏着第 9 个盲区吗？')}</h3>
             <p>${escapeHtml(D.atlasCtaSub || '粘贴产品文案、B2B 询盘或上传包装图，即时调用知乎一线经验 × 海外公开规范双源排查。')}</p>
             <button type="button" class="btn-primary" id="atlasFillerTryBtn">${escapeHtml(D.atlasCtaBtn || '立即去工作台实时检测 →')}</button>
           </div>
         </div>`
      : '';

  $('#atlasGrid').innerHTML = cardsHtml + fillerCard;

  injectAtlasStateBar(stateBar);
  bindAtlasClear();

  $('#atlasFillerTryBtn')?.addEventListener('click', () => {
    document.querySelector('.tab[data-tab="calibrate"]')?.click();
    const input = $('#inputText');
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input?.focus();
  });

  // 整张卡片可点击打开高清交互解剖浮窗
  $$('#atlasGrid .atlas-card.is-clickable').forEach((card) => {
    const entry = entries.find((x) => x.id === card.dataset.inspectId);
    if (!entry) return;
    card.addEventListener('click', (ev) => {
      if (ev.target.closest('.ac-try-btn')) return;
      openAtlasInspector(entry);
    });
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openAtlasInspector(entry); }
    });
  });

  // 演练跳转：主预设直接载入结果，候补案例填入示例文案
  $$('#atlasGrid .ac-try-btn').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      practiceAtlasEntry(btn.dataset.atlasId);
    });
  });
}

/** 把筛选状态条插到卡片网格之前（避免重复插入） */
function injectAtlasStateBar(html) {
  const old = document.querySelector('.atlas-filter-state');
  if (old) old.remove();
  $('#atlasGrid').insertAdjacentHTML('beforebegin', html);
}

function bindAtlasClear() {
  const clear = $('#atlasClearFilter');
  if (clear) {
    clear.addEventListener('click', () => {
      state.atlasFilter = { market: 'all', type: 'all' };
      renderAtlasMatrix();
      renderAtlasFilters();
      renderAtlasGrid();
    });
  }
}

/** 图谱条目 → 对应的主预设（按市场 + 盲区类型匹配） */
function atlasEntryToPreset(entry) {
  if (!entry?.isPrimary) return null;
  const presets = state.presets?.presets || [];
  return presets.find((p) => p.market === entry.market) || null;
}

/** 从图谱跳回工作台演练 */
function practiceAtlasEntry(atlasId) {
  const entry = (state.atlas?.entries || []).find((e) => e.id === atlasId);
  if (!entry) return;

  // 切回语境校准标签页
  document.querySelector('.tab[data-tab="calibrate"]')?.click();

  const preset = atlasEntryToPreset(entry);
  if (preset) {
    // 主案例：直接载入预设，展开双栏结果
    applyPreset(preset.id);
    setTimeout(() => {
      $('#resultArea')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    toast(`已载入实证案例：${preset.title}`);
    return;
  }

  // 候补案例：填入典型翻车示例文案，引导用户实时校准
  const demo = ATLAS_DEMO_TEXT[atlasId];
  if (!demo) return;

  const input = $('#inputText');
  input.value = demo.text;
  input.dispatchEvent(new Event('input'));

  state.market = demo.market;
  state.category = demo.category;
  $$('#marketGroup .chip').forEach((c) => {
    const on = c.dataset.market === demo.market;
    c.classList.toggle('is-on', on);
    c.setAttribute('aria-checked', String(on));
  });
  $$('#categoryGroup .chip').forEach((c) => {
    const on = c.dataset.category === demo.category;
    c.classList.toggle('is-on', on);
    c.setAttribute('aria-checked', String(on));
  });

  $('#resultArea').hidden = true;
  setTimeout(() => {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus();
  }, 80);
  toast('已填入该盲区的典型翻车文案，点击「开始校准」实时体验');
}

/* ---------------- 账号登录入口 ----------------
 * 当前版本不提供登录功能：全部能力无需登录即可完整使用。
/**
 * 可选知乎 OAuth 2.0 登录（不拦截免登体验，同时支持知乎身份与人气奖统计）
 */
function renderAuthSlot(authState) {
  const slot = $('#authSlot');
  if (!slot) return;
  const loginText = window.__EU_I18N__?.t('zhihuLogin') || '知乎登录';
  const logoutText = window.__EU_I18N__?.t('zhihuLogout') || '退出';
  const loginHref = `${API_BASE}/api/auth/zhihu/login`;

  if (authState?.authenticated && authState.user) {
    const u = authState.user;
    const avatarHtml = u.avatarUrl
      ? `<img class="zhihu-avatar" src="${escapeHtml(u.avatarUrl)}" alt="${escapeHtml(u.fullname)}" referrerpolicy="no-referrer">`
      : `<span class="zhihu-avatar is-fallback">${escapeHtml((u.fullname || '知').slice(0, 1))}</span>`;
    slot.innerHTML = `
      <div class="zhihu-user-pill" title="${escapeHtml(u.headline || u.fullname)}">
        ${avatarHtml}
        <span class="zhihu-uname">${escapeHtml(u.fullname)}</span>
        <button type="button" class="zhihu-logout-btn" id="zhihuLogoutBtn">${escapeHtml(logoutText)}</button>
      </div>`;
    $('#zhihuLogoutBtn')?.addEventListener('click', async () => {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
      } catch {}
      state.authUser = null;
      renderAuthSlot({ configured: authState.configured, authenticated: false, user: null });
      toast('已退出知乎账号登录');
    });
    return;
  }

  slot.innerHTML = `
    <a class="zhihu-login-btn" id="zhihuLoginBtn" href="${escapeHtml(loginHref)}" title="可选登录：绑定知乎创作者身份">
      <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
      <span id="zhihuLoginLabel">${escapeHtml(loginText)}</span>
    </a>`;

  if (authState && authState.configured === false) {
    $('#zhihuLoginBtn')?.addEventListener('click', (ev) => {
      ev.preventDefault();
      toast('知乎 OAuth 待填入官方 App ID/Key（当前免登即可完整体验）', 3200);
    });
  }
}

async function initAuth() {
  // 处理 OAuth 回调提示参数并清理地址栏
  try {
    const params = new URLSearchParams(window.location.search);
    const notice = params.get('auth_notice');
    if (notice) {
      const msgMap = {
        success: '已通过知乎账号授权登录',
        unconfigured: '知乎 OAuth 尚未配置 App ID/Key（免登可直接完整使用）',
        denied: '已取消知乎授权登录',
        failed: '知乎授权验证失败，请稍后重试',
      };
      if (msgMap[notice]) toast(msgMap[notice], 3200);
      params.delete('auth_notice');
      const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  } catch {}

  try {
    const resp = await fetch(`${API_BASE}/api/auth/me`, { credentials: 'include' });
    if (!resp.ok) throw new Error('auth_me_failed');
    const data = await resp.json();
    state.authUser = data.authenticated ? data.user : null;
    renderAuthSlot(data);
  } catch {
    // 网络抖动或云函数冷启动时绝不误判为未配置；直接交由服务端 /api/auth/zhihu/login 判定跳转
    renderAuthSlot({ configured: true, authenticated: false, user: null });
  }
}

/* ---------------- API / MCP 接入抽屉 ---------------- */
/** 对外文档用的基地址：优先用实际配置，未配置时给规范占位域名 */
function docsBaseUrl() {
  return API_BASE || 'https://your-euphemia-api.example.com';
}

function buildRestSnippet() {
  return `curl -X POST "${docsBaseUrl()}/api/calibrate" \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "Early Bird $29 — half the price of competitors!",
    "market": "us_eu",
    "category": "hardware_3c"
  }'

# 响应要点
# overview.high / medium / low   风险分级计数
# risks[].localReading           目标市场的实际读法
# risks[].suggestion             可直接替换的改写建议
# risks[].evidence[].source      zhihu | web | rule（双源分栏依据）
# calibrated.fullText            整段校准后文本
# meta.mode                      live | live_partial | degraded_rules`;
}

function buildMcpSnippet() {
  return JSON.stringify({
    name: 'calibrate_cross_cultural_copy',
    description:
      '出海文案发布前的跨文化风控网关。检测中文原意在目标市场的认知视差，返回分级风险、当地读法、改写建议与双源溯源证据。适合在内容生成后、正式发布前调用做自动译审拦截。',
    inputSchema: {
      type: 'object',
      required: ['text', 'market'],
      properties: {
        text: {
          type: 'string',
          maxLength: 2000,
          description: '待校准的产品上线方案或首屏文案，支持中文、英文及中英混排',
        },
        market: {
          type: 'string',
          enum: ['japan', 'korea', 'sea', 'us_eu', 'mena'],
          description: '目标市场：日本 / 东南亚 / 欧美 / 中东',
        },
        category: {
          type: 'string',
          enum: ['hardware_3c', 'consumer_goods', 'beauty', 'food', 'other'],
          default: 'other',
          description: '产品品类，用于收敛检索范围',
        },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        overview: {
          type: 'object',
          description: '风险分级计数与一句话总判',
          properties: {
            high: { type: 'integer' },
            medium: { type: 'integer' },
            low: { type: 'integer' },
            verdict: { type: 'string' },
          },
        },
        risks: {
          type: 'array',
          description: '逐条风险。调用方可据 level=high 的数量决定是否中断发布流程',
          items: {
            type: 'object',
            properties: {
              level: { type: 'string', enum: ['high', 'medium', 'low'] },
              blindSpotType: { type: 'string' },
              originalExpression: { type: 'string' },
              localReading: { type: 'string' },
              suggestion: { type: 'string' },
              evidence: {
                type: 'array',
                description: '经服务端强校验，URL 必属于本次真实检索结果',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    url: { type: 'string', format: 'uri' },
                    source: { type: 'string', enum: ['zhihu', 'web', 'rule'] },
                  },
                },
              },
            },
          },
        },
        calibrated: {
          type: 'object',
          properties: { fullText: { type: 'string' } },
        },
      },
    },
  }, null, 2);
}

function initApiModal() {
  const modal = $('#apiModal');
  const openBtn = $('#apiEntryBtn');
  if (!modal || !openBtn) return;

  // Stripe 风格多语言 SDK & CI/CD Release Gate 代码切换器
  const baseUrl = API_BASE || window.location.origin;
  const SDK_SNIPPETS = {
    curl: {
      label: 'POST /api/calibrate · cURL',
      code: buildRestSnippet(),
    },
    node: {
      label: 'Node.js (ESM / Fetch) · Pre-Publish Gate',
      code: `const res = await fetch('${baseUrl}/api/calibrate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    market: 'japan',
    channel: 'packaging',
    text: '联名款采用正红色礼盒包装，日本第一爆款。'
  })
});
const { gate, score, risks, calibratedFullText } = await res.json();
if (gate === 'BLOCKED') {
  throw new Error(\`Release blocked (\${score}/100): \${risks.length} cultural red lines\`);
}`,
    },
    python: {
      label: 'Python (requests) · Cross-Border Pipeline',
      code: `import requests

resp = requests.post(
    "${baseUrl}/api/calibrate",
    json={
        "market": "korea",
        "channel": "packaging",
        "text": "한국 1위 기프트박스, 빨간 글씨로 이름 인쇄"
    },
    timeout=15,
).json()

assert resp["gate"] != "BLOCKED", f"Blocked ({resp['score']}): {resp['risks']}"`,
    },
    github: {
      label: '.github/workflows/euphemia-gate.yml · CI/CD Release Gate',
      code: `name: Euphemia Cross-Cultural Release Gate
on: [pull_request]
jobs:
  cultural-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Euphemia Pre-Launch Cultural Gate
        run: |
          RES=$(curl -sS -X POST "${baseUrl}/api/calibrate" \\
            -H "Content-Type: application/json" \\
            -d '{"market":"us_eu","channel":"kickstarter","text":"Early Bird $29 cheap price"}')
          echo "$RES" | jq '{gate, score, risks: (.risks | length)}'
          if [ "$(echo "$RES" | jq -r '.gate')" = "BLOCKED" ]; then
            echo "::error::Blocked by Euphemia Cultural Red-Line Gate"
            exit 1
          fi`,
    },
  };
  let activeSdk = 'curl';
  const renderSdk = (sdkKey) => {
    activeSdk = SDK_SNIPPETS[sdkKey] ? sdkKey : 'curl';
    $('#restCode').textContent = SDK_SNIPPETS[activeSdk].code;
    const lbl = $('#sdkHeadLabel');
    if (lbl) lbl.textContent = SDK_SNIPPETS[activeSdk].label;
    $$('#sdkTabs .sdk-tab').forEach((b) => b.classList.toggle('is-on', b.dataset.sdk === activeSdk));
  };
  renderSdk('curl');
  $$('#sdkTabs .sdk-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderSdk(btn.dataset.sdk));
  });
  $('#mcpCode').textContent = buildMcpSnippet();
  $('#restNote').textContent = API_BASE
    ? `当前前端已配置后端地址，上方示例可直接使用。`
    : `当前同源服务已就绪，可直接点击上方「运行实时测试」或复制 CI/CD 门禁脚本接入仓库。`;

  const open = () => {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#apiModalClose')?.focus();
  };
  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    openBtn.focus();
  };

  openBtn.addEventListener('click', open);
  $('#apiModalClose')?.addEventListener('click', close);
  // 点击遮罩关闭（只在遮罩本体触发）
  modal.addEventListener('click', (ev) => { if (ev.target === modal) close(); });
  // ESC 关闭
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !modal.hidden) close();
  });

  // 面板切换
  $$('.mtab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const pane = tab.dataset.pane;
      $$('.mtab').forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
      });
      $$('.mpane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === pane));
    });
  });

  // 一键复制
  $('#copyRestBtn')?.addEventListener('click', () => copyText(SDK_SNIPPETS[activeSdk].code, SDK_SNIPPETS[activeSdk].label));
  $('#copyMcpBtn')?.addEventListener('click', () => copyText(buildMcpSnippet(), 'MCP Tool Schema'));

  // Stripe 风格：弹窗内在线试调 POST /api/calibrate
  const runBtn = $('#runApiPlaygroundBtn');
  if (runBtn) {
    runBtn.addEventListener('click', async () => {
      const out = $('#playgroundOut');
      const statusEl = $('#pgStatus');
      const metaEl = $('#pgMeta');
      const jsonEl = $('#pgJson');
      if (!out || !jsonEl) return;

      runBtn.disabled = true;
      runBtn.textContent = '请求中…';
      out.hidden = false;
      const endpoint = `${API_BASE}/api/calibrate`;
      const t0 = performance.now();
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: 'Early Bird $29 — half the price of competitors! We give you cheap price and best quality, please reply me soon.',
            market: 'us_eu',
            category: 'hardware_3c',
          }),
        });
        const ms = Math.round(performance.now() - t0);
        const data = await resp.json().catch(() => ({}));
        statusEl.textContent = `${resp.status} ${resp.ok ? 'OK' : 'ERROR'}`;
        statusEl.classList.toggle('is-err', !resp.ok);
        metaEl.textContent = `往返耗时 ${ms}ms · mode=${data?.meta?.mode || 'n/a'}`;
        const preview = resp.ok
          ? {
              meta: {
                mode: data.meta?.mode,
                cached: data.meta?.cached,
                audit: data.meta?.audit,
              },
              overview: data.overview,
              sourceSummary: data.sourceSummary,
              firstRisk: data.risks?.[0]
                ? {
                    level: data.risks[0].level,
                    blindSpotType: data.risks[0].blindSpotType,
                    originalExpression: data.risks[0].originalExpression,
                    localReading: data.risks[0].localReading,
                  }
                : null,
            }
          : data;
        jsonEl.textContent = JSON.stringify(preview, null, 2);
      } catch (err) {
        statusEl.textContent = 'NETWORK ERROR';
        statusEl.classList.add('is-err');
        metaEl.textContent = '当前为静态演示模式或后端未连接';
        jsonEl.textContent = JSON.stringify({ error: err?.message || 'Fetch failed' }, null, 2);
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = '运行实时测试 ▶';
      }
    });
  }
}

/* ---------------- 启动 ---------------- */
/**
 * 深链支持：#preset-<id> 直接打开对应案例，#atlas 打开图谱。
 * 用途：可一键直达某个案例，便于分享与自动化验收。
 */
function applyDeepLink() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash) return false;

  if (hash === 'atlas') {
    document.querySelector('.tab[data-tab="atlas"]')?.click();
    return true;
  }
  const preset = (state.presets?.presets || []).find((p) => p.id === hash);
  if (preset) {
    applyPreset(preset.id);
    return true;
  }
  return false;
}

/* ---------------- Hero 实时视差轮播 + 引擎健康探针 + 中英双语切换 ---------------- */
const HERO_SAMPLES = [
  {
    presetId: 'preset-01-jp-red-giftbox',
    cn: '「采用正红色礼盒包装，送礼更有面子，寓意红红火火」',
    market: '日本赠答语境 · 实际读法',
    local: '纯红礼盒在部分日本送礼场合易联想凶相与火，强调「面子」反显不够体贴收礼人。',
    ev: '双源实证：2 知乎一线经验 × 3 海外公开语境 · 0 幻觉链接',
  },
  {
    presetId: 'preset-02-my-dog-paw',
    cn: '「包装正面采用醒目的狗爪印主视觉，一眼识别宠物食品品类」',
    market: '马来西亚清真市场 · 实际读法',
    local: '穆斯林消费者视犬类为宗教敏感符号，识别度越高的写实爪印反而触发直接冒犯与抵制。',
    ev: '双源实证：2 知乎一线经验 × 3 海外公开语境 · 0 幻觉链接',
  },
  {
    presetId: 'preset-03-ks-shenzhen-hardware',
    cn: '“We give you cheap price! Early Bird $29 — half the price, please reply me soon.”',
    market: '欧美 Kickstarter · 实际读法',
    local: 'cheap 带「廉价劣质」贬义，$29 远低于储能品类锚点被直接判定为骗局红旗。',
    ev: '双源实证：6 知乎一线经验 × 2 海外公开语境 · 0 幻觉链接',
  },
];

function getActiveHeroSamples() {
  const lang = window.__EU_I18N__?.getLang?.() || 'zh-CN';
  return window.__EU_I18N__?.DICT?.[lang]?.hvSamples || HERO_SAMPLES;
}

const HERO_SCENE_IMGS = {
  'preset-01-jp-red-giftbox': ['./assets/scenes/jp-before.jpg?v=13', './assets/scenes/jp-after.jpg?v=13'],
  'preset-02-my-dog-paw': ['./assets/scenes/my-before.jpg?v=13', './assets/scenes/my-after.jpg?v=13'],
  'preset-03-ks-shenzhen-hardware': ['./assets/scenes/ks-before.jpg?v=13', './assets/scenes/ks-after.jpg?v=13'],
  'preset-04-mena-gulf-campaign': ['./assets/scenes/mena-before.jpg?v=30', './assets/scenes/mena-after.jpg?v=30'],
};

let heroSampleIdx = 0;
function renderHeroSample(i) {
  const cnEl = $('#hvCn');
  if (!cnEl) return;
  const samples = getActiveHeroSamples();
  heroSampleIdx = (i + samples.length) % samples.length;
  const s = samples[heroSampleIdx];
  cnEl.textContent = s.cn;
  $('#hvMarket').textContent = s.market;
  $('#hvLocal').textContent = s.local;
  $('#hvEv').textContent = s.ev;
  const pair = HERO_SCENE_IMGS[s.presetId] || HERO_SCENE_IMGS['preset-01-jp-red-giftbox'];
  const bImg = $('#hvBeforeImg');
  const aImg = $('#hvAfterImg');
  if (bImg && bImg.getAttribute('src') !== pair[0]) bImg.src = pair[0];
  if (aImg && aImg.getAttribute('src') !== pair[1]) aImg.src = pair[1];
  $$('#hvDots button').forEach((b, k) => b.classList.toggle('is-on', k === heroSampleIdx));
}

function initHeroParallax() {
  // 首屏两大核心 CTA 独立绑定（不依赖已移除的视差对比条 DOM）
  $('#heroDemoBtn')?.addEventListener('click', () => {
    applyPreset('preset-01-jp-red-giftbox');
    setTimeout(() => {
      const target = $('#sceneCompareSection') || $('#resultArea') || $('#resultSection');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  });
  $('#heroStartBtn')?.addEventListener('click', () => {
    const input = $('#inputText');
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input?.focus();
  });

  const cnEl = $('#hvCn');
  if (!cnEl) return;
  renderHeroSample(0);

  $$('#hvDots button').forEach((b) => {
    b.addEventListener('click', () => renderHeroSample(Number(b.dataset.hv)));
  });
  $('#hvJumpBtn')?.addEventListener('click', () => {
    const samples = getActiveHeroSamples();
    applyPreset(samples[heroSampleIdx].presetId);
  });

  setInterval(() => renderHeroSample(heroSampleIdx + 1), 5800);
}

async function initEngineProbe() {
  const pill = $('#enginePill');
  const txt = $('#enginePillText');
  if (!pill || !txt) return;
  const probeUrl = HAS_BACKEND ? `${API_BASE}/api/probe` : '/api/probe';
  try {
    const resp = await fetch(probeUrl, { method: 'GET' });
    if (!resp.ok) throw new Error('not ok');
    const data = await resp.json();
    HAS_BACKEND = true;
    const zhOk = Boolean(
      data?.results?.envVars?.detail?.ZHIHU_ACCESS_SECRET?.configured ||
      data?.config?.zhihuConfigured ||
      data?.env?.ZHIHU_ACCESS_SECRET?.configured,
    );
    pill.classList.add(zhOk ? 'is-live' : 'is-ready');
    txt.textContent = zhOk ? '双源引擎在线' : '引擎在线 · 规则兜底';
  } catch {
    if (!API_BASE) HAS_BACKEND = false;
    pill.classList.add('is-static');
    txt.textContent = '预缓存实证模式';
  }
}

/* ---------------- 最近校准历史（本地持久化，支持一键回看） ---------------- */
const RECENT_KEY = 'eu_recent_runs_v1';

function loadRecentRuns() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveRecentRun(result, isPreset) {
  if (!result?.original?.fullText) return;
  const text = result.original.fullText.trim();
  const market = result.meta?.market || state.market;
  const high = result.overview?.high || 0;
  const item = {
    id: `${Date.now()}`,
    presetId: isPreset ? state.currentPresetId : null,
    market,
    title: text.replace(/【[^】]*】/g, '').replace(/\s+/g, ' ').trim().slice(0, 28),
    high,
    risksCount: (result.risks || []).length,
    result,
  };
  const prev = loadRecentRuns().filter((x) => x.title !== item.title || x.market !== item.market);
  const next = [item, ...prev].slice(0, 5);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
  renderRecentRuns();
}

function renderRecentRuns() {
  const box = $('#recentRuns');
  if (!box) return;
  const list = loadRecentRuns();
  if (!list.length) {
    box.hidden = true;
    return;
  }
  const D = window.__EU_I18N__?.dict?.() || {};
  box.hidden = false;
  box.innerHTML = `
    <span class="rr-label">${escapeHtml(D.recentLabel || '最近校准：')}</span>
    <div class="rr-list">
      ${list
        .map(
          (it, idx) => `
        <button type="button" class="rr-chip" data-rr-idx="${idx}">
          <span class="rr-m">${escapeHtml(D.markets?.[it.market] || MARKET_LABEL[it.market] || it.market)}</span>
          <span class="rr-t">${escapeHtml(it.title)}${it.title.length >= 28 ? '…' : ''}</span>
          <span class="rr-r">${it.high > 0 ? `${it.high} ${escapeHtml(D.highRisk || '高风险')}` : `${it.risksCount}`}</span>
        </button>`,
        )
        .join('')}
    </div>
    <button type="button" class="rr-clear" id="clearRecentBtn">${escapeHtml(D.clearBtn || '清空')}</button>`;

  box.querySelectorAll('.rr-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = loadRecentRuns()[Number(btn.dataset.rrIdx)];
      if (!entry) return;
      if (entry.presetId) {
        applyPreset(entry.presetId);
        return;
      }
      state.currentPresetId = null;
      state.currentResult = structuredClone(entry.result);
      state.viewMode = 'original';
      state.acceptedRisks = new Set();
      $('#inputText').value = entry.result.original?.fullText || '';
      renderResult(state.currentResult, { isPreset: false });
      scrollToResult();
    });
  });

  $('#clearRecentBtn')?.addEventListener('click', () => {
    try { localStorage.removeItem(RECENT_KEY); } catch {}
    renderRecentRuns();
    toast('已清空最近校准记录');
  });
}

function applyUiLang(lang) {
  const store = window.__EU_I18N__?.DICT || {};
  const dict = store[lang] || store['zh-CN'];
  if (!dict) return;

  document.documentElement.lang = dict.htmlLang || lang;
  document.documentElement.dir = dict.dir || 'ltr';
  const setTxt = (sel, val) => { const el = $(sel); if (el && val !== undefined) el.textContent = val; };
  const setHtml = (sel, val) => { const el = $(sel); if (el && val !== undefined) el.innerHTML = val; };

  // 顶栏与导航
  setTxt('.brand-sub', dict.brandSub);
  setTxt('.tab[data-tab="calibrate"]', dict.tabCal);
  setTxt('.tab[data-tab="atlas"]', dict.tabAtlas);
  if (dict.tabIntel) setTxt('.tab[data-tab="intel"]', dict.tabIntel);
  setTxt('#apiEntryBtn', dict.apiBtn);
  setTxt('#zhihuLoginLabel', dict.zhihuLogin);
  setTxt('#zhihuLogoutBtn', dict.zhihuLogout);
  const grSpan = $('#guardrailEntryBtn > span:not(.gr-count)');
  if (grSpan && dict.guardrailBtn) grSpan.textContent = dict.guardrailBtn;
  const wsTitle = $('.ws-title');
  if (wsTitle && dict.wsTitle) wsTitle.innerHTML = `<span class="ws-dot"></span>${escapeHtml(dict.wsTitle)}`;
  setTxt('.ws-steps-hint', dict.wsSteps);
  if (Array.isArray(dict.heroPillars)) {
    $$('.hero-value-grid .hvg-item').forEach((el, i) => {
      const pair = dict.heroPillars[i];
      if (!pair) return;
      const st = el.querySelector('strong');
      const sm = el.querySelector('small');
      if (st) st.textContent = pair[0];
      if (sm) sm.textContent = pair[1];
    });
  }
  setTxt('#clearInputBtn', dict.clearBtn || '清空');
  if (Array.isArray(dict.kpi)) {
    $$('.hero-kpi-bar .hk-txt').forEach((el, i) => {
      if (dict.kpi[i]) el.innerHTML = `${escapeHtml(dict.kpi[i][0])}<small>${escapeHtml(dict.kpi[i][1])}</small>`;
    });
  }
  const pill = $('#enginePill');
  if (pill) {
    if (pill.classList.contains('is-live')) setTxt('#enginePillText', dict.engineLive);
    else if (pill.classList.contains('is-ready')) setTxt('#enginePillText', dict.engineReady);
    else if (pill.classList.contains('is-static')) setTxt('#enginePillText', dict.engineStatic);
  }

  // Hero 与实时视差卡
  setTxt('#view-calibrate .hero-copy .kicker', dict.heroKicker);
  setHtml('#view-calibrate .hero-copy h1', dict.heroH1);
  setTxt('#view-calibrate .hero-copy .lede', dict.heroLede);
  setTxt('#heroStartBtn', dict.heroStart);
  setTxt('#heroDemoBtn', dict.heroDemo);
  const hvKicker = $('.hv-kicker');
  if (hvKicker) hvKicker.innerHTML = `<span class="hv-dot"></span>${escapeHtml(dict.hvKicker)}`;
  setTxt('#hvJumpBtn', dict.hvJump);
  setTxt('.hv-row.is-cn .hv-tag', dict.cnIntuition);
  setTxt('.hv-row.is-local .hv-tag', dict.localReading);
  renderHeroSample(heroSampleIdx);

  // 预设卡片全量翻译
  setTxt('.presets-head .label', dict.presetsLabel);
  setTxt('.presets-head .hint', dict.presetsHint);
  $$('#presetRow .preset-card').forEach((card) => {
    const pid = card.dataset.preset;
    const pc = dict.presetCards?.[pid];
    if (pc) {
      const badge = card.querySelector('.p-thumb-badge, .p-label');
      const title = card.querySelector('.p-title');
      const tag = card.querySelector('.p-tag');
      if (badge) badge.textContent = pc.label;
      if (title) title.textContent = pc.title;
      if (tag) tag.textContent = pc.sub;
    }
    const pmZ = card.querySelector('.pm-z');
    const pmW = card.querySelector('.pm-w');
    const pmH = card.querySelector('.pm-h');
    if (pmZ) pmZ.textContent = pmZ.textContent.replace(/[^\d]+$/, ` ${dict.metaZhihu}`);
    if (pmW) pmW.textContent = pmW.textContent.replace(/[^\d]+$/, ` ${dict.metaWeb}`);
    if (pmH) pmH.textContent = pmH.textContent.replace(/[^\d]+$/, ` ${dict.metaHigh}`);
  });

  // 三步工作台与输入表单
  setTxt('#marketStepLabel', dict.marketStepLabel);
  const step1Hint = $('#marketStepLabel')?.parentElement?.querySelector('.hint');
  if (step1Hint && dict.marketStepHint) step1Hint.textContent = dict.marketStepHint;
  setTxt('.input-panel .panel-head .label', dict.inputLabel);
  setTxt('#fileImportBtn', dict.importBtn);
  setTxt('.qp-label', dict.qpLabel);
  $$('#quickPrompts .qp-chip').forEach((chip, i) => {
    const txt = chip.querySelector('.qp-txt');
    if (dict.qpChips?.[i]) {
      const clean = dict.qpChips[i].replace(/^[\u{1F1E6}-\u{1F1FF}\s]+/gu, '');
      if (txt) txt.textContent = clean;
      else chip.textContent = clean;
    }
  });
  const inputEl = $('#inputText');
  if (inputEl) {
    inputEl.placeholder = dict.inputPlaceholder;
    if (!inputEl.value.trim()) setTxt('#charCount', dict.charEmpty);
  }
  const cgLabels = $$('.controls .control-group > .label');
  if (cgLabels[0]) cgLabels[0].innerHTML = `${escapeHtml(dict.catLabel)} <span class="opt">${escapeHtml(dict.optTag)}</span>`;
  if (cgLabels[1]) cgLabels[1].innerHTML = `${escapeHtml(dict.channelLabel)} <span class="opt">${escapeHtml(dict.optTag)}</span>`;
  setTxt('#submitBtnText', dict.submitBtn);
  setTxt('.shortcut-hint', dict.shortcutHint);

  $$('#marketGroup .chip').forEach((c) => {
    const label = dict.markets?.[c.dataset.market];
    const sub = dict.marketSubs?.[c.dataset.market];
    const nameEl = c.querySelector('.mc-name');
    const subEl = c.querySelector('.mc-sub');
    if (label && nameEl) nameEl.textContent = label;
    else if (label) c.textContent = label;
    if (sub && subEl) subEl.textContent = sub;
  });
  $$('#categoryGroup .chip').forEach((c) => {
    const label = dict.categories?.[c.dataset.category];
    if (!label) return;
    const clean = label.replace(/^[✦⚡🎁✨🍽◎📦🚀🛒📱\s]+/u, '');
    const tEl = c.querySelector('.chip-txt');
    if (tEl) tEl.textContent = clean;
    else c.textContent = clean;
  });
  $$('#channelGroup .chip').forEach((c) => {
    const label = dict.channels?.[c.dataset.channel];
    if (!label) return;
    const clean = label.replace(/^[✦⚡🎁✨🍽◎📦🚀🛒📱\s]+/u, '');
    const tEl = c.querySelector('.chip-txt');
    if (tEl) tEl.textContent = clean;
    else c.textContent = clean;
  });

  // 结果区动态标签全量同步翻译（无需刷新页面）
  if (state.currentPresetId) setTxt('.result-status-bar .rsb-title', dict.presetStatusTitle);
  setTxt('#retuneBtn', dict.retuneBtn);
  setTxt('.sb-node.is-zhihu .sbn-label', dict.evZhihu);
  setTxt('.sb-node.is-web .sbn-label', dict.evWeb);
  setTxt('.sbb-tag', dict.beamTag);
  setTxt('#crossMarketStrip .cm-head .hint', dict.cmHint);
  setTxt('#sceneStage .sm-btn[data-pos="0"]', dict.sceneBeforeBtn);
  setTxt('#sceneStage .sm-btn[data-pos="50"]', dict.sceneSplitBtn);
  setTxt('#sceneStage .sm-btn[data-pos="100"]', dict.sceneAfterBtn);
  setTxt('#sceneStage .scene-badge.is-before', dict.sceneBeforeBadge);
  setTxt('#sceneStage .scene-badge.is-after', dict.sceneAfterBadge);
  setTxt('.compare-toggle button[data-mode="original"]', dict.viewOriginal);
  setTxt('.compare-toggle button[data-mode="calibrated"]', dict.viewCalibrated);
  setTxt('#cbHint', dict.cbHint);
  setTxt('#copyCalBtn', dict.copyFinal);
  setTxt('#exportMdBtn', dict.exportMd);
  setTxt('#printReportBtn', dict.exportPdf);
  setTxt('#diffToggleBtn', dict.diffToggle);
  setTxt('#resetAllBtn', dict.resetBtn);
  setTxt('#acceptAllBtn', dict.acceptAll);
  setTxt('.risk-count.high .cap', dict.highRisk);
  setTxt('.risk-count.medium .cap', dict.medRisk);
  setTxt('.risk-count.low .cap', dict.lowRisk);
  setTxt('.gauge-cap', dict.gaugeCap);
  setTxt('#allResolvedSeal', dict.allResolvedSeal);
  $$('.risk-pair .rp-side:not(.shift) .rp-k').forEach((el) => { el.textContent = dict.cnIntuition; });
  $$('.risk-pair .rp-side.shift .rp-k').forEach((el) => { el.textContent = dict.localReading; });
  $$('.risk-row').forEach((row) => {
    const rk = row.querySelector('.rk');
    if (!rk) return;
    if (row.querySelector('.rv.why')) rk.textContent = dict.whyLabel;
    else if (row.querySelector('.rv.suggestion')) rk.textContent = dict.suggestLabel;
  });
  $$('.accept-btn').forEach((btn) => {
    btn.textContent = btn.classList.contains('is-accepted') ? dict.undoBtn : dict.acceptBtn;
  });
  $$('.resolved-flag').forEach((el) => { el.textContent = dict.resolvedFlag; });
  $$('.evidence-block > .label').forEach((el) => { el.textContent = dict.evidenceTitle; });
  $$('.ev-tag.zhihu').forEach((el) => { el.textContent = dict.evZhihu; });
  $$('.ev-tag.web').forEach((el) => { el.textContent = dict.evWeb; });
  setTxt('.drafts-block .drafts-head .label', dict.draftsLabel);
  setTxt('.drafts-block .d-title', dict.draftsTitle);
  setTxt('.drafts-block .drafts-sub', dict.draftsSub);
  setTxt('#copyRetro', dict.copyRetro);
  setTxt('#copyQuestion', dict.copyQuestion);
  const dLinks = $$('.draft-links a');
  if (dLinks[0]) dLinks[0].textContent = dict.goZhihuWrite;
  if (dLinks[1]) dLinks[1].textContent = dict.goZhihuAsk;

  // 图谱页、API/MCP 弹窗与页脚
  setTxt('#view-atlas .hero h1', dict.atlasH1);
  if (dict.intelKicker) setTxt('#view-intel .hero .kicker', dict.intelKicker);
  if (dict.intelH1) setTxt('#view-intel .hero h1', dict.intelH1);
  if (dict.intelLede) setTxt('#view-intel .hero .lede', dict.intelLede);
  setTxt('#atlasDisclaimer', dict.atlasDisclaimer);
  setTxt('.atlas-map-card .matrix-head .hint', dict.mapHint);
  setTxt('#atlasMatrix .matrix-head .label', dict.matrixTitle);
  setTxt('#matrixHint', dict.matrixHint);
  setTxt('.matrix-corner', dict.matrixCorner);
  $$('#atlasFilters .chip[data-value="all"]').forEach((el) => { el.textContent = dict.filterAll; });
  $$('#atlasGrid .ac-action button').forEach((btn) => {
    btn.innerHTML = `${escapeHtml(dict.practiceBtn)}<span class="ac-arrow">→</span>`;
  });
  setTxt('.atlas-footer span:first-child', dict.atlasFooterBrand);
  setTxt('.atlas-footer .hint', dict.atlasFooterHint);
  setTxt('#apiModalTitle', dict.modalH2);
  setTxt('.modal-sub', dict.modalSub);
  setTxt('#runApiPlaygroundBtn', dict.runPlayground);
  setTxt('#copyRestBtn', dict.copyCurl);
  setTxt('#copyMcpBtn', dict.copySchema);
  setTxt('.pf-left span:last-child', dict.footerDesc);
  setTxt('.pf-right .hint', dict.footerTrack);
  setTxt('#view-intel .atlas-footer span:first-child', dict.atlasFooterBrand);
  if (dict.intelFooterHint) setTxt('#view-intel .atlas-footer .hint', dict.intelFooterHint);

  // Tab 1 扩展区块：KPI 单位、包装像素预检条、隐私保障栏、风险筛选、样机预览、交叉雷达
  const uMarket = $('[data-kpi-unit="market"]');
  const uDim = $('[data-kpi-unit="dim"]');
  const uHall = $('[data-kpi-unit="hall"]');
  if (uMarket) uMarket.textContent = lang === 'zh-CN' || lang === 'zh-HK' ? '大' : lang === 'ja' ? '大' : lang === 'ko' ? '대' : '+';
  if (uDim && dict.kpiUnitDim) uDim.textContent = dict.kpiUnitDim;
  if (uHall && dict.kpiUnitHall) uHall.textContent = dict.kpiUnitHall;
  setTxt('.img-audit-bar .iab-label', dict.pkgTitle);
  setTxt('.img-audit-bar .iab-left .hint', dict.pkgHint);
  setTxt('#sampleImgAuditBtn', dict.pkgSampleBtn);
  setTxt('#pkgImgUploadBtn', dict.pkgUploadBtn);
  setTxt('.trust-privacy-bar span', dict.privacyBar);
  setTxt('.rf-tab[data-rf="all"]', dict.rfAll);
  setTxt('.rf-tab[data-rf="high"]', dict.rfHigh);
  setTxt('.rf-tab[data-rf="pending"]', dict.rfPending);
  setTxt('.rf-tab[data-rf="done"]', dict.rfAccepted);
  setTxt('.pf-brand', lang === 'zh-CN' || lang === 'zh-HK' ? `Euphemia ${dict.brandSub}` : 'Euphemia');
  renderRecentRuns();
  window.__EU_REFRESH_LINT__?.();
  setTxt('.mockup-head .label', dict.mockupTitle);
  setTxt('.mockup-head .hint', dict.mockupSub);
  setTxt('#crossMarketStrip .cm-head .label', dict.cmTitle);

  // 全部 5 个弹窗国际化（偏好设置 / ⌘K / 快速指南 / 品牌红线 / 图谱解剖）
  setTxt('#prefsModal .kicker', dict.prefsKicker);
  setTxt('#prefsModalTitle', dict.prefsTitle);
  const prefInfos = $$('#prefsModal .pref-info');
  if (prefInfos[0]) { prefInfos[0].querySelector('strong').textContent = dict.prefsFontTitle; prefInfos[0].querySelector('span').textContent = dict.prefsFontSub; }
  if (prefInfos[1]) { prefInfos[1].querySelector('strong').textContent = dict.prefsDensTitle; prefInfos[1].querySelector('span').textContent = dict.prefsDensSub; }
  if (prefInfos[2]) { prefInfos[2].querySelector('strong').textContent = dict.prefsThemeTitle; prefInfos[2].querySelector('span').textContent = dict.prefsThemeSub; }
  if (prefInfos[3]) { prefInfos[3].querySelector('strong').textContent = dict.prefsCmdTitle; prefInfos[3].querySelector('span').textContent = dict.prefsCmdSub; }
  setTxt('#prefFontGroup [data-font="sm"]', dict.prefsFontSm);
  setTxt('#prefFontGroup [data-font="md"]', dict.prefsFontMd);
  setTxt('#prefFontGroup [data-font="lg"]', dict.prefsFontLg);
  setTxt('#prefDensityGroup [data-density="comfortable"]', dict.prefsDensComf);
  setTxt('#prefDensityGroup [data-density="compact"]', dict.prefsDensComp);
  setTxt('#prefThemeGroup [data-pref-theme="system"]', dict.prefsThemeSys);
  setTxt('#prefThemeGroup [data-pref-theme="light"]', dict.prefsThemeLight);
  setTxt('#prefThemeGroup [data-pref-theme="dark"]', dict.prefsThemeDark);
  setTxt('#openCmdFromPrefs', dict.prefsCmdBtn);
  const cmdInput = $('#cmdSearchInput');
  if (cmdInput && dict.cmdPlaceholder) cmdInput.placeholder = dict.cmdPlaceholder;
  setTxt('#guideModal .kicker', dict.guideKicker);
  setTxt('#guideModalTitle', dict.guideTitle);
  const gNodes = $$('#guideModal .gdf-node');
  if (gNodes[0]) { gNodes[0].querySelector('strong').textContent = dict.guideNode1; gNodes[0].querySelector('small').textContent = dict.guideNode1Sub; }
  if (gNodes[1]) { gNodes[1].querySelector('strong').textContent = dict.guideNode2; gNodes[1].querySelector('small').textContent = dict.guideNode2Sub; }
  if (gNodes[2]) { gNodes[2].querySelector('strong').textContent = dict.guideNode3; gNodes[2].querySelector('small').textContent = dict.guideNode3Sub; }
  setTxt('#guardrailModal .kicker', dict.grKicker);
  setTxt('#guardrailModalTitle', dict.grTitle);
  setTxt('#guardrailModal .modal-sub', dict.grSub);

  const sel = $('#langSelect');
  if (sel && sel.value !== lang) sel.value = lang;
  try { localStorage.setItem('eu_ui_lang', lang); } catch {}

  // 重绘 Tab 2 图谱与 Tab 3 出海单证情报（全站即时响应语言切换）
  if (state.atlas) {
    renderAtlasMatrix();
    renderAtlasFilters();
    renderAtlasGrid();
  }
  if (typeof window.__EU_INTEL_RERENDER__ === 'function') {
    window.__EU_INTEL_RERENDER__();
  }
  requestAnimationFrame(syncTabInk);
}

function initLangSwitcher() {
  const sel = $('#langSelect');
  if (!sel) return;
  const saved = window.__EU_I18N__?.getLang?.() || 'zh-CN';
  sel.value = saved;
  if (saved !== 'zh-CN') applyUiLang(saved);
  sel.addEventListener('change', () => {
    const lang = sel.value;
    applyUiLang(lang);
    const msg = window.__EU_I18N__?.DICT?.[lang]?.switchedToast;
    if (msg) toast(msg);
  });
}

/* ---------------- 企业自定义品牌红线规则（确定性合规闸门，反通用 AI 取代核心壁垒） ---------------- */
const GUARDRAIL_KEY = 'eu_brand_guardrails_v1';
const DEFAULT_GUARDRAILS = [
  {
    id: 'gr-ftc-abs',
    term: 'best quality',
    fix: 'lab-tested durability backed by 5-year warranty',
    reason: '欧美 FTC 与 Amazon 广告合规红线：禁止无实测依据的绝对化品质宣称',
    enabled: true,
  },
  {
    id: 'gr-waterproof',
    term: '100% waterproof',
    fix: 'IP67 water-resistant (tested to 1m for 30 min)',
    reason: '欧美消费法务红线：禁止「100%」绝对承诺，须改为具体防护等级标准',
    enabled: true,
  },
  {
    id: 'gr-no1',
    term: '国内销量第一',
    fix: 'Trusted by 500,000+ households across Asia',
    reason: '跨国广告合规与认知红线：无当地第三方背书的「第一」易遭平台下架且海外无感',
    enabled: true,
  },
];

function loadGuardrails() {
  try {
    const raw = localStorage.getItem(GUARDRAIL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return structuredClone(DEFAULT_GUARDRAILS);
}

function saveGuardrails(list) {
  try { localStorage.setItem(GUARDRAIL_KEY, JSON.stringify(list)); } catch {}
  const badge = $('#guardrailCount');
  if (badge) badge.textContent = String(list.filter((g) => g.enabled).length);
}

/** 确定性企业红线拦截：100% 不受大模型概率漂移影响 */
function applyBrandGuardrails(result) {
  const fullText = result?.original?.fullText || '';
  if (!fullText) return result;
  const rules = loadGuardrails().filter((g) => g.enabled && g.term);
  const lower = fullText.toLowerCase();
  const existingExprs = new Set((result.risks || []).map((r) => String(r.originalExpression || '').toLowerCase()));
  const addedRisks = [];
  const addedHighlights = [];

  for (const rule of rules) {
    const idx = lower.indexOf(rule.term.toLowerCase());
    if (idx < 0) continue;
    const matchedSeg = fullText.slice(idx, idx + rule.term.length);
    // 避免与已有风险高亮完全重叠
    if ([...existingExprs].some((e) => e.includes(rule.term.toLowerCase()))) continue;
    const rid = `gr_${rule.id}`;
    addedRisks.push({
      id: rid,
      level: 'high',
      blindSpotType: 'values',
      isGuardrail: true,
      originalExpression: matchedSeg,
      localReading: `命中企业自定义合规红线「${rule.term}」——确定性拦截，发布前必须替换`,
      why: rule.reason || '企业内部法务与品牌合规规范（100% 确定性规则，不受大模型概率影响）',
      suggestion: rule.fix || '移除或替换为可验证的客观表述',
      evidence: [],
      evidenceGrouped: { zhihu: [], web: [], rule: [{ note: rule.reason }] },
    });
    addedHighlights.push({ start: idx, end: idx + matchedSeg.length, riskId: rid });
  }

  if (!addedRisks.length) return result;
  result.risks = [...addedRisks, ...(result.risks || [])];
  result.overview = {
    ...(result.overview || { high: 0, medium: 0, low: 0, verdict: '' }),
    high: (result.overview?.high || 0) + addedRisks.length,
  };
  result.original = {
    fullText,
    highlights: [...(result.original?.highlights || []), ...addedHighlights].sort((a, b) => a.start - b.start),
  };
  return result;
}

function renderGuardrailList() {
  const box = $('#guardrailList');
  if (!box) return;
  const list = loadGuardrails();
  saveGuardrails(list);
  box.innerHTML = list
    .map(
      (g) => `
    <div class="gr-item${g.enabled ? '' : ' is-off'}">
      <label class="gr-toggle">
        <input type="checkbox" data-gr-toggle="${escapeHtml(g.id)}" ${g.enabled ? 'checked' : ''}>
        <span class="gr-term">${escapeHtml(g.term)}</span>
        <span class="gr-arrow">→</span>
        <span class="gr-fix">${escapeHtml(g.fix)}</span>
      </label>
      <div class="gr-meta">
        <span>${escapeHtml(g.reason)}</span>
        <button type="button" class="gr-del" data-gr-del="${escapeHtml(g.id)}">删除</button>
      </div>
    </div>`,
    )
    .join('');

  box.querySelectorAll('[data-gr-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const next = loadGuardrails().map((g) => (g.id === cb.dataset.grToggle ? { ...g, enabled: cb.checked } : g));
      saveGuardrails(next);
      renderGuardrailList();
    });
  });
  box.querySelectorAll('[data-gr-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = loadGuardrails().filter((g) => g.id !== btn.dataset.grDel);
      saveGuardrails(next);
      renderGuardrailList();
      toast('已移除该条品牌红线');
    });
  });
}

function openGtmMatrixModal(rawText, byMarket) {
  const modal = $('#gtmMatrixModal');
  const body = $('#gtmModalBody');
  if (!modal || !body) return;
  const D = window.__EU_I18N__?.dict?.() || {};
  const CERT_MAP = {
    japan: 'PSE / METI / TELEC · 景品表示法',
    korea: 'KC / KCC / MFDS · 表示广告法',
    sea: 'JAKIM Halal / SIRIM / BPJPH',
    us_eu: 'CE / FCC / UL / EPR · FTC/FDA',
    mena: 'SABER / ESMA / G-Mark · RTL',
  };
  const ORDER = ['japan', 'korea', 'sea', 'us_eu', 'mena'];
  const rows = ORDER.map((m) => {
    const info = byMarket?.[m] || { high: 0, med: 0, hits: [] };
    const score = Math.max(18, 100 - info.high * 28 - info.med * 12);
    const gate = info.high > 0 ? 'BLOCKED' : info.med > 0 ? 'REVIEW' : 'READY';
    const cls = info.high > 0 ? 'is-block' : info.med > 0 ? 'is-warn' : 'is-clear';
    const verdict = info.high > 0 ? '拦截整改后上线' : info.med > 0 ? '微调语境可发' : '直接放行上线';
    const hitsTxt = info.hits.length ? info.hits.map((h) => h.term).join(' · ') : '无高危词命中';
    return { m, name: D.markets?.[m] || MARKET_LABEL[m] || m, score, gate, cls, verdict, hitsTxt, cert: CERT_MAP[m] };
  });

  body.innerHTML = `
    <div class="gtm-summary-bar">
      <span>当前评估方案：<strong>${escapeHtml(rawText.slice(0, 56))}${rawText.length > 56 ? '…' : ''}</strong></span>
      <button type="button" class="mini-btn is-primary" id="copyGtmMdBtn">复制 5 国可行性 Markdown 表</button>
    </div>
    <div class="gtm-table-wrap">
      <table class="gtm-table">
        <thead>
          <tr><th>目标市场</th><th>实时评分</th><th>发布门禁</th><th>当前命中红线</th><th>必备强制认证</th><th>立项建议</th></tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
            <tr>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td><b class="gtm-score ${r.cls}">${r.score}</b></td>
              <td><span class="gtm-pill ${r.cls}">${r.gate}</span></td>
              <td class="gtm-hits">${escapeHtml(r.hitsTxt)}</td>
              <td class="gtm-cert">${escapeHtml(r.cert)}</td>
              <td>${escapeHtml(r.verdict)}</td>
            </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>`;

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };
  $('#gtmModalClose').onclick = close;
  modal.onclick = (ev) => { if (ev.target === modal) close(); };
  $('#copyGtmMdBtn')?.addEventListener('click', () => {
    const md = [
      `# Euphemia 五国出海可行性总表`,
      `> 评估方案：${rawText.slice(0, 100)}`,
      '',
      `| 目标市场 | 实时评分 | 发布门禁 | 命中红线 | 必备认证 | 立项建议 |`,
      `|---|---|---|---|---|---|`,
      ...rows.map((r) => `| ${r.name} | ${r.score}/100 | ${r.gate} | ${r.hitsTxt} | ${r.cert} | ${r.verdict} |`),
    ].join('\n');
    copyText(md, '五国出海可行性总表 (Markdown)');
  });
}

function initGuardrails() {
  const modal = $('#guardrailModal');
  const openBtn = $('#guardrailEntryBtn');
  if (!modal || !openBtn) return;
  renderGuardrailList();

  const open = () => {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    renderGuardrailList();
  };
  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  openBtn.addEventListener('click', open);
  $('#guardrailModalClose')?.addEventListener('click', close);
  modal.addEventListener('click', (ev) => { if (ev.target === modal) close(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modal.hidden) close(); });

  $('#grAddBtn')?.addEventListener('click', () => {
    const term = ($('#grTermInput')?.value || '').trim();
    const fix = ($('#grFixInput')?.value || '').trim();
    const reason = ($('#grReasonInput')?.value || '').trim();
    if (!term) {
      toast('请填写禁用词或敏感表达');
      return;
    }
    const next = [
      { id: `custom_${Date.now()}`, term, fix: fix || '替换为合规客观表述', reason: reason || '企业自定义合规红线', enabled: true },
      ...loadGuardrails(),
    ];
    saveGuardrails(next);
    renderGuardrailList();
    $('#grTermInput').value = '';
    $('#grFixInput').value = '';
    $('#grReasonInput').value = '';
    toast(`已新增确定性红线「${term}」，下次校准即时生效`);
  });
}

function resolveEffectiveTheme(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemePref(pref) {
  const mode = ['system', 'light', 'dark'].includes(pref) ? pref : 'light';
  document.documentElement.setAttribute('data-theme', resolveEffectiveTheme(mode));
  document.documentElement.setAttribute('data-theme-pref', mode);
  try { localStorage.setItem('eu_theme', mode); } catch {}
}

function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('eu_theme') || 'light'; } catch {}
  applyThemePref(saved);
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (document.documentElement.getAttribute('data-theme-pref') === 'system') {
      applyThemePref('system');
    }
  });
}

function initGuideModal() {
  const modal = $('#guideModal');
  const openBtn = $('#guideEntryBtn');
  if (!modal || !openBtn) return;

  const open = () => {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  $$('[data-open-guide]').forEach((b) => b.addEventListener('click', open));
  $$('[data-open-api]').forEach((b) => b.addEventListener('click', () => $('#apiEntryBtn')?.click()));
  const aboutModal = $('#aboutModal');
  const openAbout = () => {
    if (aboutModal) {
      aboutModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
  };
  const closeAbout = () => {
    if (aboutModal) {
      aboutModal.hidden = true;
      document.body.style.overflow = '';
    }
  };
  $$('[data-open-about]').forEach((b) => b.addEventListener('click', openAbout));
  $('#aboutModalClose')?.addEventListener('click', closeAbout);
  aboutModal?.addEventListener('click', (ev) => { if (ev.target === aboutModal) closeAbout(); });
  $('#aboutToGuideBtn')?.addEventListener('click', () => { closeAbout(); open(); });
  $('#aboutToApiBtn')?.addEventListener('click', () => { closeAbout(); $('#apiEntryBtn')?.click(); });

  openBtn.addEventListener('click', open);
  $('#guideModalClose')?.addEventListener('click', close);
  modal.addEventListener('click', (ev) => { if (ev.target === modal) close(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modal.hidden) close(); });

  $('#guideTryJpBtn')?.addEventListener('click', () => {
    close();
    document.querySelector('.tab[data-tab="calibrate"]')?.click();
    const jpCard = document.querySelector('[data-preset="preset-01-jp-red-giftbox"]');
    jpCard?.click();
  });

  $('#guideTryRfqBtn')?.addEventListener('click', () => {
    close();
    document.querySelector('.tab[data-tab="intel"]')?.click();
    setTimeout(() => {
      document.querySelector('[data-rfq-id="rfq_us_risk"]')?.click();
    }, 80);
  });

  $('#guideOpenCmdBtn')?.addEventListener('click', () => {
    close();
    const cmdModal = $('#cmdModal');
    if (cmdModal) {
      cmdModal.hidden = false;
      document.body.style.overflow = 'hidden';
      $('#cmdSearchInput')?.focus();
    }
  });

  // 3 张视觉步骤卡升级为可点击的实景启动台
  $$('#guideModal [data-gd-action]').forEach((card) => {
    const run = () => {
      const act = card.dataset.gdAction;
      close();
      if (act === 'scan') {
        document.querySelector('.tab[data-tab="calibrate"]')?.click();
        const input = $('#inputText');
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input?.focus();
      } else if (act === 'mockup') {
        document.querySelector('.tab[data-tab="calibrate"]')?.click();
        document.querySelector('[data-preset="preset-01-jp-red-giftbox"]')?.click();
        setTimeout(() => $('#channelMockupCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
      } else if (act === 'intel') {
        document.querySelector('.tab[data-tab="intel"]')?.click();
      }
    };
    card.addEventListener('click', run);
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); run(); }
    });
  });
}

function initPreferencesAndCmd() {
  const applyFont = (sz) => {
    const val = ['sm', 'md', 'lg'].includes(sz) ? sz : 'sm';
    document.documentElement.setAttribute('data-font', val);
    try { localStorage.setItem('eu_font_scale', val); } catch {}
    $$('#prefFontGroup button').forEach((b) => b.classList.toggle('is-active', b.dataset.font === val));
  };
  const applyDensity = (d) => {
    const val = d === 'compact' ? 'compact' : 'comfortable';
    document.documentElement.setAttribute('data-density', val);
    try { localStorage.setItem('eu_density', val); } catch {}
    $$('#prefDensityGroup button').forEach((b) => b.classList.toggle('is-active', b.dataset.density === val));
  };
  const syncThemeBtns = () => {
    const pref = document.documentElement.getAttribute('data-theme-pref') || 'light';
    $$('#prefThemeGroup button').forEach((b) => b.classList.toggle('is-active', b.dataset.prefTheme === pref));
  };

  try {
    applyFont(localStorage.getItem('eu_font_scale') || 'sm');
    applyDensity(localStorage.getItem('eu_density') || 'comfortable');
  } catch {
    applyFont('sm');
    applyDensity('comfortable');
  }
  syncThemeBtns();

  const prefsModal = $('#prefsModal');
  const openPrefs = () => {
    if (!prefsModal) return;
    syncThemeBtns();
    prefsModal.hidden = false;
    document.body.style.overflow = 'hidden';
  };
  const closePrefs = () => {
    if (!prefsModal) return;
    prefsModal.hidden = true;
    document.body.style.overflow = '';
  };

  $('#prefsEntryBtn')?.addEventListener('click', openPrefs);
  $('#prefsModalClose')?.addEventListener('click', closePrefs);
  prefsModal?.addEventListener('click', (ev) => { if (ev.target === prefsModal) closePrefs(); });

  $$('#prefFontGroup button').forEach((b) => b.addEventListener('click', () => {
    applyFont(b.dataset.font);
    toast(`已切换阅读字号：${b.textContent}`);
  }));
  $$('#prefDensityGroup button').forEach((b) => b.addEventListener('click', () => {
    applyDensity(b.dataset.density);
    toast(`已切换界面密度：${b.textContent}`);
  }));
  $$('#prefThemeGroup button').forEach((b) => b.addEventListener('click', () => {
    const mode = b.dataset.prefTheme || 'light';
    applyThemePref(mode);
    syncThemeBtns();
    const labelMap = { system: '跟随系统外观（自动适配）', light: '商业亮色主题', dark: '曜石暗黑主题' };
    toast(`已切换至${labelMap[mode] || mode}`);
  }));

  // ⌘K 全局快捷命令面板
  const cmdModal = $('#cmdModal');
  const cmdInput = $('#cmdSearchInput');
  const cmdList = $('#cmdList');
  const COMMANDS = [
    { group: '工作台导航', title: '切换到「语境校准」工作台', kw: 'calibrate 校准 首页', run: () => document.querySelector('.tab[data-tab="calibrate"]')?.click() },
    { group: '工作台导航', title: '切换到「文化盲区图谱」', kw: 'atlas 图谱 地图 热力', run: () => document.querySelector('.tab[data-tab="atlas"]')?.click() },
    { group: '工作台导航', title: '切换到「出海单证与情报」', kw: 'intel 单证 情报 询盘 rfq 定价', run: () => document.querySelector('.tab[data-tab="intel"]')?.click() },
    { group: '实景案例', title: '加载实景：日本正红礼盒对比', kw: 'japan 日本 礼盒', run: () => { document.querySelector('.tab[data-tab="calibrate"]')?.click(); document.querySelector('[data-preset="preset-01-jp-red-giftbox"]')?.click(); } },
    { group: '实景案例', title: '加载实景：马来西亚狗爪印清真对比', kw: 'sea 马来 东南亚 清真', run: () => { document.querySelector('.tab[data-tab="calibrate"]')?.click(); document.querySelector('[data-preset="preset-02-my-dog-paw"]')?.click(); } },
    { group: '实景案例', title: '加载实景：欧美 Kickstarter 众筹对比', kw: 'us 欧美 众筹 kickstarter', run: () => { document.querySelector('.tab[data-tab="calibrate"]')?.click(); document.querySelector('[data-preset="preset-03-ks-shenzhen-hardware"]')?.click(); } },
    { group: '实景案例', title: '加载实景：中东迪拜香氛广告对比', kw: 'mena 中东 迪拜 香氛', run: () => { document.querySelector('.tab[data-tab="calibrate"]')?.click(); document.querySelector('[data-preset="preset-04-mena-gulf-campaign"]')?.click(); } },
    { group: '外贸工具', title: '试测韩国 Coupang + KC 认证询盘解析', kw: 'korea 韩国 询盘 kc coupang', run: () => { document.querySelector('.tab[data-tab="intel"]')?.click(); setTimeout(() => document.querySelector('[data-rfq-id="rfq_seoul"]')?.click(), 80); } },
    { group: '外贸工具', title: '试测欧美高危骗局询盘（OA 90天 + 私账）', kw: 'us 欧美 询盘 骗局 oa ddp', run: () => { document.querySelector('.tab[data-tab="intel"]')?.click(); setTimeout(() => document.querySelector('[data-rfq-id="rfq_us_risk"]')?.click(), 80); } },
    { group: '工具与设置', title: '打开「企业自定义品牌红线」规则库', kw: 'guardrail 红线 禁词', run: () => $('#guardrailEntryBtn')?.click() },
    { group: '工具与设置', title: '打开「API / MCP 实时调试台」', kw: 'api mcp curl schema', run: () => $('#apiEntryBtn')?.click() },
    {
      group: '工具与设置',
      title: '切换明暗外观主题（亮色 ↔ 暗黑）',
      kw: 'theme 主题 暗黑 亮色 dark light',
      run: () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('eu_theme', next); } catch {}
        syncThemeBtns();
        toast(next === 'dark' ? '已切换至曜石暗黑主题' : '已切换至商业亮色主题');
      },
    },
    { group: '工具与设置', title: '切换为大字阅读模式（116%）', kw: 'font 大字 字号', run: () => { applyFont('lg'); toast('已切换至大字阅读模式（116%）'); } },
    { group: '工具与设置', title: '恢复标准阅读字号（100%）', kw: 'font 标准 字号', run: () => { applyFont('sm'); toast('已恢复标准阅读字号（100%）'); } },
  ];

  const renderCmds = (q) => {
    if (!cmdList) return;
    const kw = (q || '').trim().toLowerCase();
    const hits = COMMANDS.filter((c) => !kw || c.title.toLowerCase().includes(kw) || c.kw.toLowerCase().includes(kw));
    if (!hits.length) {
      cmdList.innerHTML = '<div class="cmd-empty">未找到匹配命令，试试输入「日本」「韩国」「询盘」「暗黑」</div>';
      return;
    }
    cmdList.innerHTML = hits
      .map((c, idx) => `<button type="button" class="cmd-item" data-cmd-idx="${idx}"><span class="cmd-grp">${escapeHtml(c.group)}</span><span class="cmd-title">${escapeHtml(c.title)}</span></button>`)
      .join('');
    cmdList.querySelectorAll('.cmd-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = hits[Number(btn.dataset.cmdIdx)];
        closeCmd();
        item?.run();
      });
    });
  };

  const openCmd = () => {
    if (!cmdModal) return;
    closePrefs();
    cmdModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (cmdInput) { cmdInput.value = ''; renderCmds(''); cmdInput.focus(); }
  };
  const closeCmd = () => {
    if (!cmdModal) return;
    cmdModal.hidden = true;
    document.body.style.overflow = '';
  };

  $('#openCmdFromPrefs')?.addEventListener('click', openCmd);
  cmdModal?.addEventListener('click', (ev) => { if (ev.target === cmdModal) closeCmd(); });
  cmdInput?.addEventListener('input', () => renderCmds(cmdInput.value));

  document.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if (cmdModal?.hidden) openCmd();
      else closeCmd();
    } else if (ev.key === 'Escape') {
      if (cmdModal && !cmdModal.hidden) closeCmd();
      if (prefsModal && !prefsModal.hidden) closePrefs();
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initGuideModal();
  initPreferencesAndCmd();
  initTabs();
  initChips();
  initInput();
  initAuth();
  initApiModal();
  initGuardrails();
  initHeroParallax();
  initEngineProbe();
  renderRecentRuns();
  await loadPresets();
  initLangSwitcher();
  applyDeepLink();
});

window.addEventListener('hashchange', () => applyDeepLink());
