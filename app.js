// ===== Elements of Civilization — interactions =====
(() => {
  const html = document.documentElement;

  const setLang = (lang) => {
    html.setAttribute("data-lang", lang);
    document.querySelectorAll(".lang-toggle button").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
    try { localStorage.setItem("ec-lang", lang); } catch(_) {}
  };
  document.querySelectorAll(".lang-toggle button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  try { const s = localStorage.getItem("ec-lang"); if (s) setLang(s); } catch(_) {}

  const setTheme = (t) => {
    html.setAttribute("data-theme", t);
    document.querySelectorAll(".theme-toggle button").forEach(b => b.classList.toggle("active", b.dataset.themeSet === t));
    try { localStorage.setItem("ec-theme", t); } catch(_) {}
  };
  document.querySelectorAll(".theme-toggle button").forEach(b => b.addEventListener("click", () => setTheme(b.dataset.themeSet)));
  try { const s = localStorage.getItem("ec-theme"); if (s) setTheme(s); } catch(_) {}

  // ===== Comparative engine grid =====
  const sysEl = document.getElementById("systems-grid");
  if (sysEl && window.SYSTEMS) {
    sysEl.innerHTML = window.SYSTEMS.map(s => `
      <div class="system">
        <div class="swatch" style="background: ${s.color}"></div>
        <h3><span lang="en">${s.en}</span><span lang="zh">${s.zh}</span></h3>
        <div class="origin"><span lang="en">${s.en_origin}</span><span lang="zh">${s.zh_origin}</span></div>
        <div class="elements">
          ${s.elements_en.map((e, i) => `<span><span lang="en">${e}</span><span lang="zh">${s.elements_zh[i] || e}</span></span>`).join("")}
        </div>
        <div class="logic"><span lang="en">${s.en_logic}</span><span lang="zh">${s.zh_logic}</span></div>
        <p lang="en">${s.en_summary}</p>
        <p lang="zh">${s.zh_summary}</p>
      </div>
    `).join("");
  }

  // ===== Wu Xing diagram =====
  const wxSvgEl = document.getElementById("wuxing-svg");
  if (wxSvgEl && window.WUXING) {
    const W = 460, H = 460, cx = 230, cy = 230, r = 160;
    const els = window.WUXING.elements; // wood, fire, earth, metal, water
    // Place on circle, starting at top: fire (0°), earth (72°), metal (144°), water (216°), wood (288°)
    // But the canonical 五行 diagram orders as wood(left)→fire(top)→earth(top-right)→metal(right)→water(bottom)
    // We'll use angles: fire 270° (top), earth 342°, metal 54°, water 126°, wood 198°
    const angles = { fire: -90, earth: -18, metal: 54, water: 126, wood: 198 };
    const positions = {};
    els.forEach(e => {
      const a = angles[e.id] * Math.PI / 180;
      positions[e.id] = { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), color: e.color };
    });

    const tlabel = (en, zh, attrs) =>
      `<text ${attrs} lang="en">${en}</text><text ${attrs} lang="zh">${zh}</text>`;

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

    // Generation cycle (相生): wood → fire → earth → metal → water → wood, drawn around circle
    const genOrder = ["wood","fire","earth","metal","water"];
    svg += `<defs>
      <marker id="arrG" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--gold)"/>
      </marker>
      <marker id="arrO" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--fire)" opacity="0.7"/>
      </marker>
    </defs>`;

    // Outer ring (subtle)
    svg += `<circle cx="${cx}" cy="${cy}" r="${r + 35}" fill="none" stroke="var(--rule)" stroke-width="0.8" stroke-dasharray="2 4" opacity="0.5"/>`;

    // Generation arrows (curved arcs along the outer circle)
    for (let i = 0; i < genOrder.length; i++) {
      const a = positions[genOrder[i]];
      const b = positions[genOrder[(i + 1) % genOrder.length]];
      // Move each arrow slightly outside the node circle
      const startA = Math.atan2(a.y - cy, a.x - cx);
      const endA   = Math.atan2(b.y - cy, b.x - cx);
      // Compute start/end on a slightly larger arc
      const r2 = r;
      const ax = cx + r2 * Math.cos(startA + 0.3);
      const ay = cy + r2 * Math.sin(startA + 0.3);
      const bx = cx + r2 * Math.cos(endA - 0.3);
      const by = cy + r2 * Math.sin(endA - 0.3);
      svg += `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} A ${r2} ${r2} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}"
                    fill="none" stroke="var(--gold)" stroke-width="1.6" opacity="0.9" marker-end="url(#arrG)"/>`;
    }

    // Overcoming cycle (相克) — pentagram inside: wood→earth, earth→water, water→fire, fire→metal, metal→wood
    const overOrder = ["wood","earth","water","fire","metal"];
    for (let i = 0; i < overOrder.length; i++) {
      const a = positions[overOrder[i]];
      const b = positions[overOrder[(i + 1) % overOrder.length]];
      // Trim a bit at both ends so arrows don't overlap nodes
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len;
      const trim = 38;
      svg += `<path d="M ${(a.x + ux*trim).toFixed(1)} ${(a.y + uy*trim).toFixed(1)} L ${(b.x - ux*trim).toFixed(1)} ${(b.y - uy*trim).toFixed(1)}"
                    fill="none" stroke="var(--fire)" stroke-width="1.4" opacity="0.55" stroke-dasharray="4 4" marker-end="url(#arrO)"/>`;
    }

    // Nodes
    els.forEach(e => {
      const p = positions[e.id];
      svg += `<g>
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="34" fill="${e.color}" stroke="var(--ink)" stroke-width="2"/>
        ${tlabel(e.en.split(" ")[0], e.zh, `x="${p.x.toFixed(1)}" y="${(p.y + 7).toFixed(1)}" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="22" font-weight="700" fill="white"`)}
      </g>`;
    });

    // Centre legend
    svg += tlabel("Wǔ Xíng", "五行", `x="${cx}" y="${cy - 8}" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="22" font-weight="600" fill="var(--ink)" font-style="italic"`);
    svg += tlabel("Five Phases", "五相", `x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--ink-soft)" letter-spacing="2"`);

    // Legend bars
    svg += `<g transform="translate(20, 430)">
      <line x1="0" y1="0" x2="40" y2="0" stroke="var(--gold)" stroke-width="1.6"/>
      ${tlabel("generates", "相生", `x="48" y="4" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--ink-soft)"`)}
      <line x1="180" y1="0" x2="220" y2="0" stroke="var(--fire)" stroke-width="1.4" stroke-dasharray="4 4"/>
      ${tlabel("overcomes", "相克", `x="228" y="4" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--ink-soft)"`)}
    </g>`;

    svg += `</svg>`;
    wxSvgEl.innerHTML = svg;
  }

  // ===== Wu Xing info rows =====
  const wxInfo = document.getElementById("wuxing-info");
  if (wxInfo && window.WUXING) {
    wxInfo.innerHTML = window.WUXING.elements.map(e => `
      <div class="wuxing-row">
        <div class="glyph" style="background: ${e.color}; ${e.id === "metal" ? "color:#1a1a1a; text-shadow: none;" : ""}">
          ${e.zh}
        </div>
        <div class="body">
          <h4><span lang="en">${e.en}</span><span lang="zh">${e.zh}</span></h4>
          <div class="meta">
            <span lang="en">${e.season_en} · ${e.direction_en} · ${e.organ_en} · ${e.emotion_en}</span>
            <span lang="zh">${e.season_zh} · ${e.direction_zh} · ${e.organ_zh} · ${e.emotion_zh}</span>
          </div>
          <p lang="en">${e.en_essence}</p>
          <p lang="zh">${e.zh_essence}</p>
        </div>
      </div>
    `).join("");
  }

  // ===== Medicine table =====
  const medBody = document.getElementById("medicine-body");
  if (medBody && window.MEDICINE) {
    medBody.innerHTML = window.MEDICINE.map(m => `
      <tr>
        <td><span lang="en">${m.en}</span><span lang="zh">${m.zh}</span></td>
        <td><span lang="en">${m.en_unit}</span><span lang="zh">${m.zh_unit}</span></td>
        <td><span lang="en">${m.en_disease}</span><span lang="zh">${m.zh_disease}</span></td>
        <td><span lang="en">${m.en_treatment}</span><span lang="zh">${m.zh_treatment}</span></td>
      </tr>
    `).join("");
  }

  // ===== Alchemy cards =====
  const alcEl = document.getElementById("alchemy-grid");
  if (alcEl && window.ALCHEMY) {
    const colors = ["fire", "earth", "aether"];
    alcEl.innerHTML = window.ALCHEMY.map((a, i) => `
      <div class="card ${colors[i]}">
        <div class="meta">▸ tradition</div>
        <h3><span lang="en">${a.en}</span><span lang="zh">${a.zh}</span></h3>
        <p><strong><span lang="en">Aim · </span><span lang="zh">目标 · </span></strong><span lang="en">${a.en_aim}</span><span lang="zh">${a.zh_aim}</span></p>
        <p><strong><span lang="en">Substance · </span><span lang="zh">物质 · </span></strong><span lang="en">${a.en_substance}</span><span lang="zh">${a.zh_substance}</span></p>
        <p><strong><span lang="en">Method · </span><span lang="zh">方法 · </span></strong><span lang="en">${a.en_method}</span><span lang="zh">${a.zh_method}</span></p>
        <div class="extra"><span lang="en">${a.en_legacy}</span><span lang="zh">${a.zh_legacy}</span></div>
      </div>
    `).join("");
  }

  // ===== Civilization-psychology contrasts =====
  const cBody = document.getElementById("contrasts-body");
  if (cBody && window.CONTRASTS) {
    cBody.innerHTML = window.CONTRASTS.map(c => `
      <tr>
        <td><span lang="en">${c.en_axis}</span><span lang="zh">${c.zh_axis}</span></td>
        <td><span lang="en">${c.en_a}</span><span lang="zh">${c.zh_a}</span></td>
        <td><span lang="en">${c.en_b}</span><span lang="zh">${c.zh_b}</span></td>
      </tr>
    `).join("");
  }

  // ===== Modern science contrast =====
  const modEl = document.getElementById("modern-grid");
  if (modEl && window.MODERN) {
    modEl.innerHTML = window.MODERN.map(m => `
      <div class="modern-card">
        <h3><span lang="en">${m.en}</span><span lang="zh">${m.zh}</span></h3>
        <div class="col">
          <strong><span lang="en">Ancient</span><span lang="zh">古</span></strong>
          <span><span lang="en">${m.en_old}</span><span lang="zh">${m.zh_old}</span></span>
        </div>
        <div class="col">
          <strong><span lang="en">Modern</span><span lang="zh">今</span></strong>
          <span><span lang="en">${m.en_new}</span><span lang="zh">${m.zh_new}</span></span>
        </div>
        <div class="link"><span lang="en">${m.en_link}</span><span lang="zh">${m.zh_link}</span></div>
      </div>
    `).join("");
  }

  // ===== Simulator =====
  const sim = document.getElementById("simulator");
  if (sim) {
    const ctrls = {
      wood:   document.getElementById("ctrl-wood"),
      fire:   document.getElementById("ctrl-fire"),
      earth:  document.getElementById("ctrl-earth"),
      metal:  document.getElementById("ctrl-metal"),
      water:  document.getElementById("ctrl-water"),
      aether: document.getElementById("ctrl-aether"),
    };
    const update = () => {
      const v = Object.fromEntries(Object.entries(ctrls).map(([k,c]) => [k, parseFloat(c.value)/100]));
      Object.keys(ctrls).forEach(k => {
        const lbl = document.querySelector(`[data-val="${k}"]`);
        if (lbl) lbl.textContent = ctrls[k].value;
      });

      // Outputs
      const harmony = clamp01(1 - stddev([v.wood, v.fire, v.earth, v.metal, v.water]) * 1.5);
      const transform = clamp01(0.4*v.fire + 0.3*v.water + 0.2*v.aether + 0.1*v.wood - 0.05);
      const stability = clamp01(0.45*v.earth + 0.3*v.metal + 0.15*v.water + 0.1*v.wood - 0.1);
      const transcendence = clamp01(0.5*v.aether + 0.2*v.fire + 0.15*v.metal + 0.15*v.water - 0.05);

      const set = (id, val) => {
        const fill = document.querySelector(`[data-meter="${id}"] .bar-fill`);
        const num  = document.querySelector(`[data-meter="${id}"] .num`);
        if (fill) fill.style.width = (val*100).toFixed(0) + "%";
        if (num)  num.textContent  = (val*100).toFixed(0);
      };
      set("harmony", harmony);
      set("transform", transform);
      set("stability", stability);
      set("transcendence", transcendence);

      // Archetype matching
      const summaryEn = document.getElementById("sim-summary-en");
      const summaryZh = document.getElementById("sim-summary-zh");
      let label_en, label_zh;
      if (harmony > .75 && v.aether < .35) {
        label_en = `Wu Xing-class profile — five phases nearly balanced (harmony ${pct(harmony)}), no transcendent fifth term. The configuration of classical Chinese cosmology, TCM, and feng shui: the goal is balance, not escape.`;
        label_zh = `五行型画像——五相近乎均衡（和谐 ${pct(harmony)}），无超越性的第六项。这是中国传统宇宙论、中医、堪舆的构型：目标是平衡，而非超脱。`;
      } else if (v.fire > .65 && v.aether > .55 && v.metal < .4) {
        label_en = `Greek / Aristotelian profile — fire and aether dominant, the heavens distinct from the four sublunar elements. Hierarchical cosmos with a perfect outer sphere. The substrate of medieval Europe and Islamic philosophy.`;
        label_zh = `希腊—亚里士多德型——火与以太为主，天界与月下四元素分离。等级宇宙带有完美外天球。这是中世纪欧洲与伊斯兰哲学的基质。`;
      } else if (v.aether > .7 && v.water > .5 && transcendence > .65) {
        label_en = `Mahāyāna / Tibetan / Vedanta profile — void / consciousness primary, water-element softness, transcendence emphasised. The cosmos exists as a stage for liberation, not a thing to be balanced.`;
        label_zh = `大乘 / 藏密 / 吠檀多型——空 / 识为主，水的柔性显著，强调超越。宇宙是解脱的剧场，而非待平衡之物。`;
      } else if (v.fire > .7 && v.earth > .5 && v.water < .35) {
        label_en = `Zoroastrian / dualist profile — fire is sacred and central, water and earth must be kept pure, dualism marks the structure. Light vs darkness as cosmic battlefield.`;
        label_zh = `祆教 / 二元论型——火神圣居中，水与土必须保持洁净，结构由二元论标记。光与暗作为宇宙战场。`;
      } else if (transcendence > .7 && stability < .4) {
        label_en = `Apocalyptic / linear profile — transcendence high, stability low. This is the configuration of the Abrahamic eschaton, modern technological progress, and singularity narratives. Time runs to a target.`;
        label_zh = `末世 / 线性型——超越极强，稳定极弱。这是亚伯拉罕末世论、现代技术进步、奇点叙事的构型。时间奔向终点。`;
      } else if (harmony < .35) {
        label_en = `High-disequilibrium configuration — one element dominates the others. In TCM, this would be diagnosed as disease; in politics, as a one-issue regime; in psychology, as obsession.`;
        label_zh = `严重失衡配置——某一元素压倒其余。在中医视为病，在政治视为一议题政权，在心理视为执念。`;
      } else {
        label_en = `Mixed profile — adjust the dials to land on a known cosmology. Try high earth + metal for Confucian governance; high fire + water for hermetic alchemy; high aether for Plato.`;
        label_zh = `混合画像——调节旋钮以落点于某一已知宇宙论。试：高土 + 高金 → 儒家政治；高火 + 高水 → 赫尔墨斯炼金术；高以太 → 柏拉图。`;
      }
      if (summaryEn) summaryEn.textContent = label_en;
      if (summaryZh) summaryZh.textContent = label_zh;
    };
    Object.values(ctrls).forEach(c => c && c.addEventListener("input", update));
    update();
  }

  function clamp01(x){ return Math.max(0, Math.min(1, x)); }
  function pct(x){ return Math.round(x*100) + "%"; }
  function stddev(arr){
    const m = arr.reduce((a,b)=>a+b,0) / arr.length;
    const v = arr.reduce((a,b)=>a + (b-m)*(b-m), 0) / arr.length;
    return Math.sqrt(v);
  }
})();
