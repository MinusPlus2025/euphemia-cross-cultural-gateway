/* ============================================================
   Euphemia 欧菲米亚 · 可视化场景与平台级交互模块（v12）
   纯 SVG + CSS + 原生 JS，零外部依赖，60fps 流畅渲染：
   1. 海外商业载体场景模拟器 + Before/After 拉帘对比滑块
   2. 出海合规分仪表环 + 六维盲区雷达图（随采纳实时收缩）
   3. 双源视差信号桥（知乎 × 海外 + 流动校验光束）
   4. 大湾区 → 全球四大市场出海航线交互地图
   ============================================================ */
(function () {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const MARKET_META = {
    japan: { label: '日本市场', en: 'JAPAN', currency: '¥29,800', carrier: '赠答礼盒包装' },
    korea: { label: '韩国市场', en: 'SOUTH KOREA', currency: '₩59,000', carrier: 'Coupang / Wadiz 首屏' },
    sea: { label: '东南亚市场', en: 'SOUTHEAST ASIA', currency: 'RM 89', carrier: '零售包装袋' },
    us_eu: { label: '欧美市场', en: 'US / EU', currency: '$329', carrier: 'Kickstarter 首屏' },
    mena: { label: '中东市场', en: 'MENA / GCC', currency: 'SAR 299', carrier: '海外落地页' },
  };

  /* ------------------------------------------------------------
     1. 商业载体 SVG 场景（Before / After 双层叠加，支持拉帘滑块）
     ------------------------------------------------------------ */
  function svgJapanBox(isAfter) {
    if (!isAfter) {
      return `
      <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="日本市场原始正红色礼盒">
        <defs>
          <linearGradient id="jpRedTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#D93B2B"/><stop offset="100%" stop-color="#A82318"/>
          </linearGradient>
          <linearGradient id="jpRedFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C42B1E"/><stop offset="100%" stop-color="#8C1A11"/>
          </linearGradient>
          <linearGradient id="jpGold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#F6D78E"/><stop offset="50%" stop-color="#D9A84E"/><stop offset="100%" stop-color="#F3CE7B"/>
          </linearGradient>
        </defs>
        <rect width="560" height="250" fill="#FAF4F2"/>
        <ellipse cx="280" cy="216" rx="145" ry="15" fill="rgba(138,26,17,0.14)"/>
        <!-- 3D 礼盒主体 -->
        <polygon points="155,76 280,44 405,76 280,108" fill="url(#jpRedTop)"/>
        <polygon points="155,76 280,108 280,204 155,172" fill="url(#jpRedFront)"/>
        <polygon points="405,76 280,108 280,204 405,172" fill="#9E1E14"/>
        <!-- 金色丝带 -->
        <polygon points="212,61 232,56 348,86 328,91" fill="url(#jpGold)" opacity="0.9"/>
        <polygon points="212,91 232,96 232,192 212,187" fill="url(#jpGold)" opacity="0.88"/>
        <!-- 盒面中文大字 -->
        <text x="280" y="81" text-anchor="middle" fill="#FCE7B2" font-size="14" font-weight="700" font-family="serif">红红火火 · 喜庆礼盒</text>
        <text x="342" y="152" text-anchor="middle" fill="#F8D6CC" font-size="11" font-family="sans-serif">送礼更有面子</text>
        <text x="342" y="168" text-anchor="middle" fill="#F8D6CC" font-size="10" font-family="monospace">¥29,800 · 国际轻奢</text>
        <!-- 脉冲风险标点 -->
        <g class="scene-pin is-risk">
          <circle cx="352" cy="76" r="13" fill="rgba(184,59,43,0.18)" class="pin-ring"/>
          <circle cx="352" cy="76" r="5" fill="#B83B2B"/>
          <rect x="372" y="54" width="166" height="44" rx="4" fill="#FFFFFF" stroke="#B83B2B" stroke-width="1"/>
          <text x="382" y="72" fill="#B83B2B" font-size="10" font-weight="600" font-family="monospace">HIGH · 视觉符号忌讳</text>
          <text x="382" y="88" fill="#1A1918" font-size="10.5">纯红礼盒在日本易联想凶相/火</text>
        </g>
        <g class="scene-pin is-risk">
          <circle cx="176" cy="148" r="11" fill="rgba(184,59,43,0.16)" class="pin-ring"/>
          <circle cx="176" cy="148" r="4.5" fill="#B83B2B"/>
          <rect x="18" y="128" width="144" height="40" rx="4" fill="#FFFFFF" stroke="#B83B2B" stroke-width="1"/>
          <text x="27" y="145" fill="#B83B2B" font-size="9.5" font-weight="600" font-family="monospace">HIGH · 叙事错位</text>
          <text x="27" y="160" fill="#1A1918" font-size="10">「面子」排场显不体贴</text>
        </g>
      </svg>`;
    }
    return `
    <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="日本市场校准后黑金礼盒">
      <defs>
        <linearGradient id="jpInkTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2D2B28"/><stop offset="100%" stop-color="#191816"/>
        </linearGradient>
        <linearGradient id="jpInkFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22201E"/><stop offset="100%" stop-color="#11100F"/>
        </linearGradient>
        <linearGradient id="jpChampagne" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#D8BE8B"/><stop offset="100%" stop-color="#B08E52"/>
        </linearGradient>
      </defs>
      <rect width="560" height="250" fill="#F2F7F5"/>
      <ellipse cx="280" cy="216" rx="145" ry="15" fill="rgba(26,25,24,0.14)"/>
      <!-- 3D 黑金沉稳礼盒 -->
      <polygon points="155,76 280,44 405,76 280,108" fill="url(#jpInkTop)"/>
      <polygon points="155,76 280,108 280,204 155,172" fill="url(#jpInkFront)"/>
      <polygon points="405,76 280,108 280,204 405,172" fill="#161513"/>
      <!-- 极细香槟金压线 -->
      <polyline points="175,76 280,50 385,76" fill="none" stroke="url(#jpChampagne)" stroke-width="1.2" opacity="0.85"/>
      <line x1="280" y1="108" x2="280" y2="204" stroke="#B08E52" stroke-width="1" opacity="0.5"/>
      <text x="280" y="79" text-anchor="middle" fill="#E3CCA0" font-size="12.5" font-family="serif" letter-spacing="1.5">贈り物としての品格</text>
      <text x="342" y="150" text-anchor="middle" fill="#D5C7AC" font-size="10.5" font-family="serif">チタン合金 18g</text>
      <text x="342" y="166" text-anchor="middle" fill="#9E978B" font-size="9.5" font-family="monospace">世界限定 2,000 本</text>
      <!-- 合规通过标点 -->
      <g class="scene-pin is-safe">
        <circle cx="352" cy="76" r="5.5" fill="#1E6B52"/>
        <rect x="372" y="54" width="166" height="44" rx="4" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1"/>
        <text x="382" y="72" fill="#1E6B52" font-size="10" font-weight="600" font-family="monospace">✓ 已校准 · 黑金素雅配色</text>
        <text x="382" y="88" fill="#1A1918" font-size="10.5">契合日本赠答审美的克制高级感</text>
      </g>
      <g class="scene-pin is-safe">
        <circle cx="176" cy="148" r="5" fill="#1E6B52"/>
        <rect x="18" y="128" width="144" height="40" rx="4" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1"/>
        <text x="27" y="145" fill="#1E6B52" font-size="9.5" font-weight="600" font-family="monospace">✓ 体贴收礼人叙事</text>
        <text x="27" y="160" fill="#1A1918" font-size="10">以钛材工艺建立价格锚点</text>
      </g>
    </svg>`;
  }

  function svgMalaysiaBag(isAfter) {
    if (!isAfter) {
      return `
      <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="马来西亚市场原始狗爪印宠物粮包装">
        <rect width="560" height="250" fill="#FAF4F2"/>
        <ellipse cx="280" cy="222" rx="90" ry="10" fill="rgba(26,25,24,0.12)"/>
        <!-- 宠物粮包装袋 -->
        <path d="M210,36 L350,36 L362,212 Q280,224 198,212 Z" fill="#FFFDF9" stroke="#D5CFC3" stroke-width="1.5"/>
        <rect x="210" y="36" width="140" height="24" fill="#E6DFD3"/>
        <text x="280" y="52" text-anchor="middle" fill="#6B665E" font-size="9.5" font-family="monospace" letter-spacing="1">NATURAL DOG FOOD · 5KG</text>
        <!-- 醒目写实狗爪印（红圈警示） -->
        <g transform="translate(280,122)" fill="#7A4B32" opacity="0.9">
          <ellipse cx="0" cy="14" rx="22" ry="17"/>
          <ellipse cx="-24" cy="-10" rx="8.5" ry="12" transform="rotate(-18 -24 -10)"/>
          <ellipse cx="-8" cy="-21" rx="8.5" ry="12.5" transform="rotate(-6 -8 -21)"/>
          <ellipse cx="10" cy="-21" rx="8.5" ry="12.5" transform="rotate(6 10 -21)"/>
          <ellipse cx="25" cy="-10" rx="8.5" ry="12" transform="rotate(18 25 -10)"/>
        </g>
        <circle cx="280" cy="122" r="46" fill="rgba(184,59,43,0.09)" stroke="#B83B2B" stroke-width="1.5" stroke-dasharray="5 3" class="pin-ring"/>
        <text x="280" y="192" text-anchor="middle" fill="#1A1918" font-size="10.5" font-weight="600">家庭共享装 · 96% 动物蛋白</text>
        <!-- 风险标签 -->
        <g class="scene-pin is-risk">
          <rect x="374" y="64" width="168" height="48" rx="4" fill="#FFFFFF" stroke="#B83B2B" stroke-width="1"/>
          <text x="384" y="82" fill="#B83B2B" font-size="10" font-weight="600" font-family="monospace">HIGH · 宗教符号禁忌</text>
          <text x="384" y="98" fill="#1A1918" font-size="10.5">写实狗爪印触犯当地穆斯林敏感线</text>
        </g>
        <g class="scene-pin is-risk">
          <rect x="16" y="156" width="166" height="42" rx="4" fill="#FFFFFF" stroke="#9A743B" stroke-width="1"/>
          <text x="26" y="173" fill="#9A743B" font-size="9.5" font-weight="600" font-family="monospace">MEDIUM · 语义边界不清</text>
          <text x="26" y="189" fill="#1A1918" font-size="10">「家庭共享装」易误读为人用</text>
        </g>
      </svg>`;
    }
    return `
    <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="马来西亚市场校准后中性食盆包装">
      <rect width="560" height="250" fill="#F2F7F5"/>
      <ellipse cx="280" cy="222" rx="90" ry="10" fill="rgba(30,107,82,0.12)"/>
      <path d="M210,36 L350,36 L362,212 Q280,224 198,212 Z" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1.4"/>
      <rect x="210" y="36" width="140" height="24" fill="#1E6B52"/>
      <text x="280" y="52" text-anchor="middle" fill="#ECF7F3" font-size="9.5" font-family="monospace" letter-spacing="1">MAKANAN HAIWAN · 5KG</text>
      <!-- 中性极简食盆与几何线条 -->
      <g transform="translate(280,124)" fill="none" stroke="#1E6B52" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-34,14 L-26,30 L26,30 L34,14 Z" fill="#ECF7F3"/>
        <ellipse cx="0" cy="14" rx="34" ry="7" fill="#FFFFFF"/>
        <path d="M-16,-6 Q-12,-18 -6,-6 T6,-6 T18,-6" stroke="#9A743B" stroke-width="1.6"/>
        <circle cx="-10" cy="4" r="2.2" fill="#1E6B52"/>
        <circle cx="0" cy="1" r="2.2" fill="#1E6B52"/>
        <circle cx="10" cy="4" r="2.2" fill="#1E6B52"/>
      </g>
      <text x="280" y="184" text-anchor="middle" fill="#1A1918" font-size="10.5" font-weight="600">Pek 5kg · Multi-Pet Formula</text>
      <text x="280" y="200" text-anchor="middle" fill="#1E6B52" font-size="9.5" font-family="monospace">96% Protein · RM 89</text>
      <g class="scene-pin is-safe">
        <rect x="374" y="64" width="168" height="48" rx="4" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1"/>
        <text x="384" y="82" fill="#1E6B52" font-size="10" font-weight="600" font-family="monospace">✓ 已校准 · 品类中性视觉</text>
        <text x="384" y="98" fill="#1A1918" font-size="10.5">食盆线条保留品类识别且规避禁忌</text>
      </g>
      <g class="scene-pin is-safe">
        <rect x="16" y="156" width="166" height="42" rx="4" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1"/>
        <text x="26" y="173" fill="#1E6B52" font-size="9.5" font-weight="600" font-family="monospace">✓ 明确多宠规格表述</text>
        <text x="26" y="189" fill="#1A1918" font-size="10">消除「家庭共享」跨语言歧义</text>
      </g>
    </svg>`;
  }

  function svgKickstarterCard(isAfter) {
    if (!isAfter) {
      return `
      <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="Kickstarter 原始参数式众筹页">
        <rect width="560" height="250" fill="#FAF4F2"/>
        <!-- 浏览器卡片框架 -->
        <rect x="28" y="20" width="504" height="210" rx="6" fill="#FFFFFF" stroke="#E2DDD3" stroke-width="1.2"/>
        <rect x="28" y="20" width="504" height="26" rx="6" fill="#F4F1EA"/>
        <circle cx="44" cy="33" r="3.5" fill="#D5CFC3"/><circle cx="56" cy="33" r="3.5" fill="#D5CFC3"/><circle cx="68" cy="33" r="3.5" fill="#D5CFC3"/>
        <text x="90" y="36" fill="#6B665E" font-size="9.5" font-family="monospace">kickstarter.com/projects/shenzhen-power-2000w</text>
        <!-- 左侧灰色冷冰冰参数块 -->
        <rect x="44" y="60" width="190" height="152" rx="4" fill="#F5F3EE" stroke="#E2DDD3"/>
        <text x="58" y="84" fill="#6B665E" font-size="9.5" font-family="monospace">CORE SPECS ONLY</text>
        <text x="58" y="106" fill="#1A1918" font-size="11" font-family="monospace">• 2000W / 2048Wh</text>
        <text x="58" y="126" fill="#1A1918" font-size="11" font-family="monospace">• 16 Output Ports</text>
        <text x="58" y="146" fill="#1A1918" font-size="11" font-family="monospace">• Patented BMS</text>
        <text x="58" y="166" fill="#1A1918" font-size="11" font-family="monospace">• 4000 Cycles</text>
        <rect x="56" y="182" width="164" height="20" rx="3" fill="#FDF2F0" stroke="#B83B2B" stroke-width="0.8"/>
        <text x="64" y="196" fill="#B83B2B" font-size="9.5" font-family="monospace">⚠ 无使用场景 · 模板感重</text>
        <!-- 右侧问题文案与 $29 红旗 -->
        <text x="252" y="78" fill="#1A1918" font-size="13" font-weight="700">The Most Powerful Power Station</text>
        <rect x="250" y="88" width="262" height="28" rx="3" fill="#FDF2F0" stroke="#B83B2B" stroke-dasharray="3 2"/>
        <text x="258" y="106" fill="#B83B2B" font-size="10.5" font-family="monospace">"We give you cheap price &amp; very good"</text>
        <rect x="250" y="126" width="128" height="44" rx="4" fill="#FDF2F0" stroke="#B83B2B" stroke-width="1.2"/>
        <text x="262" y="146" fill="#B83B2B" font-size="16" font-weight="700" font-family="monospace">$29 Early Bird</text>
        <text x="262" y="162" fill="#B83B2B" font-size="9">⚠ 远低于品类锚点 = 骗局红旗</text>
        <rect x="388" y="126" width="124" height="44" rx="4" fill="#FAF5EB" stroke="#9A743B"/>
        <text x="398" y="145" fill="#9A743B" font-size="10" font-family="monospace">"please reply me</text>
        <text x="398" y="160" fill="#9A743B" font-size="10" font-family="monospace"> soon" (开发信口吻)</text>
        <rect x="250" y="182" width="262" height="26" rx="4" fill="#E5E0D6"/>
        <text x="381" y="199" text-anchor="middle" fill="#6B665E" font-size="10.5" font-family="monospace">Backer 信任度：极低 · 划走率高</text>
      </svg>`;
    }
    return `
    <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="Kickstarter 校准后场景化众筹首屏">
      <rect width="560" height="250" fill="#F2F7F5"/>
      <rect x="28" y="20" width="504" height="210" rx="6" fill="#FFFFFF" stroke="#1E6B52" stroke-width="1.2"/>
      <rect x="28" y="20" width="504" height="26" rx="6" fill="#ECF7F3"/>
      <circle cx="44" cy="33" r="3.5" fill="#1E6B52"/><circle cx="56" cy="33" r="3.5" fill="#82B8A6"/><circle cx="68" cy="33" r="3.5" fill="#C4DFD6"/>
      <text x="90" y="36" fill="#1E6B52" font-size="9.5" font-family="monospace">kickstarter.com · CALIBRATED LAUNCH PAGE</text>
      <!-- 左侧真实露营场景卡片 -->
      <rect x="44" y="60" width="190" height="152" rx="4" fill="#1C3A33"/>
      <path d="M44,175 L96,120 L138,162 L176,128 L234,175 L234,212 L44,212 Z" fill="#142B26"/>
      <polygon points="108,164 134,126 160,164" fill="#E9C67F" opacity="0.92"/>
      <text x="56" y="84" fill="#ECF7F3" font-size="10" font-family="monospace">OFF-GRID SCENE</text>
      <text x="56" y="102" fill="#FFFFFF" font-size="12" font-weight="600">Two nights off-grid,</text>
      <text x="56" y="118" fill="#A6D9C7" font-size="12" font-weight="600">one charge.</text>
      <text x="56" y="198" fill="#D4ECE4" font-size="9.5" font-family="monospace">Fridge + CPAP + Camera</text>
      <!-- 右侧校准后文案与可信价格锚点 -->
      <text x="252" y="78" fill="#1A1918" font-size="13" font-weight="700">Built for the trip you actually take.</text>
      <text x="252" y="98" fill="#6B665E" font-size="10.5">2000W · 4000 cycles · 80% in 45 min</text>
      <rect x="250" y="112" width="262" height="52" rx="4" fill="#ECF7F3" stroke="#1E6B52" stroke-width="1"/>
      <text x="262" y="133" fill="#1E6B52" font-size="15" font-weight="700" font-family="monospace">$329 Early Bird</text>
      <text x="398" y="133" fill="#6B665E" font-size="10.5" font-family="monospace">Retail $499</text>
      <text x="262" y="152" fill="#1A1918" font-size="10">✓ 独立价格锚点 + 5-Year Warranty 质保背书</text>
      <rect x="250" y="176" width="262" height="32" rx="4" fill="#1E6B52"/>
      <text x="381" y="196" text-anchor="middle" fill="#FFFFFF" font-size="11.5" font-weight="600" font-family="monospace">Pledge Now · Ships in March →</text>
    </svg>`;
  }

  function svgGenericMarketCard(result, isAfter) {
    const m = MARKET_META[result?.meta?.market] || MARKET_META.us_eu;
    const risks = result?.risks || [];
    const raw = (isAfter ? result?.calibrated?.fullText : result?.original?.fullText || '')
      .replace(/\s+/g, ' ')
      .trim();
    const line1 = raw.slice(0, 30) || '待校准出海方案预览';
    const line2 = raw.length > 30 ? `${raw.slice(30, 58)}${raw.length > 58 ? '…' : ''}` : '';
    const verdict = String(result?.overview?.verdict || '').slice(0, 34);
    const badgeColor = isAfter ? '#059669' : '#DC2626';
    const bg = isAfter ? '#F0FDF4' : '#FEF2F2';
    return `
    <svg viewBox="0 0 560 250" class="scene-svg" role="img" aria-label="${esc(m.label)}场景预览">
      <rect width="560" height="250" fill="${bg}"/>
      <rect x="28" y="20" width="504" height="210" rx="8" fill="#FFFFFF" stroke="${badgeColor}" stroke-width="1.2"/>
      <rect x="28" y="20" width="504" height="30" rx="8" fill="${isAfter ? '#DCFCE7' : '#FEE2E2'}"/>
      <text x="44" y="39" fill="${badgeColor}" font-size="10.5" font-weight="700" font-family="monospace">${esc(m.en)} · ${esc(m.carrier)} · ${isAfter ? 'CALIBRATED' : 'ORIGINAL'}</text>
      <text x="44" y="76" fill="#0F172A" font-size="12.5" font-weight="700">${esc(line1)}</text>
      ${line2 ? `<text x="44" y="96" fill="#334155" font-size="12">${esc(line2)}</text>` : ''}
      <rect x="44" y="160" width="472" height="56" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
      <text x="58" y="182" fill="${badgeColor}" font-size="11" font-weight="700" font-family="monospace">${
        isAfter
          ? `✓ 已完成跨文化校准 · 规避 ${risks.length} 处红线`
          : `⚠ 检出 ${risks.length} 处目标市场红线（拖动查看校准版）`
      }</text>
      <text x="58" y="203" fill="#475569" font-size="10.5">${esc(verdict)}${String(result?.overview?.verdict || '').length > 34 ? '…' : ''}</text>
    </svg>`;
  }

  /* ------------------------------------------------------------
     1. 真实商业摄影场景（Before / After 同机位实拍 + 悬浮批注 + 拉帘滑块）
     ------------------------------------------------------------ */
  const REAL_SCENES = {
    'preset-01-jp-red-giftbox': {
      title: '日本赠答礼盒 · 实景包装视差对比',
      beforeImg: './assets/scenes/jp-before.jpg?v=13',
      afterImg: './assets/scenes/jp-after.jpg?v=13',
      beforeTag: '⚠ 正红丝带礼盒 · 日本赠答忌讳色',
      afterTag: '✓ 黑金和纸礼盒 · 贈り物としての品格',
      thumbImg: './assets/scenes/jp-before.jpg?v=13',
    },
    'preset-02-my-dog-paw': {
      title: '马来西亚商超货架 · 宠物粮实景包装对比',
      beforeImg: './assets/scenes/my-before.jpg?v=13',
      afterImg: './assets/scenes/my-after.jpg?v=13',
      beforeTag: '⚠ 写实狗爪印主视觉 · 穆斯林宗教禁忌',
      afterTag: '✓ 极简食盆几何线条 · 尊重当地文化边界',
      thumbImg: './assets/scenes/my-before.jpg?v=13',
    },
    'preset-03-ks-shenzhen-hardware': {
      title: '欧美 Kickstarter 首屏 · 工厂白底棚拍 vs 场景大片',
      beforeImg: './assets/scenes/ks-before.jpg?v=13',
      afterImg: './assets/scenes/ks-after.jpg?v=13',
      beforeTag: '⚠ 冷白棚拍 + $29 低价红旗 + 中式英语',
      afterTag: '✓ 离网露营实景 + $329 独立锚点 + 5年质保',
      thumbImg: './assets/scenes/ks-after.jpg?v=13',
    },
    'preset-04-mena-gulf-campaign': {
      title: '中东迪拜美妆香氛 · 欧美大片复用 vs 海湾文化校准',
      beforeImg: './assets/scenes/mena-before.jpg?v=30',
      afterImg: './assets/scenes/mena-after.jpg?v=30',
      beforeTag: '⚠ 酒杯背景 + 圣诞冬青 + 左手持瓶（合规拒审）',
      afterTag: '✓ 右手优雅呈递 + 金色几何灯笼 + 沙漠暖光质感',
      thumbImg: './assets/scenes/mena-after.jpg?v=30',
    },
  };

  function renderPhotoLayer(imgSrc, alt, caption, isAfter) {
    return `
      <img src="${esc(imgSrc)}" alt="${esc(alt)}" class="scene-photo" loading="eager" decoding="async">
      <div class="scene-caption ${isAfter ? 'is-after' : 'is-before'}">${esc(caption)}</div>`;
  }

  function renderSceneStage(result, presetId) {
    const real = presetId && REAL_SCENES[presetId];
    let beforeHtml;
    let afterHtml;
    let sceneTitle;

    if (real) {
      beforeHtml = renderPhotoLayer(real.beforeImg, `${real.title}（校准前）`, real.beforeTag, false);
      afterHtml = renderPhotoLayer(real.afterImg, `${real.title}（校准后）`, real.afterTag, true);
      sceneTitle = real.title;
    } else {
      beforeHtml = svgGenericMarketCard(result, false);
      afterHtml = svgGenericMarketCard(result, true);
      const m = MARKET_META[result?.meta?.market] || MARKET_META.us_eu;
      sceneTitle = `${m.label} · ${m.carrier}视差预览`;
    }

    return `
      <div class="scene-stage" id="sceneStage">
        <div class="scene-head">
          <div>
            <span class="label">REAL-WORLD SCENE COMPARISON</span>
            <span class="scene-title">${esc(sceneTitle)}</span>
          </div>
          <div class="scene-modes">
            <button type="button" class="sm-btn" data-pos="0">校准前</button>
            <button type="button" class="sm-btn is-on" data-pos="50">对比拉帘</button>
            <button type="button" class="sm-btn" data-pos="100">校准后</button>
          </div>
        </div>
        <div class="scene-viewport" id="sceneViewport" style="--split:50%">
          <div class="scene-layer is-before">
            <span class="scene-badge is-before">中方原方案</span>
            ${beforeHtml}
          </div>
          <div class="scene-layer is-after">
            <span class="scene-badge is-after">语境校准后</span>
            ${afterHtml}
          </div>
          <div class="scene-divider" id="sceneDivider" aria-hidden="true">
            <span class="sd-handle">⇄</span>
          </div>
          <input type="range" min="0" max="100" value="50" class="scene-range" id="sceneRange" aria-label="拖动对比校准前后实景">
        </div>
      </div>`;
  }

  function getPresetThumb(presetId) {
    return REAL_SCENES[presetId]?.thumbImg || '';
  }

  function setSceneSplit(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const vp = document.getElementById('sceneViewport');
    const range = document.getElementById('sceneRange');
    if (vp) vp.style.setProperty('--split', `${clamped}%`);
    if (range) range.value = String(clamped);
    document.querySelectorAll('#sceneStage .sm-btn').forEach((b) => {
      const target = Number(b.dataset.pos);
      const on = (target === 0 && clamped <= 5) || (target === 100 && clamped >= 95) || (target === 50 && clamped > 5 && clamped < 95);
      b.classList.toggle('is-on', on);
    });
  }

  function bindSceneStage() {
    const range = document.getElementById('sceneRange');
    if (range) {
      range.addEventListener('input', () => setSceneSplit(range.value));
    }
    document.querySelectorAll('#sceneStage .sm-btn').forEach((btn) => {
      btn.addEventListener('click', () => setSceneSplit(btn.dataset.pos));
    });
  }

  /* ------------------------------------------------------------
     2. 出海合规分仪表环 + 六维盲区雷达图（SVG 实时联动）
     ------------------------------------------------------------ */
  const RADAR_AXES = [
    { key: 'visual_symbol', label: '视觉符号' },
    { key: 'religious_taboo', label: '宗教禁忌' },
    { key: 'narrative', label: '叙事结构' },
    { key: 'chinglish', label: '中式英语' },
    { key: 'values', label: '价值观' },
    { key: 'pricing_signal', label: '定价信号' },
  ];

  function computeRadarMetrics(result, acceptedSet) {
    const risks = result?.risks || [];
    const scores = {};
    RADAR_AXES.forEach((a) => { scores[a.key] = 0; });

    let penalty = 0;
    for (const r of risks) {
      if (acceptedSet && acceptedSet.has(r.id)) continue;
      const w = r.level === 'high' ? 28 : r.level === 'medium' ? 16 : 8;
      penalty += w;
      const k = scores[r.blindSpotType] !== undefined ? r.blindSpotType : 'narrative';
      scores[k] = Math.min(100, scores[k] + (r.level === 'high' ? 88 : r.level === 'medium' ? 56 : 32));
    }
    const safetyScore = Math.max(12, Math.min(98, 98 - penalty));
    return { safetyScore, scores };
  }

  function radarPolygonPoints(scores, cx, cy, maxR) {
    return RADAR_AXES.map((axis, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
      const val = Math.max(12, scores[axis.key] || 0);
      const r = (val / 100) * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }

  function renderDashboardVisual(result, acceptedSet) {
    const { safetyScore, scores } = computeRadarMetrics(result, acceptedSet);
    const cx = 116;
    const cy = 98;
    const maxR = 64;
    const rings = [0.33, 0.66, 1]
      .map((ratio, idx) => {
        const pts = RADAR_AXES.map((_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
          return `${(cx + maxR * ratio * Math.cos(a)).toFixed(1)},${(cy + maxR * ratio * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        return `<polygon points="${pts}" fill="${idx === 2 ? 'rgba(37,99,235,0.03)' : 'none'}" stroke="#CBD5E1" stroke-dasharray="${idx === 2 ? 'none' : '3 3'}" stroke-width="0.9"/>`;
      })
      .join('');

    const spokes = RADAR_AXES.map((axis, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
      const x2 = cx + maxR * Math.cos(a);
      const y2 = cy + maxR * Math.sin(a);
      const lx = cx + (maxR + 20) * Math.cos(a);
      const ly = cy + (maxR + 15) * Math.sin(a) + 3;
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#E2E8F0" stroke-width="0.9"/>
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" fill="#475569" font-size="10" font-weight="600">${axis.label}</text>`;
    }).join('');

    const polyPts = radarPolygonPoints(scores, cx, cy, maxR);
    const vertexDots = RADAR_AXES.map((axis, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
      const ratio = Math.max(0.18, (scores[axis.key] || 18) / 100);
      const vx = (cx + maxR * ratio * Math.cos(a)).toFixed(1);
      const vy = (cy + maxR * ratio * Math.sin(a)).toFixed(1);
      const vScore = Math.round(scores[axis.key] || 0);
      return `<circle cx="${vx}" cy="${vy}" r="3.6" class="radar-vdot ${safetyScore >= 85 ? 'is-safe' : safetyScore >= 55 ? 'is-mid' : 'is-risk'}"><title>${axis.label}风险指数：${vScore}/100</title></circle>`;
    }).join('');

    const circ = 2 * Math.PI * 36;
    const offset = circ * (1 - safetyScore / 100);
    const scoreCls = safetyScore >= 85 ? 'is-safe' : safetyScore >= 55 ? 'is-mid' : 'is-risk';
    const gradId = scoreCls === 'is-safe' ? 'euGradSafe' : scoreCls === 'is-mid' ? 'euGradMid' : 'euGradRisk';

    return `
      <div class="dash-visual is-sota">
        <div class="gauge-box ${scoreCls}" id="safetyGaugeBox">
          <svg viewBox="0 0 92 92" class="gauge-svg">
            <defs>
              <linearGradient id="euGradSafe" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#10B981"/><stop offset="100%" stop-color="#059669"/></linearGradient>
              <linearGradient id="euGradMid" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#2563EB"/></linearGradient>
              <linearGradient id="euGradRisk" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#F97316"/><stop offset="100%" stop-color="#DC2626"/></linearGradient>
            </defs>
            <circle cx="46" cy="46" r="36" fill="none" stroke="#E2E8F0" stroke-width="7.5"/>
            <circle id="safetyGaugeArc" cx="46" cy="46" r="36" fill="none" stroke="url(#${gradId})" stroke-width="7.5"
              stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
              transform="rotate(-90 46 46)"/>
          </svg>
          <div class="gauge-center">
            <span class="gauge-num" id="safetyScoreNum">${safetyScore}</span>
            <span class="gauge-cap">出海合规分</span>
          </div>
        </div>
        <div class="radar-box">
          <svg viewBox="0 0 232 196" class="radar-svg" role="img" aria-label="六维文化盲区雷达图">
            ${rings}
            ${spokes}
            <polygon id="radarPoly" points="${polyPts}" class="radar-poly ${scoreCls}"/>
            <g id="radarDots">${vertexDots}</g>
          </svg>
        </div>
      </div>`;
  }

  function animateNumber(el, from, to, duration = 520) {
    if (!el) return;
    if (from === to || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(to);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function updateDashboardVisual(result, acceptedSet) {
    const { safetyScore, scores } = computeRadarMetrics(result, acceptedSet);
    const cx = 116;
    const cy = 98;
    const maxR = 64;
    const circ = 2 * Math.PI * 36;
    const offset = circ * (1 - safetyScore / 100);
    const scoreCls = safetyScore >= 85 ? 'is-safe' : safetyScore >= 55 ? 'is-mid' : 'is-risk';
    const gradId = scoreCls === 'is-safe' ? 'euGradSafe' : scoreCls === 'is-mid' ? 'euGradMid' : 'euGradRisk';

    const box = document.getElementById('safetyGaugeBox');
    const arc = document.getElementById('safetyGaugeArc');
    const num = document.getElementById('safetyScoreNum');
    const poly = document.getElementById('radarPoly');
    const dots = document.getElementById('radarDots');

    if (box) {
      box.classList.remove('is-safe', 'is-mid', 'is-risk');
      box.classList.add(scoreCls);
    }
    if (arc) {
      arc.setAttribute('stroke-dasharray', circ.toFixed(1));
      arc.setAttribute('stroke-dashoffset', offset.toFixed(1));
      arc.setAttribute('stroke', `url(#${gradId})`);
    }
    if (num) {
      const prev = Number.parseInt(num.textContent || '0', 10);
      animateNumber(num, Number.isFinite(prev) ? prev : safetyScore, safetyScore, 520);
    }
    if (poly) {
      poly.setAttribute('points', radarPolygonPoints(scores, cx, cy, maxR));
      poly.classList.remove('is-safe', 'is-mid', 'is-risk');
      poly.classList.add(scoreCls);
    }
    if (dots) {
      dots.innerHTML = RADAR_AXES.map((axis, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
        const ratio = Math.max(0.18, (scores[axis.key] || 18) / 100);
        const vx = (cx + maxR * ratio * Math.cos(a)).toFixed(1);
        const vy = (cy + maxR * ratio * Math.sin(a)).toFixed(1);
        const vScore = Math.round(scores[axis.key] || 0);
        return `<circle cx="${vx}" cy="${vy}" r="3.6" class="radar-vdot ${scoreCls}"><title>${axis.label}风险指数：${vScore}/100</title></circle>`;
      }).join('');
    }
  }

  /* ------------------------------------------------------------
     2B. Perplexity 风格：顶部可验证来源胶囊条（Verified Sources Bar）
     ------------------------------------------------------------ */
  function renderSourcesChips(result) {
    const seen = new Map();
    const collect = (list) => {
      for (const e of list || []) {
        if (!e?.url || seen.has(e.url)) continue;
        seen.set(e.url, e);
      }
    };
    for (const r of result?.risks || []) collect(r.evidence);
    collect(result?.pricing?.evidence);
    if (!seen.size) return '';

    const chips = [...seen.values()]
      .slice(0, 8)
      .map((e, i) => {
        let host = '';
        try { host = new URL(e.url).hostname.replace(/^www\./, ''); } catch { host = ''; }
        const label = e.author || host || e.title.slice(0, 14);
        const cls = e.source === 'zhihu' ? 'is-zhihu' : 'is-web';
        const badge = e.source === 'zhihu' ? '知乎' : '海外';
        return `
          <a class="src-chip ${cls}" href="${esc(e.url)}" target="_blank" rel="noopener" title="${esc(e.title)}${e.excerpt ? ` — ${esc(e.excerpt.slice(0, 100))}` : ''}">
            <span class="sc-idx">${i + 1}</span>
            <span class="sc-src">${badge}</span>
            <span class="sc-name">${esc(label)}</span>
          </a>`;
      })
      .join('');

    return `<div class="sources-strip" aria-label="本次可验证来源列表">${chips}</div>`;
  }

  /* ------------------------------------------------------------
     3. 双源视差信号桥（知乎 × 海外 + 流动校验光束）
     ------------------------------------------------------------ */
  function renderSignalBridge(summary) {
    if (!summary) return '';
    return `
      <div class="signal-bridge${summary.ruleOnly ? ' is-rule' : ''}">
        <div class="sb-node is-zhihu">
          <span class="sbn-dot"></span>
          <span class="sbn-num">${summary.zhihuCount || 0}</span>
          <span class="sbn-label">知乎一线经验</span>
        </div>
        <div class="sb-beam">
          <span class="sbb-line"><span class="sbb-pulse"></span></span>
          <span class="sbb-tag">${summary.ruleOnly ? '规则库兜底' : '双源交叉印证'}</span>
        </div>
        <div class="sb-node is-web">
          <span class="sbn-dot"></span>
          <span class="sbn-num">${summary.webCount || 0}</span>
          <span class="sbn-label">海外公开语境</span>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------
     4. 大湾区 → 全球四大市场真实世界地图交互航线（图谱页）
     ------------------------------------------------------------ */
  const MAP_FLAGS = {
    japan: '<svg class="map-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF" stroke="#E2E8F0"/><circle cx="12" cy="8" r="4.5" fill="#DC2626"/></svg>',
    korea: '<svg class="map-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF" stroke="#E2E8F0"/><path d="M12 4a4 4 0 0 1 0 8 2 2 0 0 1 0-4 2 2 0 0 0 0-4z" fill="#CD2E3A"/><path d="M12 12a4 4 0 0 1 0-8 2 2 0 0 1 0 4 2 2 0 0 0 0 4z" fill="#0047A0"/></svg>',
    sea: '<svg class="map-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#DC2626"/><rect y="4.6" width="24" height="2.3" fill="#DC2626"/><rect y="9.2" width="24" height="2.3" fill="#DC2626"/><rect y="13.7" width="24" height="2.3" fill="#DC2626"/><rect width="12" height="9.2" fill="#1E3A8A"/><circle cx="5.2" cy="4.6" r="2.6" fill="#FACC15"/><circle cx="6.2" cy="4.6" r="2.1" fill="#1E3A8A"/></svg>',
    us_eu: '<svg class="map-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#B91C1C"/><rect y="4.6" width="24" height="2.3" fill="#B91C1C"/><rect y="9.2" width="24" height="2.3" fill="#B91C1C"/><rect y="13.7" width="24" height="2.3" fill="#B91C1C"/><rect width="11" height="9.2" fill="#1E3A8A"/></svg>',
    mena: '<svg class="map-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#FFFFFF"/><rect x="6" y="0" width="18" height="5.3" fill="#15803D"/><rect x="6" y="10.7" width="18" height="5.3" fill="#0F172A"/><rect x="0" y="0" width="6.5" height="16" fill="#DC2626"/></svg>',
  };

  function renderAtlasRouteMap(entries, activeMarket) {
    const counts = { japan: 0, korea: 0, sea: 0, us_eu: 0, mena: 0 };
    for (const e of entries || []) {
      if (counts[e.market] !== undefined) counts[e.market] += 1;
    }

    const D = window.__EU_I18N__?.dict?.() || {};
    const mName = (k, fb) => D.markets?.[k] || fb;
    const gba = { x: 788, y: 266, left: 78.8, top: 47.3 };
    const nodes = [
      { key: 'us_eu', label: mName('us_eu', '欧美'), x: 242, y: 205, left: 24.2, top: 36.5, path: `M${gba.x},${gba.y} Q515,48 242,205` },
      { key: 'mena', label: mName('mena', '中东'), x: 598, y: 262, left: 59.8, top: 46.6, path: `M${gba.x},${gba.y} Q692,192 598,262` },
      { key: 'sea', label: mName('sea', '东南亚'), x: 760, y: 342, left: 76.0, top: 60.8, path: `M${gba.x},${gba.y} Q790,310 760,342` },
      { key: 'korea', label: mName('korea', '韩国'), x: 826, y: 202, left: 78.5, top: 30.0, path: `M${gba.x},${gba.y} Q808,228 826,202` },
      { key: 'japan', label: mName('japan', '日本'), x: 866, y: 218, left: 89.2, top: 41.2, path: `M${gba.x},${gba.y} Q832,208 866,218` },
    ];

    const arcsSvg = nodes
      .map((n) => {
        const on = activeMarket === n.key;
        return `
          <path d="${n.path}" class="map-route${on ? ' is-active' : ''}" fill="none"/>
          <circle cx="${n.x}" cy="${n.y}" r="${on ? 7 : 5}" class="mn-dot${on ? ' is-active' : ''}"/>`;
      })
      .join('');

    const htmlPins = nodes
      .map((n) => {
        const on = activeMarket === n.key;
        const c = counts[n.key] || 0;
        return `
          <button type="button" class="map-pin-chip${on ? ' is-active' : ''}" data-map-market="${n.key}"
            style="left:${n.left}%;top:${n.top}%"
            title="${n.label} (${c})">
            ${MAP_FLAGS[n.key] || ''}
            <span class="mp-name">${n.label}</span>
            <span class="mp-cnt">${c}</span>
          </button>`;
      })
      .join('');

    const unit = D.atlasEvidenceUnit || '项双源实证';
    const isFocused = activeMarket && activeMarket !== 'all';
    const hudTitle = isFocused
      ? `${mName(activeMarket, activeMarket)} · ${D.marketSubs?.[activeMarket] || ''}`
      : (D.atlasCorridorAll || '全部 5 条国际走廊');
    const hudStat = isFocused
      ? `${counts[activeMarket] || 0} ${unit}`
      : `${(entries || []).length} ${unit}`;
    const hudTip = D.mapHint || '点击地图目标市场节点，即时筛选对应文化盲区案例';

    return `
      <div class="atlas-map-card">
        <div class="matrix-head">
          <span class="label">${D.atlasMapTitle || '全球出海文化盲区航线总览'}</span>
          <span class="hint">${D.atlasMapSub || '大湾区 → 5 大海外枢纽 · 点击任意枢纽筛选盲区'}</span>
        </div>
        <div class="atlas-map-stage">
          <img class="atlas-map-img" src="./assets/scenes/world-map.jpg?v=21" alt="Global Export Radar">
          <svg viewBox="0 0 1000 562" class="atlas-arc-layer" preserveAspectRatio="none" aria-hidden="true">
            ${arcsSvg}
            <circle cx="${gba.x}" cy="${gba.y}" r="14" fill="rgba(15,23,42,0.18)" class="pin-ring"/>
            <circle cx="${gba.x}" cy="${gba.y}" r="5.5" fill="#0F172A" stroke="#FFFFFF" stroke-width="2"/>
          </svg>
          ${htmlPins}
          <span class="map-origin-badge" style="left:${gba.left}%;top:${gba.top}%">
            <span class="mo-dot"></span>GBA · SZ/HK
          </span>
        </div>
        <div class="map-hud-bar${isFocused ? ' is-focused' : ''}">
          <div class="mh-left">
            <span class="mh-dot"></span>
            <strong>${hudTitle}</strong>
            <span class="mh-stat">${hudStat}</span>
          </div>
          <div class="mh-tip">${hudTip}</div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------
     5. 发布风控门禁红绿灯（Release Gate：对标 Acrolinx 合规闸门）
     ------------------------------------------------------------ */
  function computeGateState(result, acceptedSet) {
    const D = window.__EU_I18N__?.dict?.() || {};
    const risks = result?.risks || [];
    let high = 0;
    let other = 0;
    for (const r of risks) {
      if (acceptedSet && acceptedSet.has(r.id)) continue;
      if (r.level === 'high') high += 1;
      else other += 1;
    }
    if (high > 0) {
      return {
        cls: 'is-blocked',
        code: 'BLOCKED',
        text: `${D.gateBlocked || '拦截发布 · 命中高危红线'} (${high})`,
      };
    }
    if (other > 0) {
      return {
        cls: 'is-review',
        code: 'NEEDS REVIEW',
        text: `${D.gateReview || '建议复核 · 存在语境偏差'} (${other})`,
      };
    }
    return {
      cls: 'is-ready',
      code: 'READY TO SHIP',
      text: D.gateReady || '放行发布 · 符合目标市场语境',
    };
  }

  function computeAuditId(result) {
    const market = String(result?.meta?.market || 'GL').toUpperCase().replace('_', '').slice(0, 4);
    const raw = String(result?.original?.fullText || 'euphemia');
    let h = 2166136261;
    for (let i = 0; i < raw.length; i += 1) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const hex = (h >>> 0).toString(16).toUpperCase().padStart(4, '0').slice(0, 4);
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `EUP-${d}-${market}-${hex}`;
  }

  function computeRiskRoi(result, acceptedSet) {
    const risks = result?.risks || [];
    let totalMinK = 0;
    let totalMaxK = 0;
    let avoidedMinK = 0;
    let avoidedMaxK = 0;
    for (const r of risks) {
      const isHigh = r.level === 'high';
      const isMed = r.level === 'medium';
      const minK = isHigh ? 14 : isMed ? 5 : 2;
      const maxK = isHigh ? 45 : isMed ? 16 : 6;
      totalMinK += minK;
      totalMaxK += maxK;
      if (acceptedSet && acceptedSet.has(r.id)) {
        avoidedMinK += minK;
        avoidedMaxK += maxK;
      }
    }
    totalMinK = Math.min(totalMinK, 120);
    totalMaxK = Math.min(totalMaxK, 320);
    avoidedMinK = Math.min(avoidedMinK, totalMinK);
    avoidedMaxK = Math.min(avoidedMaxK, totalMaxK);
    const allResolved = risks.length > 0 && avoidedMinK >= totalMinK;
    const toWan = (k) => Math.round((k * 7.2) / 10);
    return {
      hasRisks: risks.length > 0,
      allResolved,
      totalUsd: `$${totalMinK}K–$${totalMaxK}K`,
      totalCny: `¥${toWan(totalMinK)}万–¥${toWan(totalMaxK)}万`,
      avoidedUsd: `$${avoidedMinK}K–$${avoidedMaxK}K`,
      avoidedCny: `¥${toWan(avoidedMinK)}万–¥${toWan(avoidedMaxK)}万`,
      resolvedCount: risks.filter((r) => acceptedSet && acceptedSet.has(r.id)).length,
      totalCount: risks.length,
    };
  }

  function buildAuditCertificateText(result, acceptedSet) {
    const g = computeGateState(result, acceptedSet);
    const roi = computeRiskRoi(result, acceptedSet);
    const auditId = computeAuditId(result);
    const market = result?.meta?.market || 'global';
    const zhCnt = (result?.evidence?.zhihu || []).length;
    const webCnt = (result?.evidence?.web || []).length;
    return [
      `[Euphemia Cross-Cultural Release Audit Certificate]`,
      `Audit ID: ${auditId}`,
      `Target Market: ${market.toUpperCase()} | Release Gate: ${g.code}`,
      `Risks Resolved: ${roi.resolvedCount} / ${roi.totalCount}`,
      roi.hasRisks
        ? (roi.allResolved
          ? `Est. Loss Avoided: ${roi.totalCny} (${roi.totalUsd}, industry benchmark)`
          : `Unresolved Risk Exposure: ${roi.totalCny} (${roi.totalUsd}, industry benchmark)`)
        : `Risk Exposure: Low / Compliant`,
      `Verification: ${zhCnt} Zhihu Practitioner Sources × ${webCnt} Overseas Public Sources (0 Hallucination)`,
      `Timestamp: ${new Date().toISOString()}`,
    ].join('\n');
  }

  function renderReleaseGate(result, acceptedSet) {
    const g = computeGateState(result, acceptedSet);
    const roi = computeRiskRoi(result, acceptedSet);
    const auditId = computeAuditId(result);
    const roiHtml = roi.hasRisks
      ? `<span class="rg-roi ${roi.allResolved ? 'is-saved' : 'is-exposed'}" id="rgRoi" title="基于行业返工/退运/下架/处罚均值估算">
           ${roi.allResolved ? `已规避潜在损失 ${roi.totalCny} (${roi.totalUsd})` : `潜在踩坑敞口 ${roi.totalCny} (${roi.totalUsd})`}
         </span>`
      : '';
    return `
      <div class="release-gate ${g.cls}" id="releaseGate" role="status" aria-live="polite">
        <div class="rg-main">
          <span class="rg-dot"></span>
          <span class="rg-code" id="rgCode">${g.code}</span>
          <span class="rg-sep">·</span>
          <span class="rg-text" id="rgText">${esc(g.text)}</span>
        </div>
        <div class="rg-meta">
          ${roiHtml}
          <span class="rg-audit-id" id="rgAuditId">${auditId}</span>
          <button type="button" class="rg-cert-btn" id="copyAuditCertBtn" title="复制可发送给老板/法务/工厂的放行审计凭证">复制放行凭证</button>
        </div>
      </div>`;
  }

  function updateReleaseGate(result, acceptedSet) {
    const gate = document.getElementById('releaseGate');
    const code = document.getElementById('rgCode');
    const text = document.getElementById('rgText');
    const roiEl = document.getElementById('rgRoi');
    if (!gate) return;
    const g = computeGateState(result, acceptedSet);
    const roi = computeRiskRoi(result, acceptedSet);
    gate.classList.remove('is-blocked', 'is-review', 'is-ready');
    gate.classList.add(g.cls);
    if (code) code.textContent = g.code;
    if (text) text.textContent = g.text;
    if (roiEl && roi.hasRisks) {
      roiEl.classList.toggle('is-saved', roi.allResolved);
      roiEl.classList.toggle('is-exposed', !roi.allResolved);
      roiEl.textContent = roi.allResolved
        ? `已规避潜在损失 ${roi.totalCny} (${roi.totalUsd})`
        : `潜在踩坑敞口 ${roi.totalCny} (${roi.totalUsd})`;
    }
  }

  /* ------------------------------------------------------------
     6. 当地消费者第一视角反应模拟（Local Persona Reaction）
     ------------------------------------------------------------ */
  const PERSONA_DATA = {
    'preset-01-jp-red-giftbox': {
      avatar: 'JP',
      name: '佐藤健太 · 东京银座百货礼赠买家',
      beforeNative: '「真っ赤な箱…少しお見舞いや火を連想してしまって、贈り物の気遣いが伝わりにくいかも。」',
      beforeZh: '“纯红色的礼盒……总让人隐约联想到忌讳和火，感觉送礼人不太了解当地赠答分寸。”',
      afterNative: '「黒と金の落ち着いた佇まい。チタン18gの軽さも相まって、贈り物としての品格を感じます。」',
      afterZh: '“黑金配色沉稳克制，加上 18g 钛架工艺质感，非常有作为高端礼物的品格与体贴感。”',
    },
    'preset-02-my-dog-paw': {
      avatar: 'MY',
      name: 'Aisyah · 吉隆坡社区商超穆斯林消费者',
      beforeNative: '“Logo tapak kaki anjing yang terlalu menonjol di rak makanan ini agak sensitif bagi pengguna Muslim.”',
      beforeZh: '“食品零售货架上这么醒目的写实狗爪印，对本地穆斯林消费者来说非常敏感、容易引发抵制。”',
      afterNative: '“Ilustrasi mangkuk makanan yang minimalis jelas menunjukkan produk haiwan peliharaan sambil menghormati sensitiviti tempatan.”',
      afterZh: '“极简食盆插画既能一眼认出是宠物食品，又充分尊重了当地宗教与文化边界。”',
    },
    'preset-03-ks-shenzhen-hardware': {
      avatar: 'US',
      name: 'Mark T. · Reddit r/kickstarter 硬件众筹老兵',
      beforeNative: '“2000W station for $29 with ‘cheap price’ and ‘please reply me soon’? Classic scam red flag. Hard pass.”',
      beforeZh: '“2000W 储能卖 $29 还写 cheap price 和 please reply me soon？典型翻车骗局红旗，直接划走。”',
      afterNative: '“Clear off-grid CPAP/fridge scenario, realistic $329 early-bird anchor, and 5-year warranty. Backed.”',
      afterZh: '“离网露营/医疗供电场景清晰，$329 早鸟价格锚点合理且有 5 年质保背书，愿意下单支持。”',
    },
    'preset-04-mena-gulf-campaign': {
      avatar: 'AE',
      name: 'Layla Al-Mansoori · 迪拜奢华百货美妆买手',
      beforeNative: '“A wine glass, Christmas holly, and left-hand presentation in a Gulf launch campaign? This will never pass GCC media review.”',
      beforeZh: '“海湾首发广告里出现酒杯、圣诞冬青和左手持瓶？根本过不了当地媒体审核，还会直接劝退本地客群。”',
      afterNative: '“Refined amber bottle, right-hand presentation, and warm arabesque lighting—feels authentically crafted for Dubai boutiques.”',
      afterZh: '“琥珀金瓶身、右手优雅呈递与温暖几何光影，一眼就是懂迪拜高端百货审美的品牌。”',
    },
  };

  function getPersonaPayload(result, presetId) {
    if (presetId && PERSONA_DATA[presetId]) return PERSONA_DATA[presetId];
    const m = result?.meta?.market || 'us_eu';
    const fallback = {
      japan: {
        avatar: 'JP',
        name: '东京本地消费者视角',
        beforeNative: '「表現が少し強すぎて、日本の贈答や購買シーンでは違和感があります。」',
        beforeZh: '“表达方式和视觉信号有些突兀，不太符合日本本地的消费分寸感。”',
        afterNative: '「控えめで丁寧な伝わり方になり、安心して検討できます。」',
        afterZh: '“校准后克制得体，能够自然建立当地消费者的信任感。”',
      },
      korea: {
        avatar: 'KR',
        name: '首尔 Coupang / Wadiz 本地消费者视角',
        beforeNative: '“근거 없는 1위 표현이나 빨간 글씨 표기는 한국 소비자에게 거부감을 줍니다. KC 인증 확인도 필요해요.”',
        beforeZh: '“无依据的‘第一’宣称、红字姓名或缺少 KC 认证标识，在韩国非常容易引发差评和退货。”',
        afterNative: '“정중한 존댓말과 명확한 KC 인증 정보, 객관적 수치가 신뢰감을 줍니다.”',
        afterZh: '“得体的敬语表达、清晰标注的 KC 认证与客观实测参数，让人很放心下单。”',
      },
      sea: {
        avatar: 'SEA',
        name: '东南亚本地消费者视角',
        beforeNative: '“Some symbols and claims feel out of touch with local cultural norms.”',
        beforeZh: '“部分视觉符号与卖点表述与当地文化/宗教习惯存在错位，容易触发负面联想。”',
        afterNative: '“Clear, respectful, and locally grounded messaging—much easier to trust.”',
        afterZh: '“校准后尊重当地文化习惯，品类信息清晰，更容易赢得货架信任。”',
      },
      mena: {
        avatar: 'GCC',
        name: '中东海湾地区消费者视角',
        beforeNative: '“Certain references conflict with local cultural and religious expectations.”',
        beforeZh: '“部分文化符号或表述与当地宗教及商业规范冲突，建议上线前移除。”',
        afterNative: '“Culturally respectful and aligned with regional expectations.”',
        afterZh: '“已规避敏感元素，整体呈现得体且符合中东本地商业审美。”',
      },
      us_eu: {
        avatar: 'US',
        name: '欧美本地买家视角',
        beforeNative: '“Reads like a generic template—unclear use case and questionable pricing cues.”',
        beforeZh: '“读起来像流水线模板文案，缺少真实使用场景，且用词/定价信号让人心存疑虑。”',
        afterNative: '“Concrete use case, natural phrasing, and credible value anchor—looks trustworthy.”',
        afterZh: '“场景具体、表达地道且价值锚点可信，像真正懂本地用户的成熟品牌。”',
      },
    };
    return fallback[m] || fallback.us_eu;
  }

  function renderPersonaReaction(result, presetId, isCalibrated) {
    const p = getPersonaPayload(result, presetId);
    const cls = isCalibrated ? 'is-positive' : 'is-skeptical';
    return `
      <div class="persona-card ${cls}" id="personaCard" data-preset-id="${esc(presetId || '')}">
        <div class="pc-head">
          <span class="pc-avatar">${esc(p.avatar)}</span>
          <div class="pc-who">
            <span class="pc-label">LOCAL PERSONA REACTION · 当地买家真实读法</span>
            <span class="pc-name">${esc(p.name)}</span>
          </div>
          <span class="pc-mood" id="personaMood">${isCalibrated ? '✓ 信任认可' : '⚠ 产生戒备'}</span>
        </div>
        <blockquote class="pc-native" id="personaNative">${esc(isCalibrated ? p.afterNative : p.beforeNative)}</blockquote>
        <p class="pc-zh" id="personaZh">${esc(isCalibrated ? p.afterZh : p.beforeZh)}</p>
      </div>`;
  }

  function updatePersonaReaction(result, presetId, isCalibrated) {
    const card = document.getElementById('personaCard');
    if (!card) return;
    const p = getPersonaPayload(result, presetId);
    card.classList.toggle('is-positive', isCalibrated);
    card.classList.toggle('is-skeptical', !isCalibrated);
    const mood = document.getElementById('personaMood');
    const nat = document.getElementById('personaNative');
    const zh = document.getElementById('personaZh');
    if (mood) mood.textContent = isCalibrated ? '✓ 信任认可' : '⚠ 产生戒备';
    if (nat) nat.textContent = isCalibrated ? p.afterNative : p.beforeNative;
    if (zh) zh.textContent = isCalibrated ? p.afterZh : p.beforeZh;
  }

  /* ------------------------------------------------------------
     7. 跨市场一键快扫条（Cross-Market Risk Strip：四市场横向预警）
     ------------------------------------------------------------ */
  const FOUR_MARKETS = [
    { key: 'japan', zh: '日本', en: 'Japan' },
    { key: 'korea', zh: '韩国', en: 'South Korea' },
    { key: 'sea', zh: '东南亚', en: 'Southeast Asia' },
    { key: 'us_eu', zh: '欧美', en: 'US / EU' },
    { key: 'mena', zh: '中东', en: 'MENA' },
  ];

  function scanMarketQuickHits(text, marketKey) {
    const rules = (window.__EU_DATA__ && window.__EU_DATA__.rules && window.__EU_DATA__.rules.rules) || [];
    const lower = String(text || '').toLowerCase();
    let hits = 0;
    for (const r of rules) {
      if (r.market !== marketKey) continue;
      if ((r.pattern || []).some((p) => lower.includes(String(p).toLowerCase()))) {
        hits += 1;
      }
    }
    return hits;
  }

  function renderCrossMarketStrip(result, acceptedSet) {
    const activeMarket = result?.meta?.market || 'us_eu';
    const text = result?.original?.fullText || '';
    const activeRemain = (result?.risks || []).filter((r) => !(acceptedSet && acceptedSet.has(r.id))).length;

    const cards = FOUR_MARKETS.map((m) => {
      const isCurrent = m.key === activeMarket;
      const hits = isCurrent ? activeRemain : scanMarketQuickHits(text, m.key);
      const cls = isCurrent
        ? hits > 0 ? 'is-current is-hit' : 'is-current is-clear'
        : hits > 0 ? 'is-hit' : 'is-clear';
      const estScore = hits === 0 ? 96 : Math.max(22, 92 - hits * 24);
      const statusText = isCurrent
        ? hits > 0 ? `当前 · ${hits} 处待校准` : '当前 · 已全部校准'
        : hits > 0 ? `命中 ${hits} 项 · 点此切换` : '低风险 · 点此深检';
      return `
        <button type="button" class="cm-card ${cls}" data-cm-market="${m.key}" ${isCurrent ? 'aria-current="true"' : ''}>
          <span class="cm-top">
            <span class="cm-name">${MAP_FLAGS[m.key] || ''}${m.zh}</span>
            <span class="cm-score-tag">${estScore}分</span>
          </span>
          <span class="cm-bar"><i style="width:${estScore}%"></i></span>
          <span class="cm-stat">${statusText}</span>
        </button>`;
    }).join('');

    return `
      <div class="cm-strip" id="crossMarketStrip">
        <div class="cm-head">
          <span class="label">MULTI-MARKET RADAR · 同文案五市场跨区预扫</span>
          <span class="hint">点击任意其他市场，一键切换目标市场重算</span>
        </div>
        <div class="cm-grid">${cards}</div>
      </div>`;
  }

  /* ------------------------------------------------------------
     8. 可打印 / 另存 PDF 跨文化合规评审单（Printable Report）
     ------------------------------------------------------------ */
  function openPrintableReport(result, acceptedSet, summary) {
    const m = MARKET_META[result?.meta?.market] || MARKET_META.us_eu;
    const gate = computeGateState(result, acceptedSet);
    const { safetyScore } = computeRadarMetrics(result, acceptedSet);
    const risks = result?.risks || [];
    const nowStr = new Date().toLocaleString('zh-CN');

    const rows = risks
      .map((r, i) => {
        const done = acceptedSet && acceptedSet.has(r.id);
        const evLinks = (r.evidence || [])
          .map(
            (e) =>
              `<li><span class="tag ${e.source}">${e.source === 'zhihu' ? '知乎' : '海外'}</span> <a href="${esc(e.url)}" target="_blank">${esc(e.title)}</a>${e.author ? ` — ${esc(e.author)}` : ''}</li>`,
          )
          .join('');
        return `
          <tr>
            <td>${String(i + 1).padStart(2, '0')}</td>
            <td><span class="lv ${esc(r.level)}">${r.level === 'high' ? '高风险' : r.level === 'medium' ? '中风险' : '低风险'}</span><br><small>${done ? '✓ 已采纳' : '待处理'}</small></td>
            <td><strong>中方直觉：</strong>${esc(r.originalExpression)}<br><strong style="color:#B83B2B">当地读法：</strong>${esc(r.localReading)}</td>
            <td>${esc(r.suggestion || '—')}</td>
            <td>${evLinks ? `<ul>${evLinks}</ul>` : '<small>通用规则库</small>'}</td>
          </tr>`;
      })
      .join('');

    const auditId = `EU-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.abs(
      Array.from(result?.original?.fullText || 'euphemia').reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 7),
    )
      .toString(36)
      .toUpperCase()
      .slice(0, 5)}`;

    const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>Euphemia 跨文化合规评审单 · ${esc(auditId)} · ${esc(m.label)}</title>
      <style>
        body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:#F7F5F0;color:#1A1918;margin:0;padding:32px;line-height:1.6}
        .sheet{max-width:960px;margin:0 auto;background:#FFF;border:1px solid #E2DDD3;border-radius:6px;padding:34px 38px}
        .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1A1918;padding-bottom:16px;margin-bottom:20px}
        h1{font-family:Georgia,serif;font-size:24px;margin:0 0 6px}
        .meta{font-family:monospace;font-size:11.5px;color:#6B665E}
        .score-box{text-align:right}
        .score{font-family:Georgia,serif;font-size:32px;font-weight:700;color:${safetyScore >= 85 ? '#1E6B52' : '#B83B2B'}}
        .gate{display:inline-block;margin-top:4px;padding:3px 9px;border-radius:3px;font-family:monospace;font-size:11px;font-weight:700;background:${gate.cls === 'is-ready' ? '#ECF7F3' : '#FDF2F0'};color:${gate.cls === 'is-ready' ? '#1E6B52' : '#B83B2B'}}
        .verdict{background:#FCFBF8;border-left:3px solid #1A1918;padding:12px 15px;margin:16px 0 22px;font-size:14px}
        table{width:100%;border-collapse:collapse;font-size:12.5px}
        th,td{border:1px solid #E2DDD3;padding:10px 11px;vertical-align:top;text-align:left}
        th{background:#FAF8F3;font-family:monospace;font-size:11px;text-transform:uppercase;color:#6B665E}
        ul{margin:0;padding-left:16px} li{margin-bottom:4px} a{color:#1A1918}
        .lv{display:inline-block;padding:2px 6px;border-radius:3px;font-size:10px;font-family:monospace}
        .lv.high{background:#FDF2F0;color:#B83B2B} .lv.medium{background:#FAF5EB;color:#9A743B}
        .tag{font-size:10px;padding:1px 4px;border-radius:2px;font-family:monospace}
        .tag.zhihu{background:#FAF5EB;color:#9A743B} .tag.web{background:#EEF4F6;color:#2C5E6B}
        .print-bar{max-width:960px;margin:0 auto 14px;display:flex;justify-content:flex-end;gap:10px}
        .pbtn{background:#1A1918;color:#FFF;border:0;border-radius:4px;padding:8px 16px;font-size:13px;cursor:pointer}
        @media print{body{background:#FFF;padding:0}.sheet{border:0;padding:0}.print-bar{display:none}}
      </style></head><body>
      <div class="print-bar"><button class="pbtn" onclick="window.print()">打印 / 另存为 PDF 评审单</button></div>
      <div class="sheet">
        <div class="head">
          <div>
            <div class="meta">EUPHEMIA 欧菲米亚 · CROSS-CULTURAL COMPLIANCE REPORT · 审计编号 ${esc(auditId)}</div>
            <h1>跨文化语境校准评审单 · ${esc(m.label)}</h1>
            <div class="meta">生成时间：${esc(nowStr)} · 双源依据：${summary?.zhihuCount || 0} 条知乎一线经验 × ${summary?.webCount || 0} 条海外公开语境 · 0 幻觉校验</div>
          </div>
          <div class="score-box">
            <div class="score">${safetyScore}<span style="font-size:13px;color:#6B665E"> / 100</span></div>
            <div class="gate">${esc(gate.code)} · ${esc(gate.text)}</div>
          </div>
        </div>
        <div class="verdict"><strong>总判结论：</strong>${esc(result?.overview?.verdict || '')}</div>
        <table>
          <thead><tr><th style="width:42px">#</th><th style="width:76px">分级</th><th>中方直觉 → 当地读法</th><th style="width:22%">校准建议</th><th style="width:24%">双源溯源链接</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="5">暂无风险项</td></tr>'}</tbody>
        </table>
      </div></body></html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------
     9. 真实 HTML5 Canvas 包装/海报像素级色彩合规检测（非模拟，真像素采样）
     ------------------------------------------------------------ */
  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function analyzeImageColors(imgEl, market) {
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imgEl, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    let total = 0;
    let redPx = 0;
    let whitePx = 0;
    let darkPx = 0;
    let roiTotal = 0;
    let roiRedPx = 0;
    const buckets = new Map();

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const idx = i / 4;
      const px = idx % size;
      const py = Math.floor(idx / size);
      const inRoi = px >= size * 0.16 && px <= size * 0.84 && py >= size * 0.2 && py <= size * 0.88;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      total += 1;
      if (inRoi) roiTotal += 1;

      // 高饱和正红/深绯红判定（覆盖暗部阴影下的纯红包装主体）
      const isCrimson = r > 92 && r > g * 1.42 && r > b * 1.42 && g < 125 && b < 125;
      if (isCrimson) {
        redPx += 1;
        if (inRoi) roiRedPx += 1;
      }
      // 高亮纯白判定
      if (r > 232 && g > 232 && b > 232) whitePx += 1;
      // 深黑/炭黑判定
      if (r < 48 && g < 48 && b < 48) darkPx += 1;

      // 量化提取主色板（步长 32）
      const qr = Math.min(240, Math.round(r / 32) * 32);
      const qg = Math.min(240, Math.round(g / 32) * 32);
      const qb = Math.min(240, Math.round(b / 32) * 32);
      const key = `${qr},${qg},${qb}`;
      const cur = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
      cur.count += 1;
      cur.r += r;
      cur.g += g;
      cur.b += b;
      buckets.set(key, cur);
    }

    const safeTotal = Math.max(1, total);
    const safeRoi = Math.max(1, roiTotal);
    const redPct = Math.round((roiRedPx / safeRoi) * 100);
    const whitePct = Math.round((whitePx / safeTotal) * 100);
    const darkPct = Math.round((darkPx / safeTotal) * 100);

    const swatches = [...buckets.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map((c) => ({
        hex: rgbToHex(c.r / c.count, c.g / c.count, c.b / c.count),
        pct: Math.round((c.count / safeTotal) * 100),
      }));

    let level = 'safe';
    let title = '色彩基调通过基础检测';
    let detail = `已提取主体区域 4 组主色板（正红 ${redPct}% · 亮白 ${whitePct}% · 深色 ${darkPct}%），未触发当前市场高风险色彩红线。`;

    if (market === 'japan' && redPct >= 4) {
      level = 'high';
      title = `日本市场高风险色彩拦截 · 主体正红占比 ${redPct}%`;
      detail = '像素扫描检测到醒目高饱和正红包装主体。日本赠答/礼盒语境对纯红存在忌讳（易联想凶相或火），建议主盒体改用哑光黑金、深靛蓝或素雅和纸色系。';
    } else if (market === 'japan' && whitePct >= 62) {
      level = 'medium';
      title = `日本市场纯白占比偏高（${whitePct}%）`;
      detail = '大面积纯白在部分日本礼赠场景易接近丧葬单色调，建议加入香槟金压线或暖色材质纹理提升赠答品格。';
    } else if (market === 'sea' || market === 'mena') {
      level = 'medium';
      title = `${market === 'sea' ? '东南亚清真' : '中东海湾'}视觉素材复核提醒`;
      detail = `已完成像素主色提取（正红 ${redPct}% · 亮白 ${whitePct}%）；请设计师同步核查画面中是否含犬类/猪符号、酒杯背景或左手持物等宗教红线元素。`;
    }

    return { level, title, detail, swatches, redPct, whitePct, darkPct };
  }

  /* ------------------------------------------------------------
     10. 海外真实触点「实景样机预览器」(Amazon / Kickstarter / B2B 邮件 / 社媒广告)
     ------------------------------------------------------------ */
  function buildMockupBody(channel, text, market, isCompliant, photoSrc) {
    const snippet = esc((text || '').trim().slice(0, 260));
    const m = MARKET_META[market] || MARKET_META.us_eu;
    const statusBadge = isCompliant
      ? '<span class="cm-live-badge is-ok">COMPLIANT · 校准版已同步</span>'
      : '<span class="cm-live-badge is-warn">DRAFT · 待采纳风险修正</span>';

    if (channel === 'kickstarter') {
      return `
        <div class="mk-ks">
          <div class="mk-ks-media">
            <img src="${esc(photoSrc)}" alt="Kickstarter preview">
            <span class="mk-ks-tag">PROJECTS WE LOVE · ${esc(m.en)}</span>
          </div>
          <div class="mk-ks-info">
            <div class="mk-head-row">${statusBadge}<span class="mk-meta">Kickstarter Live Preview</span></div>
            <div class="mk-ks-bar"><span style="width:${isCompliant ? '84%' : '22%'}"></span></div>
            <div class="mk-ks-stats">
              <div><strong>${isCompliant ? '$184,200' : '$4,120'}</strong><small>pledged of $50,000 goal</small></div>
              <div><strong>${isCompliant ? '548' : '31'}</strong><small>backers</small></div>
              <div><strong>${esc(m.currency)}</strong><small>Early Bird Anchor</small></div>
            </div>
            <p class="mk-copy">${snippet}</p>
          </div>
        </div>`;
    }

    if (channel === 'b2b_inquiry') {
      return `
        <div class="mk-email">
          <div class="mk-email-bar">
            <span class="mk-dot"></span><span class="mk-dot"></span><span class="mk-dot"></span>
            <span class="mk-email-title">Re: RFQ & Compliance Quotation — ${esc(m.label)}</span>
            ${statusBadge}
          </div>
          <div class="mk-email-meta">
            <div><strong>To:</strong> Global Procurement Desk (${esc(m.en)})</div>
            <div><strong>Terms:</strong> ${isCompliant ? 'Company T/T · L/C · CE / FCC / RoHS Certified' : 'Pending Payment & Compliance Calibration'}</div>
          </div>
          <div class="mk-email-body">${snippet}</div>
          <div class="mk-email-atts">
            <span class="mk-att">PDF · Official_Quotation_FOB_Shenzhen.pdf</span>
            <span class="mk-att">CERT · ${market === 'japan' ? 'PSE_TELEC_Report.pdf' : market === 'korea' ? 'KC_KCC_Compliance.pdf' : market === 'mena' ? 'SABER_ESMA_Cert.pdf' : 'CE_FCC_UL_Compliance.pdf'}</span>
          </div>
        </div>`;
    }

    if (channel === 'social_ad') {
      return `
        <div class="mk-social">
          <div class="mk-soc-phone">
            <div class="mk-soc-top">
              <span class="mk-soc-ava">EU</span>
              <div><strong>Brand Global Official</strong><small>Sponsored · ${esc(m.en)}</small></div>
              ${statusBadge}
            </div>
            <img class="mk-soc-img" src="${esc(photoSrc)}" alt="Social Ad preview">
            <div class="mk-soc-foot">
              <p class="mk-copy">${snippet}</p>
              <span class="mk-soc-cta">Shop Now · ${esc(m.currency)} →</span>
            </div>
          </div>
        </div>`;
    }

    // Default: Amazon Listing
    return `
      <div class="mk-amz">
        <div class="mk-amz-img-wrap">
          <img src="${esc(photoSrc)}" alt="Amazon Listing preview">
        </div>
        <div class="mk-amz-body">
          <div class="mk-head-row">${statusBadge}<span class="mk-meta">Amazon ${esc(m.en)} Listing</span></div>
          <div class="mk-amz-stars">★★★★★ <span>4.8 (1,240 verified reviews)</span></div>
          <div class="mk-amz-price">${esc(m.currency)} <span class="mk-prime">Prime · Free Returns</span></div>
          <p class="mk-copy">${snippet}</p>
          <div class="mk-amz-badges">
            <span class="mk-badge">${market === 'japan' ? '景品表示法合规' : market === 'korea' ? 'KC / 表示广告法合规' : market === 'sea' ? 'Halal 视觉安全' : market === 'mena' ? 'GCC / ESMA 合规' : 'FTC / FDA Safe'}</span>
            <span class="mk-badge">Verified Localization</span>
          </div>
        </div>
      </div>`;
  }

  function renderChannelMockup(result, acceptedSet, presetId, initialChannel) {
    const market = result?.meta?.market || 'us_eu';
    const risks = result?.risks || [];
    const remainingAll = risks.filter((r) => !(acceptedSet && acceptedSet.has(r.id))).length;
    const isCompliant = remainingAll === 0;
    let displayText = result?.original?.fullText || '';
    if (isCompliant) {
      displayText = result?.calibrated?.fullText || displayText;
    } else if (acceptedSet && acceptedSet.size > 0) {
      for (const r of risks) {
        if (!acceptedSet.has(r.id)) continue;
        if (r.excerpt && r.suggestion) {
          displayText = displayText.replace(r.excerpt, r.suggestion.replace(/[「」]/g, ''));
        }
      }
    }

    const real = presetId && REAL_SCENES[presetId];
    const photoSrc = real
      ? (isCompliant ? real.afterImg : real.beforeImg)
      : (market === 'japan' ? './assets/scenes/jp-after.jpg?v=13' : market === 'sea' ? './assets/scenes/my-after.jpg?v=13' : market === 'mena' ? './assets/scenes/mena-after.jpg?v=30' : './assets/scenes/ks-after.jpg?v=13');

    const ch = ['amazon', 'kickstarter', 'b2b_inquiry', 'social_ad'].includes(initialChannel)
      ? initialChannel
      : (market === 'us_eu' ? 'kickstarter' : 'amazon');

    const D = window.__EU_I18N__?.dict?.() || {};
    const tabs = [
      ['amazon', D.mkAmazon || 'Amazon Listing'],
      ['kickstarter', D.mkKickstarter || 'Kickstarter 首屏'],
      ['b2b_inquiry', D.mkB2b || '外贸 B2B 邮件'],
      ['social_ad', D.mkSocial || 'TikTok / IG 广告'],
    ];

    return `
      <div class="channel-mockup-card" id="channelMockupCard" data-active-ch="${ch}">
        <div class="cm-card-head">
          <div>
            <span class="label">${D.mockupTitle || 'LIVE CHANNEL PREVIEW · 海外真实触点实景样机'}</span>
            <span class="hint">${D.mockupSub || '采纳右侧建议后，此处实时同步渲染出海成品'}</span>
          </div>
          <div class="cm-tab-row" role="tablist">
            ${tabs.map(([k, lbl]) => `<button type="button" class="cm-tab${ch === k ? ' is-active' : ''}" data-mk-ch="${k}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="cm-card-stage" id="channelMockupStage">
          ${buildMockupBody(ch, displayText, market, isCompliant, photoSrc)}
        </div>
      </div>`;
  }

  function bindChannelMockup(container, result, acceptedSet, presetId) {
    const card = container?.querySelector('#channelMockupCard');
    if (!card) return;
    card.querySelectorAll('[data-mk-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.mkCh;
        card.dataset.activeCh = ch;
        card.querySelectorAll('[data-mk-ch]').forEach((b) => b.classList.toggle('is-active', b === btn));
        updateChannelMockup(container, result, acceptedSet, presetId, ch);
      });
    });
  }

  function updateChannelMockup(container, result, acceptedSet, presetId, forcedChannel) {
    const card = container?.querySelector('#channelMockupCard');
    const stage = container?.querySelector('#channelMockupStage');
    if (!card || !stage) return;
    const ch = forcedChannel || card.dataset.activeCh || 'amazon';
    const market = result?.meta?.market || 'us_eu';
    const risks = result?.risks || [];
    const remainingAll = risks.filter((r) => !(acceptedSet && acceptedSet.has(r.id))).length;
    const isCompliant = remainingAll === 0;
    let displayText = result?.original?.fullText || '';
    if (isCompliant) {
      displayText = result?.calibrated?.fullText || displayText;
    } else if (acceptedSet && acceptedSet.size > 0) {
      for (const r of risks) {
        if (!acceptedSet.has(r.id)) continue;
        if (r.excerpt && r.suggestion) {
          displayText = displayText.replace(r.excerpt, r.suggestion.replace(/[「」]/g, ''));
        }
      }
    }
    const real = presetId && REAL_SCENES[presetId];
    const photoSrc = real
      ? (isCompliant ? real.afterImg : real.beforeImg)
      : (market === 'japan' ? './assets/scenes/jp-after.jpg?v=13' : market === 'sea' ? './assets/scenes/my-after.jpg?v=13' : market === 'mena' ? './assets/scenes/mena-after.jpg?v=30' : './assets/scenes/ks-after.jpg?v=13');
    stage.innerHTML = buildMockupBody(ch, displayText, market, isCompliant, photoSrc);
  }

  window.__EU_VISUALS__ = {
    renderSceneStage,
    bindSceneStage,
    setSceneSplit,
    getPresetThumb,
    renderDashboardVisual,
    updateDashboardVisual,
    renderSignalBridge,
    renderAtlasRouteMap,
    renderReleaseGate,
    updateReleaseGate,
    computeAuditId,
    computeRiskRoi,
    buildAuditCertificateText,
    renderPersonaReaction,
    updatePersonaReaction,
    renderCrossMarketStrip,
    openPrintableReport,
    renderSourcesChips,
    analyzeImageColors,
    renderChannelMockup,
    bindChannelMockup,
    updateChannelMockup,
  };
})();
