/**
 * Kartik's drawn tape covers, as inline SVG on a 1600 x 1000 canvas (the card's 16:10 face).
 * Inline, not <img>, so they use the page's web fonts. Keep the bottom-left 820 x 230 clear:
 * the Hear it and Read it buttons sit there, and the tape number sits bottom right.
 * Everything random is seeded, so a cover looks the same on every visit.
 */
(() => {
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const svg = (cls, body, defs = "") =>
    `<div class="cover kc ${cls}"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg></div>`;
  const MONO = `font-family="Geist Mono, monospace"`, SERIF = `font-family="Instrument Serif, serif" font-style="italic"`, POSTER = `font-family="Playfair Display, serif" font-style="italic" font-weight="900"`, SANS = `font-family="Geist, sans-serif"`;
  const path = (pts) => "M" + pts.map((p) => p.join(" ")).join("L");

  /** Bars of a 1D barcode from x, y over width w, height h. */
  function barcode(r, x, y, w, h, fill) {
    let out = "", at = x;
    while (at < x + w - 6) {
      const bar = 2 + Math.floor(r() * 4) * 2, gap = 2 + Math.floor(r() * 3) * 2;
      if (at + bar > x + w) break;
      out += `<rect x="${at}" y="${y}" width="${bar}" height="${h}"/>`;
      at += bar + gap;
    }
    return `<g fill="${fill}">${out}</g>`;
  }
  /** A PDF417-like 2D block: rows of short random bars between start and stop patterns. */
  function block2d(r, x, y, w, h, rows, fill) {
    let out = `<rect x="${x}" y="${y}" width="8" height="${h}"/><rect x="${x + 14}" y="${y}" width="3" height="${h}"/><rect x="${x + w - 8}" y="${y}" width="8" height="${h}"/>`;
    const rh = h / rows;
    for (let k = 0; k < rows; k++) {
      let at = x + 26;
      while (at < x + w - 20) {
        const bar = 2 + Math.floor(r() * 4) * 2;
        if (r() > 0.45) out += `<rect x="${at}" y="${(y + k * rh).toFixed(1)}" width="${bar}" height="${(rh - 1.5).toFixed(1)}"/>`;
        at += bar + 2;
      }
    }
    return `<g fill="${fill}">${out}</g>`;
  }

  /* ---------- PEC: an electronics board with Kartik's chip on it ---------- */
  function pec() {
    const r = rng(2014), gold = "#d8b25a";
    const cx = 1100, cy = 290, cw = 390, ch = 330, traces = [], vias = [], pins = [];
    const nT = 14, nS = 11;
    for (let i = 0; i < nT; i++) {
      const x = cx + 30 + i * ((cw - 60) / (nT - 1));
      pins.push(`<rect x="${x - 6}" y="${cy - 26}" width="12" height="26" rx="2"/>`, `<rect x="${x - 6}" y="${cy + ch}" width="12" height="26" rx="2"/>`);
      const up = cy - 60 - (i % 2) * 18, shift = 70;
      traces.push(path([[x, cy - 26], [x, up], [x + shift, up - shift], [x + shift, -10]]));
      const down = cy + ch + 70 + (i % 3) * 16;
      if (i > 2) traces.push(path([[x, cy + ch + 26], [x, down], [x - 90, down + 90], [x - 90, 1010]]));
      else { traces.push(path([[x, cy + ch + 26], [x, down + 40]])); vias.push([x, down + 52]); }
    }
    for (let i = 0; i < nS; i++) {
      const y = cy + 30 + i * ((ch - 60) / (nS - 1));
      pins.push(`<rect x="${cx - 26}" y="${y - 6}" width="26" height="12" rx="2"/>`, `<rect x="${cx + cw}" y="${y - 6}" width="26" height="12" rx="2"/>`);
      const turn = cx - 46 - (nS - 1 - i) * 17;
      traces.push(path([[cx - 26, y], [turn + 20, y], [turn, y + 20], [turn, 1010]]));
      const out = cx + cw + 46;
      traces.push(path([[cx + cw + 26, y], [out, y], [out + 40, y + 40], [1610, y + 40]]));
    }
    // small parts above the board's left: resistors, capacitors, a crystal, an LED, each wired to a via
    const parts = [];
    const res = (x, y, label, rot = 0) => parts.push(`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-34" y="-13" width="68" height="26" rx="3" fill="#1b1b1b"/><rect x="-34" y="-13" width="14" height="26" fill="#c9c9c9"/><rect x="20" y="-13" width="14" height="26" fill="#c9c9c9"/><text x="0" y="-24" text-anchor="middle" ${MONO} font-size="20" fill="#e9f3ea" opacity=".75">${label}</text></g>`);
    const cap = (x, y, label) => parts.push(`<g transform="translate(${x} ${y})"><rect x="-22" y="-15" width="44" height="30" rx="4" fill="#b98d4e"/><rect x="-22" y="-15" width="9" height="30" fill="#d0d0d0"/><rect x="13" y="-15" width="9" height="30" fill="#d0d0d0"/><text x="0" y="-24" text-anchor="middle" ${MONO} font-size="20" fill="#e9f3ea" opacity=".75">${label}</text></g>`);
    res(830, 120, "R1"); res(830, 200, "R2"); cap(960, 120, "C3"); cap(960, 200, "C4");
    parts.push(`<g transform="translate(1060 70)"><rect x="-46" y="-20" width="92" height="40" rx="20" fill="#cfd3d6" stroke="#8a9096" stroke-width="3"/><text x="0" y="8" text-anchor="middle" ${MONO} font-size="18" fill="#4a5056">16MHZ</text><text x="0" y="-30" text-anchor="middle" ${MONO} font-size="20" fill="#e9f3ea" opacity=".75">Y1</text></g>`);
    parts.push(`<g transform="translate(1520 860)"><circle r="18" fill="#ff4d4d"/><circle r="34" fill="#ff4d4d" opacity=".18"><animate attributeName="opacity" values=".08;.3;.08" dur="2.4s" repeatCount="indefinite"/></circle><text x="0" y="-44" text-anchor="middle" ${MONO} font-size="20" fill="#e9f3ea" opacity=".75">D1</text></g>`);
    const small = [[796, 120, 796, 40], [864, 120, 864, 40], [796, 200, 776, 250], [864, 200, 884, 250], [938, 120, 938, 40], [982, 200, 1020, 236], [1106, 70, 1140, 30]];
    small.forEach(([a, b, c, d]) => { traces.push(path([[a, b], [c, d]])); vias.push([c, d]); });
    const viaSvg = vias.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#0d3a27" stroke="${gold}" stroke-width="6"/>`).join("");
    const holes = Array.from({ length: 34 }, () => [Math.round(60 + r() * 1480), Math.round(40 + r() * 920)])
      .filter(([x, y]) => !(x < 860 && y < 640) && !(x > cx - 80 && x < cx + cw + 80 && y > cy - 80 && y < cy + ch + 80))
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#0b2e20" stroke="#2f8a5c" stroke-width="3"/>`).join("");
    const defs = `<radialGradient id="pecBg" cx="30%" cy="20%" r="95%"><stop offset="0" stop-color="#22774f"/><stop offset=".7" stop-color="#0d3f29"/><stop offset="1" stop-color="#0a3020"/></radialGradient>
      <pattern id="pecGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".035" stroke-width="2"/></pattern>
      <linearGradient id="pecChip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#111"/></linearGradient>`;
    const body = `<rect width="1600" height="1000" fill="url(#pecBg)"/><rect width="1600" height="1000" fill="url(#pecGrid)"/>
      <g fill="none" stroke="${gold}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" opacity=".62">${traces.map((d) => `<path d="${d}"/>`).join("")}</g>
      ${viaSvg}${holes}${parts.join("")}
      <g fill="#c7c9cc">${pins.join("")}</g>
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="16" fill="url(#pecChip)"/>
      <rect x="${cx + 10}" y="${cy + 10}" width="${cw - 20}" height="${ch - 20}" rx="10" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="3"/>
      <circle cx="${cx + 38}" cy="${cy + 38}" r="12" fill="#0a0a0a" stroke="#333" stroke-width="2"/>
      <g ${MONO} fill="#bfc3c7" text-anchor="middle"><text x="${cx + cw / 2}" y="${cy + 132}" font-size="56" font-weight="600" letter-spacing="6">ECE-18</text>
      <text x="${cx + cw / 2}" y="${cy + 188}" font-size="26" letter-spacing="4" opacity=".75">B.E. / CGPA 8.14</text>
      <text x="${cx + cw / 2}" y="${cy + 232}" font-size="22" letter-spacing="4" opacity=".55">CHD 160012 IN</text>
      <text x="${cx + cw / 2}" y="${cy + 280}" font-size="20" letter-spacing="3" opacity=".4">2014 - 2018</text></g>
      <text x="${cx + cw - 6}" y="${cy - 40}" text-anchor="end" ${MONO} font-size="22" fill="#e9f3ea" opacity=".75">U1</text>
      <text x="90" y="330" ${POSTER} font-size="300" fill="#0a2a1c" opacity=".55" transform="translate(0 12)">PEC</text>
      <text x="90" y="330" ${POSTER} font-size="300" fill="#ffc145">PEC</text>
      <text x="96" y="430" ${SERIF} font-size="70" fill="#f6eccf">Punjab Engineering College</text>
      <text x="100" y="496" ${MONO} font-size="30" letter-spacing="7" fill="#f6eccf" opacity=".9">CHANDIGARH, INDIA</text>
      <text x="100" y="560" ${MONO} font-size="24" letter-spacing="3" fill="#ffc145" opacity=".85">B.E. ELECTRONICS &amp; COMMUNICATION</text>
      <text x="100" y="600" ${MONO} font-size="24" letter-spacing="3" fill="#ffc145" opacity=".85">CLASS OF 2018</text>`;
    return svg("kc-pec", body, defs);
  }

  /* ---------- Amadeus: a boarding pass, Chandigarh to Bengaluru ---------- */
  function pass() {
    const r = rng(2018), ink = "#14223f", red = "#c8142c", W = 1380, H = 700, stub = 1000;
    const label = (x, y, t, v, size = 36, color = ink) =>
      `<text x="${x}" y="${y}" ${MONO} font-size="19" letter-spacing="3" fill="${ink}" opacity=".55">${t}</text><text x="${x}" y="${y + size + 8}" ${MONO} font-size="${size}" font-weight="600" fill="${color}">${v}</text>`;
    const defs = `<radialGradient id="passBg" cx="80%" cy="0%" r="120%"><stop offset="0" stop-color="#1d56ab"/><stop offset=".7" stop-color="#0b2a5e"/><stop offset="1" stop-color="#081e45"/></radialGradient>
      <pattern id="passDots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="2.2" fill="#fff" fill-opacity=".07"/></pattern>
      <mask id="passCut"><rect width="${W}" height="${H}" rx="26" fill="#fff"/><circle cx="${stub}" cy="0" r="30" fill="#000"/><circle cx="${stub}" cy="${H}" r="30" fill="#000"/></mask>
      <pattern id="passPaper" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fbf7ee"/><circle cx="2" cy="3" r=".7" fill="#000" fill-opacity=".035"/></pattern>`;
    const plane = `<path d="M40 0C40 -6 32 -8 24 -8H6L-22 -48H-36L-20 -8H-50L-62 -24H-72L-64 0L-72 24H-62L-50 8H-20L-36 48H-22L6 8H24C32 8 40 6 40 0Z" fill="${ink}"/>`;
    const body = `<rect width="1600" height="1000" fill="url(#passBg)"/><rect width="1600" height="1000" fill="url(#passDots)"/>
      <g transform="translate(110 70) rotate(-3 ${W / 2} ${H / 2})">
        <rect x="8" y="26" width="${W}" height="${H}" rx="26" fill="#000" opacity=".28"/>
        <g mask="url(#passCut)">
          <rect width="${W}" height="${H}" fill="url(#passPaper)"/>
          <rect width="${W}" height="104" fill="${red}"/>
          <rect y="104" width="${W}" height="6" fill="#9e0f22"/>
          <text x="50" y="68" ${MONO} font-size="40" font-weight="600" letter-spacing="12" fill="#fff">AMADEUS</text>
          <text x="${stub - 46}" y="66" text-anchor="end" ${MONO} font-size="26" letter-spacing="6" fill="#fff" opacity=".85">BOARDING PASS</text>
          <text x="${stub + 40}" y="66" ${MONO} font-size="24" letter-spacing="5" fill="#fff" opacity=".9">STUB</text>
          <text x="${W - 40}" y="66" text-anchor="end" ${MONO} font-size="24" letter-spacing="5" fill="#fff" opacity=".9">ZONE 1</text>
          ${label(50, 164, "PASSENGER", "AJROT / KARTIK MR", 34)}
          ${label(640, 164, "CLASS", "ENGINEER", 34)}
          <text x="46" y="400" ${POSTER} font-size="170" fill="${ink}">PEC</text>
          <text x="${stub - 50}" y="400" text-anchor="end" ${POSTER} font-size="170" fill="${ink}">BLR</text>
          <text x="52" y="446" ${MONO} font-size="22" letter-spacing="4" fill="${ink}" opacity=".7">CHANDIGARH</text>
          <text x="${stub - 52}" y="446" text-anchor="end" ${MONO} font-size="22" letter-spacing="4" fill="${ink}" opacity=".7">BENGALURU</text>
          <line x1="410" y1="330" x2="640" y2="330" stroke="${ink}" stroke-width="4" stroke-dasharray="14 12"/>
          <g transform="translate(540 331) scale(1.1)">${plane}</g>
          <line x1="40" y1="478" x2="${stub - 40}" y2="478" stroke="${ink}" stroke-opacity=".15" stroke-width="2"/>
          ${label(50, 516, "FLIGHT", "AM 2018", 32)}
          ${label(250, 516, "DATE", "18 JUN 18", 32)}
          ${label(480, 516, "GATE", "99.99", 32, red)}
          ${label(640, 516, "SEAT", "ON-CALL", 32, red)}
          ${label(840, 516, "SEQ", "001", 32)}
          <text x="50" y="650" ${SERIF} font-size="36" fill="${ink}" opacity=".85">(Punjab Engineering College to Bangalore, India)</text>
          <line x1="${stub}" y1="36" x2="${stub}" y2="${H - 36}" stroke="${ink}" stroke-opacity=".35" stroke-width="4" stroke-dasharray="4 12" stroke-linecap="round"/>
          ${label(stub + 40, 164, "NAME", "AJROT/KARTIK", 28)}
          ${label(stub + 40, 250, "ROUTE", "PEC &#8594; BLR", 28)}
          ${label(stub + 40, 336, "SEAT", "ON-CALL", 28, red)}
          ${block2d(r, stub + 40, 420, 300, 120, 10, ink)}
          ${barcode(r, stub + 40, 566, 300, 74, ink)}
          ${barcode(r, 690, 572, 270, 46, ink)}
        </g>
      </g>`;
    return svg("kc-pass", body, defs);
  }

  /* ---------- Amadeus, senior: the service integrator every booking rides through ---------- */
  function bus() {
    const top = ["AIRLINES", "HOTELS", "RAIL", "CARS"], bottom = ["AGENCIES", "AIRPORTS", "PAYMENTS"];
    const node = (x, y, t) => `<g transform="translate(${x} ${y})"><rect x="-110" y="-38" width="220" height="76" rx="14" fill="#13263f" stroke="#3fa9f5" stroke-opacity=".55" stroke-width="3"/><text y="10" text-anchor="middle" ${MONO} font-size="26" letter-spacing="4" fill="#cfe6ff">${t}</text></g>`;
    const tx = top.map((_, i) => 180 + i * 250), bottomX = [560, 810, 1060]; // all left of x 1200: the film crosses this card's right side
    const busY = 600;
    let packets = "";
    for (let k = 0; k < 7; k++) {
      const dur = 3.2 + (k % 3) * 0.7, delay = -k * 0.9;
      packets += `<rect y="${busY - 7}" width="36" height="14" rx="7" fill="${k % 2 ? "#ffc145" : "#7ee0ff"}"><animate attributeName="x" values="${k % 2 ? "1540;70" : "70;1540"}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></rect>`;
    }
    const drops = tx.map((x) => `<line x1="${x}" y1="468" x2="${x}" y2="${busY - 16}" stroke="#3fa9f5" stroke-opacity=".5" stroke-width="4" stroke-dasharray="8 8"><animate attributeName="stroke-dashoffset" values="0;-32" dur="1s" repeatCount="indefinite"/></line>`).join("")
      + bottomX.map((x) => `<line x1="${x}" y1="${busY + 16}" x2="${x}" y2="702" stroke="#3fa9f5" stroke-opacity=".5" stroke-width="4" stroke-dasharray="8 8"><animate attributeName="stroke-dashoffset" values="0;32" dur="1s" repeatCount="indefinite"/></line>`).join("");
    const defs = `<radialGradient id="busBg" cx="20%" cy="0%" r="120%"><stop offset="0" stop-color="#16304f"/><stop offset=".75" stop-color="#0b1626"/></radialGradient>
      <linearGradient id="busBar" x1="0" x2="1"><stop offset="0" stop-color="#1f6fb2"/><stop offset=".5" stop-color="#3fa9f5"/><stop offset="1" stop-color="#1f6fb2"/></linearGradient>`;
    const body = `<rect width="1600" height="1000" fill="url(#busBg)"/>
      <text x="80" y="140" ${POSTER} font-size="104" fill="#fff">Service Integrator</text>
      <text x="86" y="214" ${MONO} font-size="28" letter-spacing="4" fill="#7ee0ff">THE BUS EVERY BOOKING RIDES ON</text>
      <g ${MONO} font-size="24" letter-spacing="2" fill="#0b1626">
        <rect x="840" y="178" width="150" height="52" rx="26" fill="#ffc145"/><text x="915" y="213" text-anchor="middle" font-weight="600">JAVA</text>
        <rect x="1006" y="178" width="130" height="52" rx="26" fill="#ffc145"/><text x="1071" y="213" text-anchor="middle" font-weight="600">C++</text>
      </g>
      ${top.map((t, i) => node(tx[i], 430, t)).join("")}
      ${drops}
      <rect x="60" y="${busY - 16}" width="1490" height="32" rx="16" fill="url(#busBar)"/>
      ${packets}
      ${bottom.map((t, i) => node(bottomX[i], 740, t)).join("")}
      <text x="80" y="${busY + 80}" ${MONO} font-size="22" letter-spacing="3" fill="#cfe6ff" opacity=".7">EDIFACT &#183; XML &#183; 10M+ MESSAGES A DAY &#183; 99.99%</text>`;
    return svg("kc-bus", body, defs);
  }

  /* ---------- Akelius: twenty-two clusters. A big 22, and a terminal window bleeding off the right edge ---------- */
  function clusters() {
    const L = [
      ["p", "kubectl get engineer kartik"],
      ["h", "NAME     ROLE                STATUS"],
      ["o", "kartik   devops-specialist   <g>Running</g>"],
      ["p", "kubectl get clusters | wc -l"],
      ["o", "<y>22</y>"],
      ["p", "kubectl get clusters"],
      ["h", "NAME          CLOUD   NODES   STATUS"],
      ["o", "prod-weu-01   aks     38      <g>Ready</g>"],
      ["o", "prod-use-01   eks     31      <g>Ready</g>"],
      ["c", "# ...and 20 more, all <g>Ready</g>"],
      ["p", "onboard app --team payments"],
      ["o", "<g>done</g> in 2 days <c>(was 2 weeks)</c>"],
      ["p", "slo report --last 90d"],
      ["o", "alert noise <y>-70%</y>   MTTR <y>-45%</y><cur/>"],
    ];
    const color = { g: "#3fb950", y: "#ffc145", c: "#8b949e" }, CW = 16.85, X = 784;
    const line = (kind, t, i) => {
      const y = 272 + i * 46;
      const s = t.replace(/ /g, "&#160;").replace(/<(g|y|c)>(.*?)<\/\1>/g, (_, k, v) => `<tspan fill="${color[k]}">${v}</tspan>`).replace("<cur/>", "");
      const fill = kind === "h" || kind === "c" ? "#8b949e" : "#c9d1d9";
      const pre = kind === "p" ? `<tspan fill="#58a6ff">$&#160;</tspan>` : "";
      const len = t.replace(/<[^>]+>/g, "").length + (pre ? 2 : 0);
      const cur = t.includes("<cur/>") ? `<rect x="${X + len * CW + 8}" y="${y - 24}" width="15" height="30" fill="#c9d1d9"><animate attributeName="opacity" values="1;0;1" keyTimes="0;.5;1" calcMode="discrete" dur="1s" repeatCount="indefinite"/></rect>` : "";
      const typed = i >= L.length - 4 ? `<rect class="type" style="--d:${(i - L.length + 4) * 0.8}s;--n:${len}" x="${X - 6}" y="${y - 32}" width="${len * CW + 40}" height="44" fill="#0d1117"/>` : "";
      return `<text x="${X}" y="${y}" ${MONO} font-size="28" fill="${fill}" xml:space="preserve">${pre}${s}</text>${cur}${typed}`;
    };
    const tag = (x, y, t, dot) => `<g transform="translate(${x} ${y})"><rect x="0" y="-30" width="${t.length * 15.5 + 66}" height="60" rx="30" fill="#fff" stroke="#111" stroke-width="3"/><circle cx="30" cy="0" r="9" fill="${dot}"/><text x="50" y="9" ${SANS} font-size="26" font-weight="600" fill="#111">${t}</text></g>`;
    const body = `<rect width="1600" height="1000" fill="url(#k8sBg)"/>
      <g opacity=".08" fill="#fff">${Array.from({ length: 16 }, (_, r) => Array.from({ length: 26 }, (_, c) => `<circle cx="${30 + c * 62}" cy="${30 + r * 62}" r="2.5"/>`).join("")).join("")}</g>
      <text x="36" y="548" ${MONO} font-size="520" font-weight="700" letter-spacing="-30" fill="#fff" opacity=".93">22</text>
      <text x="60" y="640" ${MONO} font-size="34" font-weight="600" letter-spacing="6" fill="#ffc145">CLUSTERS, AND COUNTING</text>
      <g filter="url(#k8sShadow)">
        <rect x="740" y="150" width="1000" height="900" rx="24" fill="#0d1117" stroke="#30363d" stroke-width="3"/>
        <path d="M764 150H1740V212H740V174Q740 150 764 150Z" fill="#161b22"/>
        <circle cx="780" cy="181" r="11" fill="#ff5f56"/><circle cx="816" cy="181" r="11" fill="#ffbd2e"/><circle cx="852" cy="181" r="11" fill="#27c93f"/>
        <text x="1180" y="189" text-anchor="middle" ${MONO} font-size="22" fill="#8b949e">kartik@akelius: ~/platform</text>
      </g>
      ${L.map(([k, t], i) => line(k, t, i)).join("")}
      ${tag(1040, 92, "40+ engineers", "#3fb950")}${tag(1338, 92, "100K+ users", "#ffc145")}`;
    const defs = `<radialGradient id="k8sBg" cx="22%" cy="30%" r="95%"><stop offset="0" stop-color="#2a4fa8"/><stop offset=".55" stop-color="#14275a"/><stop offset="1" stop-color="#0a1330"/></radialGradient>
      <filter id="k8sShadow" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="0" dy="24" stdDeviation="26" flood-color="#000" flood-opacity=".5"/></filter>`;
    return svg("kc-k8s", body, defs);
  }


  /* ---------- diconium, now: AgentCore. One ink line runs from an agent, through the gateway, out to the tools ---------- */
  function mcp() {
    const brut = (x, y, w, h, r, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="9" y="9" width="${w}" height="${h}" rx="${r}" fill="#111"/><rect width="${w}" height="${h}" rx="${r}" fill="#fff" stroke="#111" stroke-width="5"/>${inner}</g>`;
    const chipW = (t) => t.length * 16 + 74;
    const chip = (x, y, t, dot) => `<g transform="translate(${x} ${y})"><rect x="5" y="-26" width="${chipW(t)}" height="62" rx="31" fill="#111"/><rect x="0" y="-31" width="${chipW(t)}" height="62" rx="31" fill="#fffdf6" stroke="#111" stroke-width="4"/><circle cx="30" cy="0" r="10" fill="${dot}"/><text x="52" y="10" ${SANS} font-size="28" font-weight="600" fill="#111">${t}</text></g>`;
    const verb = (x, y, t, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-(t.length * 11 + 28) / 2}" y="-19" width="${t.length * 11 + 28}" height="38" rx="8" fill="#111"/><text y="7" text-anchor="middle" ${MONO} font-size="19" letter-spacing="1" fill="#ffc145">${t}</text></g>`;
    const ink = "M-40 690C140 690 210 470 360 470S560 640 800 600S980 560 1070 560";
    const tools = [
      [1150, 360, "Jira", "#2684ff"], [1230, 445, "Confluence", "#0b5cff"], [1150, 530, "LeanIX", "#f4b400"],
      [1230, 615, "SAP", "#0a6ed1"], [1150, 700, "Semantic search", "#a259ff"], [1230, 785, "Git", "#f05133"],
    ];
    const branches = tools.map(([x, y]) => `<path d="M1070 560C1110 560 ${x - 60} ${y} ${x} ${y}" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/>`).join("");
    const robot = `<g transform="translate(140 74)">
        <line x1="0" y1="-38" x2="0" y2="-16" stroke="#111" stroke-width="5"/><circle cy="-42" r="9" fill="#ff4d4d" stroke="#111" stroke-width="4"/>
        <rect x="-70" y="-16" width="140" height="110" rx="30" fill="#ffc145" stroke="#111" stroke-width="5"/>
        <circle cx="-28" cy="34" r="13" fill="#111"/><circle cx="28" cy="34" r="13" fill="#111"/><circle cx="-24" cy="30" r="4" fill="#fff"/><circle cx="32" cy="30" r="4" fill="#fff"/>
        <path d="M-20 66Q0 80 20 66" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"/></g>
      <text x="140" y="228" text-anchor="middle" ${SANS} font-size="30" font-weight="700" fill="#111">Your agent</text>
      <text x="140" y="262" text-anchor="middle" ${MONO} font-size="16" letter-spacing=".5" fill="#6b6257">COPILOT · FOUNDRY · AWS</text>`;
    const gate = `<path d="M210 54L262 74V118C262 152 238 174 210 184C182 174 158 152 158 118V74Z" fill="#cfe6f7" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="210" cy="114" r="13" fill="#111"/><rect x="204" y="118" width="12" height="28" rx="4" fill="#111"/>
      <text x="210" y="252" text-anchor="middle" ${POSTER} font-size="64" fill="#111">Gateway</text>
      <text x="210" y="290" text-anchor="middle" ${MONO} font-size="17" letter-spacing="2" fill="#6b6257">AUTHENTICATE · BROKER</text>
      <text x="210" y="316" text-anchor="middle" ${MONO} font-size="17" letter-spacing="2" fill="#6b6257">INTERCEPT · AUDIT</text>`;
    const body = `<rect width="1600" height="1000" fill="#fbf6e8"/>
      <path d="M1290 -20C1300 120 1420 150 1440 260S1380 420 1460 520S1620 560 1620 560V-20Z" fill="#cfe6f7"/>
      <g fill="none" stroke="#efe4c6" stroke-width="3">
        <path d="M-20 300C200 240 420 360 640 300S1000 180 1240 240"/><path d="M-20 860C260 800 520 900 820 850S1300 760 1620 820"/><path d="M300 1020C420 900 640 960 760 900"/>
      </g>
      <g transform="translate(80 92)"><circle cx="12" cy="-9" r="11" fill="#ff4d4d"><animate attributeName="opacity" values="1;.25;1" dur="1.6s" repeatCount="indefinite"/></circle><text x="34" y="0" ${MONO} font-size="24" letter-spacing="6" fill="#c8142c">CURRENT PROJECT</text></g>
      <text x="760" y="190" text-anchor="middle" ${SANS} font-size="132" font-weight="800" letter-spacing="-5" fill="#111">AgentCore</text>
      <text x="760" y="244" text-anchor="middle" ${MONO} font-size="24" letter-spacing="7" fill="#6b6257">MCP GATEWAY ON AWS BEDROCK</text>
      <path d="${ink}" fill="none" stroke="#111" stroke-width="18" stroke-linecap="round"/>
      ${branches}
      <circle r="15" fill="#ffc145" stroke="#111" stroke-width="5"><animateMotion dur="6s" repeatCount="indefinite" path="${ink}"/></circle>
      ${brut(70, 330, 280, 290, 30, robot, -4)}
      ${brut(590, 400, 420, 350, 34, gate, 2)}
      ${verb(470, 604, "OAuth sign-in", 8)}
      ${verb(1056, 650, "call tools", -6)}
      ${tools.map(([x, y, t, c]) => chip(x, y, t, c)).join("")}`;
    return svg("kc-mcp", body);
  }

    /* ---------- Akelius: the AWS to Azure move, pinned up as a case file. The film crosses this card's right side, so the story stays left of x 1200 ---------- */
  function move() {
    const r = rng(271);
    const grid = Array.from({ length: 34 }, (_, i) => `<line x1="${i * 48}" y1="0" x2="${i * 48}" y2="1000"/>`).join("") + Array.from({ length: 22 }, (_, i) => `<line x1="0" y1="${i * 48}" x2="1600" y2="${i * 48}"/>`).join("");
    const HAND = `font-family="Reenie Beanie, cursive"`, TYPE = `font-family="Special Elite, monospace"`;
    /** A polaroid: white frame, dark photo, handwritten caption, held by a strip of tape. */
    const polaroid = (x, y, rot, w, inner, caption) => `<g transform="translate(${x} ${y}) rotate(${rot})">
        <rect x="6" y="12" width="${w}" height="${w * 1.18}" fill="#000" opacity=".18"/>
        <rect width="${w}" height="${w * 1.18}" fill="#fdfbf5"/>
        <rect x="${w * 0.07}" y="${w * 0.07}" width="${w * 0.86}" height="${w * 0.86}" fill="#1c1c1e"/>
        <g transform="translate(${w / 2} ${w / 2})">${inner}</g>
        <text x="${w / 2}" y="${w * 1.1}" text-anchor="middle" ${HAND} font-size="${w * 0.15}" fill="#1b1b1b">${caption}</text>
        <rect x="${w * 0.3}" y="-16" width="${w * 0.4}" height="34" fill="#e9d9a6" opacity=".85" transform="rotate(${(r() * 8 - 4).toFixed(1)} ${w / 2} 0)"/></g>`;
    const pin = (x, y) => `<circle cx="${x}" cy="${y + 3}" r="11" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="11" fill="#c8142c"/><circle cx="${x - 3}" cy="${y - 3}" r="3.5" fill="#fff" opacity=".7"/>`;
    const awsTiles = Array.from({ length: 20 }, (_, i) => `<rect x="${-80 + (i % 5) * 33}" y="${-66 + Math.floor(i / 5) * 33}" width="25" height="25" rx="5" fill="none" stroke="#ff9900" stroke-width="3"/>`).join("");
    const azTiles = Array.from({ length: 20 }, (_, i) => `<rect x="${-80 + (i % 5) * 33}" y="${-66 + Math.floor(i / 5) * 33}" width="25" height="25" rx="5" fill="#3a8ee6"/>`).join("");
    const pins = [[330, 84], [820, 84], [1108, 146], [880, 556]];
    const string = `M${pins[0].join(" ")}Q580 260 ${pins[1].join(" ")}Q960 200 ${pins[2].join(" ")}Q1060 420 ${pins[3].join(" ")}`;
    const stamp = (x, y, rot, t1, t2, c) => `<g transform="translate(${x} ${y}) rotate(${rot})" opacity=".85" fill="none" stroke="${c}"><rect x="-150" y="-58" width="300" height="116" rx="10" stroke-width="7"/><rect x="-138" y="-46" width="276" height="92" rx="6" stroke-width="2.5"/><text y="8" text-anchor="middle" ${TYPE} font-size="44" letter-spacing="4" fill="${c}" stroke="none">${t1}</text><text y="38" text-anchor="middle" ${TYPE} font-size="18" letter-spacing="3" fill="${c}" stroke="none">${t2}</text></g>`;
    const body = `<rect width="1600" height="1000" fill="#f6f1e4"/>
      <g stroke="#9db7d8" stroke-width="1.6" opacity=".55">${grid}</g>
      <g transform="translate(70 70) rotate(-3)"><rect width="520" height="190" fill="#fffef8"/><g stroke="#c7d6ee" stroke-width="2">${[60, 100, 140, 180].map((y) => `<line x1="0" y1="${y}" x2="520" y2="${y}"/>`).join("")}</g><line x1="56" y1="0" x2="56" y2="190" stroke="#e8a0a0" stroke-width="2"/>
        <text x="76" y="54" ${HAND} font-size="44" fill="#22305a">Is Azure cheaper for us?</text><text x="76" y="132" ${HAND} font-size="44" fill="#22305a">Yes. 39% cheaper.</text></g>
      <text x="80" y="420" ${POSTER} font-size="150" fill="#6e1d1d" filter="url(#mvRough)">The Big</text>
      <text x="200" y="560" ${POSTER} font-size="150" fill="#6e1d1d" filter="url(#mvRough)">Move.</text>
      <path d="${string}" fill="none" stroke="#c8142c" stroke-width="3.5"/>
      ${polaroid(690, 80, 5, 260, `<g transform="translate(0 6)">${awsTiles}</g><text y="-92" text-anchor="middle" ${MONO} font-size="22" letter-spacing="4" fill="#ff9900">AWS</text>`, "the before")}
      ${polaroid(990, 150, -6, 240, `<g transform="translate(0 6)">${azTiles}</g><text y="-92" text-anchor="middle" ${MONO} font-size="22" letter-spacing="4" fill="#7fb8ff">AZURE</text>`, "the after")}
      ${stamp(890, 610, -8, "MIGRATED", "62 APPS · ZERO DOWNTIME", "#c8142c")}
      <g transform="translate(700 760) rotate(3)"><rect width="400" height="150" fill="#fff6b8"/><rect x="0" y="0" width="400" height="22" fill="#f2e48a"/>
        <text x="26" y="78" ${HAND} font-size="56" fill="#1b1b1b">€271k a year,</text><text x="26" y="128" ${HAND} font-size="56" fill="#1b1b1b">back in the budget</text></g>
      <g transform="translate(620 680) rotate(-10)"><circle r="78" fill="none" stroke="#1b6b3e" stroke-width="6" opacity=".85"/><circle r="66" fill="none" stroke="#1b6b3e" stroke-width="2" opacity=".85"/><text y="16" text-anchor="middle" ${TYPE} font-size="52" fill="#1b6b3e">-39%</text><text y="46" text-anchor="middle" ${TYPE} font-size="14" letter-spacing="3" fill="#1b6b3e">CLOUD SPEND</text></g>
      ${pins.map(([x, y]) => pin(x, y)).join("")}
      <text x="96" y="626" ${TYPE} font-size="22" letter-spacing="3" fill="#6b6257">CASE FILE: AKELIUS</text><text x="96" y="660" ${TYPE} font-size="22" letter-spacing="3" fill="#6b6257">AWS &#8594; AZURE</text>`;
    const defs = `<filter id="mvRough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.5"/><feComposite in="SourceGraphic" operator="in"/></filter>`;
    return svg("kc-move", body, defs);
  }

    /* ---------- Akelius: open-weight LLMs on our own GPUs. A GPU card with spinning fans, the API call it answers, and the pods it runs ---------- */
  function weights() {
    const fan = (cx, cy, dur) => `<g transform="translate(${cx} ${cy})"><circle r="118" fill="#0c0d10" stroke="#2c2f36" stroke-width="6"/>
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${dur}s" repeatCount="indefinite"/>
          ${Array.from({ length: 9 }, (_, k) => `<path transform="rotate(${k * 40})" d="M0 -26C30 -60 40 -96 18 -112C-6 -96 -14 -60 0 -26Z" fill="#3a3e47"/>`).join("")}</g>
        <circle r="30" fill="#1b1d22" stroke="#76b900" stroke-width="4"/><circle r="8" fill="#76b900"/></g>`;
    const fins = Array.from({ length: 30 }, (_, k) => `<rect x="${40 + k * 29}" y="26" width="10" height="278" rx="3" fill="#1c1f25"/>`).join("");
    const pins = Array.from({ length: 34 }, (_, k) => `<rect x="${150 + k * 16}" y="330" width="10" height="34" rx="2" fill="#d9a441"/>`).join("");
    const pod = (x, y, name, c) => `<g transform="translate(${x} ${y})"><rect width="350" height="74" rx="16" fill="#12161c" stroke="${c}" stroke-width="3"/>
        <image href="assets/brand/kubernetes.svg" x="16" y="13" width="48" height="48"/>
        <text x="78" y="34" ${MONO} font-size="22" fill="#fff">${name}</text>
        <circle cx="86" cy="54" r="6" fill="#3fb950"><animate attributeName="opacity" values="1;.3;1" dur="2s" repeatCount="indefinite"/></circle><text x="100" y="60" ${MONO} font-size="17" fill="#8b949e">Running &#183; nvidia-gpu:1</text></g>`;
    const req = [
      ["#58a6ff", "POST /v1/chat/completions"],
      ["#8b949e", '{ "model": "llama-3-8b",'],
      ["#8b949e", '  "messages": [ "Tap leaks', ],
      ["#8b949e", '    in the kitchen" ] }'],
      ["#3fb950", "200 OK  &#183;  38 ms to first token"],
      ["#ffc145", '{ "category": "plumbing",'],
      ["#ffc145", '  "urgency": "high" }'],
    ];
    const body = `<rect width="1600" height="1000" fill="url(#wBg)"/>
      <g opacity=".07" stroke="#fff">${Array.from({ length: 21 }, (_, k) => `<line x1="${k * 80}" y1="0" x2="${k * 80}" y2="1000"/>`).join("")}${Array.from({ length: 13 }, (_, k) => `<line x1="0" y1="${k * 80}" x2="1600" y2="${k * 80}"/>`).join("")}</g>
      <text x="84" y="140" ${POSTER} font-size="104" fill="#fff">Open weights,</text>
      <text x="84" y="246" ${POSTER} font-size="104" fill="#76b900">own GPUs.</text>
      <text x="90" y="306" ${MONO} font-size="22" letter-spacing="5" fill="#9aa4b2">KUBEAI + VLLM &#183; 800 USERS</text>
      <g transform="translate(90 370)"><rect width="560" height="350" rx="20" fill="#0b0e13" stroke="#2a3240" stroke-width="2"/>
        <circle cx="30" cy="30" r="8" fill="#ff5f56"/><circle cx="56" cy="30" r="8" fill="#ffbd2e"/><circle cx="82" cy="30" r="8" fill="#27c93f"/>
        <text x="540" y="37" text-anchor="end" ${MONO} font-size="16" fill="#5b6576">openai-compatible api</text>
        ${req.map(([c, t], k) => `<text x="30" y="${92 + k * 38}" ${MONO} font-size="22" fill="${c}" xml:space="preserve">${t}</text>`).join("")}</g>
      <g transform="translate(700 300) rotate(-4)" filter="url(#gpuShadow)">
        <rect width="940" height="330" rx="26" fill="url(#gpuBody)" stroke="#3a3e47" stroke-width="4"/>
        ${fins}
        ${fan(250, 165, 2.4)}${fan(560, 165, 3)}
        <rect x="740" y="60" width="150" height="210" rx="14" fill="#15171c" stroke="#2c2f36" stroke-width="3"/>
        <text x="815" y="130" text-anchor="middle" ${MONO} font-size="24" font-weight="600" fill="#76b900">GPU 0</text>
        <text x="815" y="168" text-anchor="middle" ${MONO} font-size="18" fill="#9aa4b2">24 GB</text>
        <text x="815" y="204" text-anchor="middle" ${MONO} font-size="18" fill="#9aa4b2">72&#176;C</text>
        <rect x="0" y="0" width="940" height="10" rx="5" fill="#76b900" opacity=".85"/>
        ${pins}
      </g>
      ${pod(830, 720, "llama-3-8b", "#ffc145")}${pod(1200, 720, "mistral-7b", "#7ee0ff")}`;
    const defs = `<radialGradient id="wBg" cx="70%" cy="20%" r="110%"><stop offset="0" stop-color="#1d2533"/><stop offset=".7" stop-color="#0b0e13"/></radialGradient>
      <linearGradient id="gpuBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4f59"/><stop offset=".5" stop-color="#2a2d34"/><stop offset="1" stop-color="#1a1c21"/></linearGradient>
      <filter id="gpuShadow" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="30" stdDeviation="30" flood-color="#000" flood-opacity=".6"/><feDropShadow dx="0" dy="0" stdDeviation="40" flood-color="#76b900" flood-opacity=".18"/></filter>`;
    return svg("kc-weights", body, defs);
  }

    /* ---------- Akelius: product owner of the letting platform. The back office bleeding off the card, and the tenant app on a phone in front ---------- */
  function letting() {
    const ink = "#111827", soft = "#6b7280", line = "#e5e7eb";
    const stat = (x, label, val, c) => `<g transform="translate(${x} 0)"><rect width="196" height="108" rx="14" fill="#fff" stroke="${line}" stroke-width="2"/><circle cx="168" cy="30" r="9" fill="${c}" opacity=".5"/><text x="18" y="36" ${SANS} font-size="16" fill="${soft}">${label}</text><text x="18" y="86" ${SANS} font-size="36" font-weight="600" fill="${ink}">${val}</text></g>`;
    const nav = ["Dashboard", "Properties", "Units", "Tenants", "Leases", "Repairs", "Viewings"];
    const status = { Open: "#ef4444", Scheduled: "#f59e0b", Done: "#10b981" };
    const rows = [["B-12 / 3.1", "Kitchen tap leaking", "Scheduled"], ["A-04 / 1.2", "Heating not warm", "Open"], ["C-07 / 2.4", "Window seal", "Done"], ["B-02 / 0.3", "Door intercom", "Open"]];
    const table = rows.map(([u, issue, st], k) => `<g transform="translate(0 ${54 + k * 56})"><line x1="0" y1="-30" x2="780" y2="-30" stroke="${line}" stroke-width="2"/>
        <text x="22" y="4" ${MONO} font-size="17" fill="${soft}">${u}</text><text x="190" y="4" ${SANS} font-size="19" fill="${ink}">${issue}</text>
        <rect x="560" y="-18" width="${st.length * 11 + 34}" height="30" rx="15" fill="${status[st]}" opacity=".14"/><circle cx="576" cy="-3" r="5" fill="${status[st]}"/><text x="588" y="3" ${SANS} font-size="16" font-weight="600" fill="${status[st]}">${st}</text></g>`).join("");
    const tile = (x, y, label, icon, hi) => `<g transform="translate(${x} ${y})"><rect width="176" height="120" rx="20" fill="${hi ? "#ffd84d" : "#fff"}" stroke="${hi ? "#111" : line}" stroke-width="2"/>${icon}<text x="18" y="100" ${SANS} font-size="19" font-weight="600" fill="${ink}">${label}</text></g>`;
    const P = 1080;
    const phone = `<g transform="translate(${P} 300)" filter="url(#letShadow)">
        <rect width="440" height="760" rx="70" fill="#c9ccd2"/><rect x="7" y="7" width="426" height="746" rx="64" fill="#1b1b1d"/>
        <rect x="19" y="19" width="402" height="730" rx="54" fill="#f7f7f4"/>
        <rect x="150" y="36" width="140" height="40" rx="20" fill="#111"/>
        <text x="58" y="66" ${SANS} font-size="21" font-weight="600" fill="#111">9:41</text>
        <g transform="translate(350 52)" fill="#111"><rect x="0" y="0" width="5" height="8" rx="1"/><rect x="7" y="-3" width="5" height="11" rx="1"/><rect x="14" y="-6" width="5" height="14" rx="1"/><rect x="26" y="-5" width="28" height="13" rx="3"/></g>
        <text x="44" y="138" font-family="Instrument Serif, serif" font-size="40" fill="#111">Hi Anna,</text>
        <text x="44" y="170" ${SANS} font-size="17" fill="${soft}">Unit 3.1 &#183; Building B</text>
        <g transform="translate(40 196)"><rect width="360" height="92" rx="20" fill="#111"/><text x="22" y="38" ${SANS} font-size="17" fill="#9ca3af">Rent for March</text><text x="22" y="72" ${SANS} font-size="26" font-weight="700" fill="#fff">Paid</text><circle cx="318" cy="46" r="22" fill="#10b981"/><path d="M307 46l8 8 15 -16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
        ${tile(40, 310, "Report an issue", `<g transform="translate(22 22)"><path d="M10 34l20 -20M26 6a10 10 0 1 0 12 12" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"/></g>`, true)}
        ${tile(224, 310, "My lease", `<g transform="translate(24 20)"><rect width="30" height="38" rx="4" fill="none" stroke="#111" stroke-width="4"/><path d="M7 12h16M7 21h16M7 30h10" stroke="#111" stroke-width="3"/></g>`)}
        ${tile(40, 446, "Messages", `<g transform="translate(22 22)"><path d="M0 4h38v26H14l-10 8v-8H0Z" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/></g>`)}
        ${tile(224, 446, "Documents", `<g transform="translate(24 20)"><path d="M0 0h22l10 10v30H0Z" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/></g>`)}
        <g transform="translate(40 588)"><rect width="360" height="100" rx="20" fill="#fff" stroke="${line}" stroke-width="2"/><text x="20" y="36" ${SANS} font-size="16" fill="${soft}">Your repair</text><text x="20" y="66" ${SANS} font-size="20" font-weight="600" fill="${ink}">Kitchen tap: plumber</text><text x="20" y="88" ${SANS} font-size="17" fill="#d97706">Thursday, 10:00</text></g>
      </g>`;
    const body = `<rect width="1600" height="1000" fill="url(#letBg)"/>
      <g transform="translate(560 120)"><path d="M0 40L44 6L88 40V92H0Z" fill="none" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/><rect x="34" y="56" width="20" height="36" fill="${ink}"/></g>
      <text x="676" y="212" ${SANS} font-size="128" font-weight="700" letter-spacing="-5" fill="${ink}">lettings</text>
      <text x="682" y="262" ${MONO} font-size="22" letter-spacing="5" fill="#4b5563">BACK OFFICE + TENANT APP &#183; AKELIUS</text>
      <g transform="translate(120 320)" filter="url(#letShadow)">
        <rect width="1300" height="760" rx="18" fill="#fff"/>
        <rect width="210" height="760" rx="18" fill="#fafafa"/><rect x="200" width="10" height="760" fill="#fafafa"/><line x1="210" y1="0" x2="210" y2="760" stroke="${line}" stroke-width="2"/>
        <rect x="22" y="26" width="40" height="40" rx="10" fill="${ink}"/><path d="M32 50l10 -8 10 8v10h-20z" fill="#fff"/><text x="76" y="54" ${SANS} font-size="22" font-weight="600" fill="${ink}">Lettings</text>
        ${nav.map((n, i) => `${i === 5 ? `<rect x="14" y="${96 + i * 46}" width="182" height="38" rx="10" fill="#eef2ff"/>` : ""}<rect x="28" y="${107 + i * 46}" width="16" height="16" rx="4" fill="none" stroke="${i === 5 ? "#4f46e5" : "#6b7280"}" stroke-width="2"/><text x="56" y="${121 + i * 46}" ${SANS} font-size="19" fill="${i === 5 ? "#4f46e5" : "#374151"}">${n}</text>`).join("")}
        <text x="244" y="66" ${SANS} font-size="30" font-weight="600" fill="${ink}">Repairs</text>
        <rect x="540" y="36" width="340" height="44" rx="22" fill="#f9fafb" stroke="${line}" stroke-width="2"/><text x="572" y="65" ${SANS} font-size="18" fill="#9ca3af">Search units, tenants</text>
        <g transform="translate(244 106)">${stat(0, "Occupied", "96%", "#10b981")}${stat(212, "Open repairs", "24", "#ef4444")}${stat(424, "Viewings", "37", "#4f46e5")}${stat(636, "Rent paid", "98%", "#f59e0b")}</g>
        <g transform="translate(244 256)"><rect width="830" height="300" rx="14" fill="#fff" stroke="${line}" stroke-width="2"/>
          <text x="22" y="34" ${MONO} font-size="14" letter-spacing="2" fill="#9ca3af">UNIT</text><text x="212" y="34" ${MONO} font-size="14" letter-spacing="2" fill="#9ca3af">ISSUE</text><text x="582" y="34" ${MONO} font-size="14" letter-spacing="2" fill="#9ca3af">STATUS</text>
          <g transform="translate(0 32)">${table}</g></g>
      </g>
      ${phone}`;
    const defs = `<linearGradient id="letBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d4f4"/><stop offset=".55" stop-color="#ece3fb"/><stop offset="1" stop-color="#d9e4fb"/></linearGradient>
      <filter id="letShadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#4c1d95" flood-opacity=".16"/></filter>`;
    return svg("kc-let", body, defs);
  }

    /* ---------- diconium: the data marketplace, drawn as an online shop where datasets are the products ---------- */
  function data() {
    const ink = "#1c1917", soft = "#78716c", line = "#e7e5e4";
    const thumbs = {
      bars: (c) => [40, 70, 52, 96, 80, 120].map((h, k) => `<rect x="${44 + k * 34}" y="${150 - h}" width="22" height="${h}" rx="4" fill="#fff" opacity=".9"/>`).join(""),
      line: () => `<path d="M30 130L80 100L120 112L170 64L220 80L250 40" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
      map: () => `<path d="M40 60l60 -20 60 20 60 -20v100l-60 20 -60 -20 -60 20z" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><circle cx="140" cy="86" r="12" fill="#fff"/>`,
      grid: () => Array.from({ length: 12 }, (_, k) => `<rect x="${50 + (k % 4) * 46}" y="${40 + Math.floor(k / 4) * 38}" width="38" height="30" rx="5" fill="#fff" opacity="${0.45 + (k % 3) * 0.2}"/>`).join(""),
    };
    /** A dataset as a shop listing: picture, name, seller, rating and format, then the buy button (request access). */
    const item = (x, y, name, by, kind, bg, rating, fmt, btn) => `<g transform="translate(${x} ${y})">
        <rect width="280" height="440" rx="18" fill="#fff" stroke="${line}" stroke-width="2"/>
        <rect x="12" y="12" width="256" height="170" rx="12" fill="${bg}"/><g transform="translate(12 12)">${thumbs[kind]()}</g>
        <text x="20" y="224" ${SANS} font-size="24" font-weight="700" fill="${ink}">${name}</text>
        <text x="20" y="256" ${SANS} font-size="17" fill="${soft}">by ${by}</text>
        <text x="20" y="292" ${SANS} font-size="19" fill="#f59e0b">&#9733;&#9733;&#9733;&#9733;&#9733;</text><text x="126" y="292" ${SANS} font-size="17" fill="${soft}">${rating}</text>
        <rect x="20" y="310" width="${fmt.length * 10 + 24}" height="30" rx="8" fill="#f5f5f4"/><text x="32" y="331" ${MONO} font-size="15" fill="${soft}">${fmt}</text>
        <rect x="20" y="362" width="240" height="56" rx="28" fill="${btn === "Request access" ? "#111" : "#fff"}" stroke="#111" stroke-width="2"/>
        <text x="140" y="398" text-anchor="middle" ${SANS} font-size="20" font-weight="600" fill="${btn === "Request access" ? "#fff" : "#111"}">${btn}</text></g>`;
    const chip = (x, t, on) => `<g transform="translate(${x} 0)"><rect width="${t.length * 12 + 40}" height="44" rx="22" fill="${on ? "#111" : "#fff"}" stroke="${on ? "#111" : line}" stroke-width="2"/><text x="20" y="29" ${SANS} font-size="18" fill="${on ? "#fff" : ink}">${t}</text></g>`;
    const body = `<rect width="1600" height="1000" fill="#f3ede1"/>
      <text x="80" y="140" ${POSTER} font-size="110" fill="${ink}">Shop for data.</text>
      <text x="86" y="200" ${MONO} font-size="24" letter-spacing="5" fill="${soft}">DATA INGEST PLATFORM ON AWS</text>
      <g transform="translate(80 250)" filter="url(#dShadow)">
        <rect width="1600" height="800" rx="20" fill="#fafaf9"/>
        <rect width="1600" height="54" rx="20" fill="#e7e5e4"/><rect y="34" width="1600" height="20" fill="#e7e5e4"/>
        <circle cx="30" cy="27" r="8" fill="#ff5f56"/><circle cx="56" cy="27" r="8" fill="#ffbd2e"/><circle cx="82" cy="27" r="8" fill="#27c93f"/>
        <rect x="420" y="12" width="520" height="30" rx="15" fill="#fafaf9"/><text x="680" y="33" text-anchor="middle" ${MONO} font-size="15" fill="${soft}">data.market / browse</text>
        <g transform="translate(36 84)"><rect width="44" height="44" rx="12" fill="#111"/><path d="M22 10l12 12-12 12-12-12z" fill="#ffc145"/><text x="58" y="31" ${SANS} font-size="24" font-weight="700" fill="${ink}">datamarket</text></g>
        <rect x="320" y="82" width="620" height="50" rx="25" fill="#fff" stroke="${line}" stroke-width="2"/><circle cx="352" cy="107" r="10" fill="none" stroke="${soft}" stroke-width="3"/><path d="M359 114l8 8" stroke="${soft}" stroke-width="3" stroke-linecap="round"/><text x="378" y="114" ${SANS} font-size="19" fill="#a8a29e">Search 240 datasets</text>
        <g transform="translate(1000 84)"><path d="M0 8h10l8 26h30l8 -20H14" fill="none" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><circle cx="22" cy="42" r="4" fill="${ink}"/><circle cx="44" cy="42" r="4" fill="${ink}"/><circle cx="56" cy="4" r="14" fill="#ef4444"/><text x="56" y="10" text-anchor="middle" ${SANS} font-size="16" font-weight="700" fill="#fff">2</text></g>
        <g transform="translate(36 160)">${chip(0, "All", true)}${chip(84, "Sales", false)}${chip(208, "Aftersales", false)}${chip(380, "Logistics", false)}${chip(536, "Fleet", false)}</g>
        <g transform="translate(36 236)">
          ${item(0, 0, "Sales by market", "Sales Ops", "bars", "#e0603a", "4.9", "parquet", "Request access")}
          ${item(300, 0, "Service events", "Aftersales", "line", "#2f7fd0", "4.7", "parquet", "In your cart")}
          ${item(600, 0, "Parts master", "Logistics", "grid", "#8a4fd0", "4.8", "csv", "Request access")}
          ${item(900, 0, "Dealer map", "Network", "map", "#1f8a5b", "4.6", "geojson", "Approved")}
          ${item(1200, 0, "Fleet telemetry", "Connected car", "line", "#d09a2f", "4.8", "parquet", "Request access")}
        </g>
      </g>`;
    const defs = `<filter id="dShadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#57432a" flood-opacity=".2"/></filter>`;
    return svg("kc-data", body, defs);
  }

  /* ---------- Berlin: a small one-way boarding pass laid over the photo ---------- */
  function berlinExtras() {
    const r = rng(2021), ink = "#14223f", red = "#c8142c", W = 640, H = 300, stub = 470;
    const f = (x, y, t, v, c = ink) => `<text x="${x}" y="${y}" ${MONO} font-size="13" letter-spacing="2" fill="${ink}" opacity=".55">${t}</text><text x="${x}" y="${y + 24}" ${MONO} font-size="20" font-weight="600" fill="${c}">${v}</text>`;
    const body = `<defs><mask id="bpCut"><rect width="${W}" height="${H}" rx="16" fill="#fff"/><circle cx="${stub}" cy="0" r="16" fill="#000"/><circle cx="${stub}" cy="${H}" r="16" fill="#000"/></mask></defs>
      <g transform="translate(80 520) rotate(-4)">
        <rect x="6" y="14" width="${W}" height="${H}" rx="16" fill="#000" opacity=".3"/>
        <g mask="url(#bpCut)">
          <rect width="${W}" height="${H}" fill="#fbf7ee"/><rect width="${W}" height="50" fill="${red}"/>
          <text x="22" y="33" ${MONO} font-size="20" font-weight="600" letter-spacing="6" fill="#fff">ONE WAY</text>
          <text x="${stub - 20}" y="33" text-anchor="end" ${MONO} font-size="14" letter-spacing="3" fill="#fff" opacity=".85">BOARDING PASS</text>
          <text x="${stub + 18}" y="33" ${MONO} font-size="14" letter-spacing="3" fill="#fff">STUB</text>
          ${f(22, 76, "PASSENGER", "AJROT / KARTIK")}
          <text x="20" y="178" ${POSTER} font-size="72" fill="${ink}">BLR</text>
          <text x="${stub - 22}" y="178" text-anchor="end" ${POSTER} font-size="72" fill="${ink}">BER</text>
          <line x1="176" y1="152" x2="296" y2="152" stroke="${ink}" stroke-width="3" stroke-dasharray="8 7"/>
          <text x="22" y="200" ${MONO} font-size="12" letter-spacing="2" fill="${ink}" opacity=".65">BANGALORE</text>
          <text x="${stub - 22}" y="200" text-anchor="end" ${MONO} font-size="12" letter-spacing="2" fill="${ink}" opacity=".65">BERLIN</text>
          ${f(22, 232, "DATE", "OCT 21")}${f(130, 232, "GATE", "B-21")}${f(230, 232, "SEAT", "ONE WAY", red)}
          ${barcode(r, 352, 236, 100, 40, ink)}
          <line x1="${stub}" y1="16" x2="${stub}" y2="${H - 16}" stroke="${ink}" stroke-opacity=".35" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>
          ${f(stub + 18, 76, "TO", "BERLIN")}
          ${block2d(r, stub + 18, 130, 136, 80, 8, ink)}
          ${barcode(r, stub + 18, 226, 136, 52, ink)}
        </g>
      </g>`;
    return `<svg class="over" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
  }

  /* ---------- The toolkit: the hero sticker, then every tool as an ordered label ---------- */
  function kit() {
    const r = rng(808);
    const burst = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, rad = i % 2 ? r2 : r1; return `${(Math.cos(a) * rad).toFixed(1)},${(Math.sin(a) * rad).toFixed(1)}`; }).join(" ");
    const pattern = Array.from({ length: 34 }, () => {
      const x = r() * 1600, y = r() * 1000, s = 26 + r() * 40, a = r() * 90;
      return `<polygon transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${a.toFixed(0)})" points="${burst(4, s, s * 0.22)}"/>`;
    }).join("");
    const hero = `<g transform="translate(330 500) rotate(-6) scale(.84)" filter="url(#stk)">
        <rect x="-250" y="-200" width="500" height="400" rx="46" fill="#fff" stroke="#fff" stroke-width="30" stroke-linejoin="round"/>
        <rect x="-250" y="-200" width="500" height="400" rx="46" fill="#111"/>
        <text x="-210" y="-140" ${MONO} font-size="20" letter-spacing="3" fill="#fff" opacity=".8">SERIES NO. K-08-YRS</text>
        <text x="210" y="-140" text-anchor="end" ${MONO} font-size="20" fill="#ffc145">#001</text>
        <text x="0" y="-26" text-anchor="middle" ${POSTER} font-size="104" fill="#fff">Kartik's</text>
        <rect x="-210" y="0" width="420" height="96" rx="10" fill="#fff"/>
        <text x="0" y="76" text-anchor="middle" ${SANS} font-size="82" font-weight="900" letter-spacing="-2" fill="#111">TOOLKIT</text>
        <text x="-210" y="138" ${MONO} font-size="18" letter-spacing="2" fill="#fff" opacity=".8">60+ TOOLS · 3 CLOUDS</text>
        ${barcode(rng(31), -210, 152, 230, 30, "#fff")}
        <text x="210" y="178" text-anchor="end" ${MONO} font-size="18" letter-spacing="2" fill="#ffc145">2018 → NOW</text>
      </g>`;
    /* the labels: four shelves, in the order of the CV's core competencies, each tag a small die-cut sticker */
    const groups = [
      ["01  CLOUD &amp; NETWORKING", "#1f5fa8", ["AWS", "Azure", "GCP", "Control Tower", "EKS", "AKS", "Lambda", "PrivateLink"]],
      ["02  IAC, KUBERNETES &amp; CI/CD", "#7b42bc", ["Terraform", "AWS CDK", "Helm", "FluxCD", "ArgoCD", "Kyverno", "Karpenter", "GitHub Actions"]],
      ["03  AI PLATFORM", "#01896f", ["Bedrock AgentCore", "MCP", "Azure OpenAI", "AI Foundry", "vLLM", "KubeAI"]],
      ["04  SECURITY &amp; OPERATIONS", "#111", ["Keycloak", "OAuth2 / OIDC", "Entra", "Prometheus", "Grafana", "Datadog", "FinOps"]],
    ];
    const X0 = 780, X1 = 1560, FS = 23, H = 48;
    let y = 96, labels = "";
    groups.forEach(([head, c, items], gi) => {
      labels += `<text x="${X0}" y="${y}" ${MONO} font-size="19" font-weight="600" letter-spacing="4" fill="#111">${head}</text>`;
      y += 22;
      let x = X0;
      items.forEach((t, k) => {
        const w = t.length * FS * 0.56 + 40;
        if (x + w > X1) { x = X0; y += H + 16; }
        const rot = ((gi * 7 + k * 3) % 5) - 2;
        labels += `<g transform="translate(${(x + w / 2).toFixed(0)} ${y + H / 2}) rotate(${rot})"><rect x="${-w / 2}" y="${-H / 2}" width="${w}" height="${H}" rx="12" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round" filter="url(#stk)"/><rect x="${-w / 2}" y="${-H / 2}" width="${w}" height="${H}" rx="12" fill="${c}"/><text y="${FS * 0.35}" text-anchor="middle" ${SANS} font-size="${FS}" font-weight="700" fill="#fff">${t}</text></g>`;
        x += w + 22;
      });
      y += H + 64;
    });
    const body = `<rect width="1600" height="1000" fill="#ff7eb6"/>
      <g fill="#fff" opacity=".55">${pattern}</g>
      <text x="76" y="150" ${POSTER} font-size="124" fill="#111">The toolkit.</text>
      <text x="82" y="206" ${MONO} font-size="24" letter-spacing="6" fill="#111" opacity=".8">EIGHT YEARS, IN ORDER</text>
      ${hero}${labels}`;
    const defs = `<filter id="stk" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#3a0b22" flood-opacity=".3"/></filter>`;
    return svg("kc-kit", body, defs);
  }

  const C = { kit: kit(), pec: pec(), pass: pass(), bus: bus(), clusters: clusters(), mcp: mcp(), move: move(), weights: weights(), letting: letting(), data: data() };

  /** A photo cover: the word sits between the photo and its cut-out, so the person stands in front of it. */
  const plateK = (name, word, extra = "") => `<div class="cover plate k-${name}"><img class="full" src="assets/kcover/${name}.jpg" alt=""><span class="word">${word}</span><img class="full fg" src="assets/kcover/${name}.jpg" style="-webkit-mask-image:url(assets/kcover/${name}-mask.png);mask-image:url(assets/kcover/${name}-mask.png)" alt="">${extra}</div>`;
  window.KSTORIES = [
    { title: "Where it all began", meta: "Punjab Engineering College, Chandigarh", cover: C.pec },
    { title: "Research on the Riviera", meta: "Research intern, Inria (Sophia Antipolis, Nice)", cover: plateK("nice", "Nice", `<span class="sub">France</span>`) },
    { title: "First badge, first on-call", meta: "Software Engineer, Amadeus Bangalore", cover: C.pass },
    { title: "The bus every booking rides", meta: "Senior Software Engineer, Amadeus", cover: C.bus },
    { title: "A one-way ticket", meta: "Bangalore to Berlin, 2021", cover: plateK("berlin", "Berlin", berlinExtras()) },
    { title: "Twenty-two clusters and counting", meta: "DevOps Specialist, Akelius", cover: C.clusters },
    { title: "Sixty-two apps, zero downtime", meta: "Akelius: AWS to Azure", cover: C.move },
    { title: "Open-weight LLMs on Kubernetes", meta: "Akelius: KubeAI, vLLM and GPU node pools", cover: C.weights },
    { title: "One app for every home", meta: "Product owner, Akelius letting platform", cover: C.letting },
    { title: "A new chapter", meta: "Senior DevOps Engineer, Diconium", cover: plateK("diconium", "Diconium") },
    { title: "A marketplace for data", meta: "Data ingest platform on AWS", cover: C.data },
    { title: "Agents, meet your tools", meta: "Now: an MCP gateway for AI agents", cover: C.mcp },
    { title: "The toolkit", meta: "Core competencies, in one tape", cover: C.kit },
  ];
})();
