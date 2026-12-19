(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  history.scrollRestoration = "manual";
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOutSoft = (t) => 1 - Math.pow(1 - t, 1.6);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // ---------- The thirteen tapes ----------
  const stories = window.KSTORIES; // titles, captions and covers live in kcovers.js

  // ---------- YouTube shorts: swap any of these for the ones you want shown ----------
  const instagram = [
    { id: "pC4bX057qBo", title: "whoiskartik", line: "Drones, dance floors, pottery, sound meditation and long city walks. The parts that aren't on my resume." },
    { id: "uMB6769jVc4", title: "burntfilm", line: "Cinematic frames." },
    { id: "AWq4gxgzEvY", title: "slice of maspalomas", line: "Sand all the way to the sky." },
    { id: "wxts8nWmAV4", title: "lost in the mountains", line: "Shot from the drone." },
    { id: "2ku-kRGBMMQ", title: "upsidedown", line: "Berlin, the other way up." },
    { id: "VsMo7yXKEYA", title: "worldspinning", line: "Dance while we still have the energy, while we can still move. Life is short, live it." },
    { id: "R87ebYV8F5M", title: "slice of newyork", line: "Lights, grids, and rooftops." },
    { id: "PfGdJA2TgmQ", title: "wedding diaries", line: "I dance at every wedding I'm invited to." },
  ];
  $("slides").innerHTML = instagram.map((p, i) => `
    <figure>
      <div class="reel"><img src="assets/shorts/${p.id}.jpg" alt="" loading="lazy"><button class="reel-out" type="button" data-yt="${p.id}"><i aria-hidden="true"></i><span>Play the short</span></button></div>
      <div class="info">
        <small>${String(i + 1).padStart(2, "0")} / ${String(instagram.length).padStart(2, "0")}</small>
        <div><h3>${p.title}</h3><p>${p.line}</p></div>
        <a href="https://youtube.com/shorts/${p.id}" target="_blank" rel="noopener">Watch on YouTube &#8599;</a>
      </div>
    </figure>`).join("");
  /** The cassette that pops up from behind a cover on hover: a grey shell with a yellow label, the tape's title written on it. */
  const cassette = (title, i) => {
    const size = Math.min(62, 1150 / title.length);
    const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="#4a4441" stroke="#2b2725" stroke-width="3"/><path d="M${x - 7} ${y}H${x + 7}" stroke="#2b2725" stroke-width="3"/>`;
    return `<svg viewBox="0 0 1000 600" aria-hidden="true">
      <rect width="1000" height="600" rx="44" fill="#66605c"/>
      <rect x="16" y="16" width="968" height="568" rx="34" fill="none" stroke="#7d7672" stroke-width="3" stroke-dasharray="2 10"/>
      <path d="M110 0H230V30H262V50H78V30H110Z" fill="#f4f1ea"/><rect x="128" y="8" width="44" height="14" rx="3" fill="#c98b6b"/>
      <path d="M770 0H890V30H922V50H738V30H770Z" fill="#f4f1ea"/><rect x="828" y="8" width="44" height="14" rx="3" fill="#c98b6b"/>
      ${screw(44, 44)}${screw(956, 44)}
      <rect x="54" y="64" width="892" height="500" rx="24" fill="#e9dc5a"/>
      <text x="96" y="118" font-family="Permanent Marker, cursive" font-size="26" fill="#2a2a2a">TITLE / SUBJECT:</text>
      <text x="96" y="192" font-family="Permanent Marker, cursive" font-size="${size.toFixed(0)}" fill="#111">${title}</text>
      <path d="M96 210H780" stroke="#b5352b" stroke-width="3"/><path d="M96 262H780" stroke="#b5352b" stroke-width="3"/>
      <g transform="translate(806 84) rotate(-3)" fill="none" stroke="#b5352b" stroke-width="4"><rect width="122" height="120"/><text x="61" y="30" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="15" fill="#b5352b" stroke="none">NOISE</text><text x="61" y="50" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="15" fill="#b5352b" stroke="none">REDUCTION</text><rect x="22" y="62" width="28" height="28"/><rect x="72" y="62" width="28" height="28"/><text x="36" y="112" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="14" fill="#b5352b" stroke="none">ON</text><text x="86" y="112" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="14" fill="#b5352b" stroke="none">OFF</text></g>
      <text x="830" y="250" font-family="Permanent Marker, cursive" font-size="40" fill="#b5352b">${String(i + 1).padStart(2, "0")}</text>
    </svg>`;
  };
  // the film runs in front of tapes 4, 7 and 10, so they get no pop-up cassette to collide with it
  const FILM_CROSSES = [3, 6, 9];
  const rail = $("rail");
  const lines = window.CAPTIONS;
  // read mode has no scrolling, so a longer note simply sets a little smaller to fit its card
  const readSize = (l) => {
    const n = l.reduce((sum, x) => sum + x[1].length, 0);
    return n > 700 ? 0.77 : n > 480 ? 0.92 : 1;
  };
  rail.innerHTML = stories.map((s, i) => `
    <article class="card">
      <div class="shot">${FILM_CROSSES.includes(i) ? "" : `<div class="pop" aria-hidden="true">${cassette(s.title, i)}</div>`}<div class="flipper">
        <div class="face front">
          ${s.cover}
          <span class="tapeno">Tape ${String(i + 1).padStart(2, "0")}</span>
          <button class="key note${i ? "" : " first"}" type="button" aria-label="Play voice note: ${s.title}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></i><span>Hear it</span></button>
          <button class="read" type="button" aria-label="Read this note: ${s.title}">Read it</button>
        </div>
        <div class="face back" inert>
          <p class="tag"><span>Tape ${String(i + 1).padStart(2, "0")}</span><span class="clock"></span></p>
          <div class="lines" style="--read:${readSize(lines[i])}"><div class="script">${lines[i].map(([, text, times]) => `<span>${text.split(" ").map((word, k) => `<i style="--d:${times[k]}s">${word}</i>`).join(" ")} </span>`).join("")}</div></div>
          <button class="key note close" type="button"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg></i><span>Stop</span></button>
          <i class="bar" aria-hidden="true"></i>
        </div>
      </div>${i ? "" : `<p class="hear-note" aria-hidden="true">start<br> here<svg viewBox="0 0 60 30" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8C18 24 34 26 52 16"/><path d="M43 9L53 16L44 25"/></svg></p>`}</div>
      <h3>${s.title}</h3>
      <p>${s.meta}</p>
    </article>`).join("");
  const N = stories.length;
  const cards = [...rail.children];
  // the last two tapes leave the rail and stack below it, so the film can wind down past them
  $("moreA").append(cards[N - 2]);
  $("moreB").append(cards[N - 1]);
  const railCards = cards.slice(0, N - 2);
  const scripts = cards.map((c) => c.querySelector(".script"));

  // ---------- The reel: a 35mm film strip that runs behind the page, and in front of it once or twice ----------
  const tapeBack = $("tape"), tapeFront = $("tapeFront");
  const layers = [tapeBack.getContext("2d"), tapeFront.getContext("2d")];
  const STEP = 4;
  let px = new Float32Array(0), py = px, nx = px, ny = px, front = new Uint8Array(0), count = 0, stripH = 76;
  let filmSteps = [], filmAt = new Float32Array(0), filmW = 1, pitch = 118, textMasks = [];

  // every frame of the reel lives in one contact sheet: 67 different photos, ordered so look-alikes sit far apart
  const FRAMES = 67, SHEET_COLS = 10, CELL_W = 378, CELL_H = 180;
  const sheet = new Image();
  sheet.src = "assets/reel/strip.webp";

  // painted once at high resolution; every frame of scrolling only samples it
  function paintFilm() {
    const H = stripH, n = FRAMES;
    pitch = Math.round(H * 1.56);
    filmW = pitch * n;
    const extra = 64; // the thin end samples long slices, so a slice can run this far past the seam
    const S = 3;
    const film = document.createElement("canvas");
    film.width = Math.ceil((filmW + extra) * S);
    film.height = Math.round(H * S);
    const g = film.getContext("2d");
    g.roundRect ??= g.rect; // older Safari: square corners rather than a page that won't start
    g.scale(S, S);
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, "#1d1712"); base.addColorStop(0.5, "#120e0b"); base.addColorStop(1, "#1d1712");
    const paint = (ox, shown) => {
      g.save();
      g.translate(ox, 0);
      g.fillStyle = base;
      g.fillRect(0, 0, filmW, H);
      const m = H * 0.17, fh = H - m * 2;
      for (let i = 0; i < shown; i++) {
        const x = i * pitch + 7, w = pitch - 14;
        g.save();
        g.beginPath();
        g.roundRect(x, m, w, fh, 3);
        g.clip();
        if (sheet.naturalWidth) {
          g.filter = "saturate(.92) contrast(1.04) sepia(.1)";
          g.drawImage(sheet, (i % SHEET_COLS) * CELL_W, Math.floor(i / SHEET_COLS) * CELL_H, CELL_W, CELL_H, x, m, w, fh);
          g.filter = "none";
        } else {
          g.fillStyle = "#3a2c22";
          g.fillRect(x, m, w, fh);
        }
        g.fillStyle = "rgba(255,190,110,.07)";
        g.fillRect(x, m, w, fh);
        g.restore();
        // the printed edge markings between the holes
        g.fillStyle = "#e9a94b";
        g.font = `${Math.max(4, H * 0.075)}px "Geist Mono", monospace`;
        g.textBaseline = "middle";
        g.save();
        g.translate(i * pitch + 3.4, H / 2);
        g.rotate(-Math.PI / 2);
        g.textAlign = "center";
        g.fillText(`KA 2018  ${String(i + 1).padStart(2, "0")}A`, 0, 0);
        g.restore();
      }
      g.restore();
    };
    paint(0, n);
    paint(filmW, 1); // the seam repeats so a slice can run past the end
    // sprocket holes, punched right through
    g.globalCompositeOperation = "destination-out";
    const hole = Math.max(3.6, H * 0.075), hh = H * 0.085, gap = pitch / 8;
    for (let x = gap / 2; x < filmW + extra; x += gap) {
      for (const y of [H * 0.045, H - H * 0.045 - hh]) {
        g.beginPath();
        g.roundRect(x - hole / 2, y, hole, hh, 1.2);
        g.fill();
      }
    }
    g.globalCompositeOperation = "source-atop";
    // the gloss along the base, and the odd hairline scratch
    const gloss = g.createLinearGradient(0, 0, 0, H);
    gloss.addColorStop(0, "rgba(255,255,255,.2)"); gloss.addColorStop(0.1, "rgba(255,255,255,.03)");
    gloss.addColorStop(0.5, "rgba(255,255,255,0)"); gloss.addColorStop(0.9, "rgba(255,255,255,.03)"); gloss.addColorStop(1, "rgba(255,255,255,.14)");
    g.fillStyle = gloss;
    g.fillRect(0, 0, filmW + extra, H);
    g.strokeStyle = "rgba(255,240,220,.06)";
    g.lineWidth = 0.4;
    for (let i = 0; i < 22; i++) {
      const x = (i * 97) % filmW;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, H); g.stroke();
    }
    // the strip leaves the slot as a miniature of itself, so keep a ladder of half-size copies and sample
    // the one closest to the size on screen. Each is cut into tiles: one canvas this long is wider than a
    // graphics card can hold, and the browser would redraw it the slow way on every frame of scrolling
    filmSteps = [];
    for (let big = film, scale = S; ; scale /= 2) {
      filmSteps.push({ tiles: cutTiles(big), scale, height: big.height });
      if (big.height <= 10) break;
      const next = document.createElement("canvas");
      next.width = Math.ceil(big.width / 2);
      next.height = Math.ceil(big.height / 2);
      const n2 = next.getContext("2d");
      n2.imageSmoothingQuality = "high";
      n2.drawImage(big, 0, 0, next.width, next.height);
      big = next;
    }
  }
  const TILE = 4096, TILE_LAP = 256, TILE_STRIDE = TILE - TILE_LAP; // the overlap is longer than any one slice
  function cutTiles(big) {
    const tiles = [];
    for (let x = 0; x < big.width; x += TILE_STRIDE) {
      const t = document.createElement("canvas");
      t.width = Math.min(TILE, big.width - x);
      t.height = big.height;
      t.getContext("2d").drawImage(big, -x, 0);
      tiles.push(t);
    }
    return tiles;
  }
  sheet.addEventListener("load", () => { paintFilm(); wake(); });

  function buildTape(box, cardList, parts2) {
    const narrow = vw <= 760;
    // a phone resizes every time its address bar slides away, so only repaint when the strip really changes
    if (stripH !== (narrow ? 46 : 76) || !filmSteps.length) {
      stripH = narrow ? 46 : 76;
      paintFilm();
    }
    const shot = (c) => box(c.querySelector(".shot")), first = shot(cardList[0]), whole = box(cardList[0]);
    // the strip's home in the rail: a long, slow line under the captions
    const tallest = Math.max(...cardList.map((c) => box(c).h));
    const band = Math.min(whole.y + tallest + stripH * 0.95, parts2.worksEnd - stripH * 0.7);
    // it leaves the slot square to the cassette's edge, then bends away to the right
    const slot = window.cassette3d?.mouth, ready = slot && slot.y > 0;
    const start = ready ? [slot.x, slot.y - 8, 0] : [vw / 2, vh * 0.72, 0];
    const pts = [start, [start[0] - vw * 0.012, start[1] + vh * 0.09, 0], [start[0] + vw * 0.03, start[1] + vh * 0.2, 0]];
    const c0 = first.x + first.w * 0.86;
    pts.push([Math.max(c0, vw * 0.6), parts2.worksTop + 40, 0], [c0, first.y + first.h * 0.6, 0], [c0 + 6, band + 26, 0], [first.x + first.w + 30, band + 32, 0], [first.x + first.w * 1.3, band + 24, 0]);
    cardList.forEach((c, i) => {
      if (i === 0) return;
      const r = shot(c), wave = i % 2 ? 12 : -12;
      // the card after a loop already has the strip landing on its right, so it must not double back
      if (narrow || (i !== 3 && i !== 6 && i !== 9)) pts.push([r.x + r.w * 0.5, band + wave, 0]);
      const n = cardList[i + 1] && shot(cardList[i + 1]);
      if (!narrow && n && (i === 2 || i === 5 || i === 8)) {
        // straight up behind this card, a wide arc over the gap, straight down across the next.
        // it always crosses a card's top and bottom edges square on, well clear of its sides
        const up = r.x + r.w * 0.88, down = n.x + n.w * 0.84;
        pts.push([r.x + r.w * 0.8, band + 8, 0], [up, band - 30, 0], [up, r.y + r.h * 0.5, 0], [up, r.y - 14, 0], [(up + down) / 2, r.y - 66, 1], [down, r.y - 14, 1],
          [down, r.y + r.h * 0.5, 1], [down, band - 30, 1], [n.x + n.w * 0.92, band + 30, 0], [n.x + n.w + 20, band + 36, 0], [n.x + n.w * 1.4, band + 26, 0]);
      }
    });
    const S = railRun, m = box(parts2.media), head = box(parts2.head), row = box(parts2.posts), words = box(parts2.words);
    const ring = box(parts2.keep), shelf = box(parts2.shelf), about = box(parts2.about), sk = box(parts2.sketch);
    // past the rail: diagonally behind the keep-scrolling circle, then behind the video,
    // a long sweep left, down past the heading, across behind the posts, behind the bookshelf,
    // diagonally behind the sketchbook, past the about text, and away under the footer. On a phone the margins shrink, so the film slips off the side instead
    const sweep = (Math.max(m.y + m.h, words.y + words.h) + head.y) / 2, k = Math.min(1, vw / 1280);
    const rcx = S + ring.x + ring.w / 2, rcy = ring.y + ring.h / 2;
    // the two stacked tapes, current project on the right and the toolkit lower left: the film swings down past the first,
    // runs behind it, loops out to the left and drops onto the second, runs behind that too, then swings back to the circle
    const a = box(parts2.moreA), b = box(parts2.moreB);
    if (narrow) {
      pts.push([S + a.x + a.w * 1.06, a.y - 40, 0], [S + a.x + a.w * 0.96, a.y + a.h * 0.72, 0], [S + a.x + a.w * 0.5, a.y + a.h * 0.8, 0], [S + a.x + a.w * 0.04, a.y + a.h * 0.72, 0],
        [S + a.x - 20, a.y + a.h + 90, 0], [S + b.x + b.w * 0.04, b.y + b.h * 0.72, 0], [S + b.x + b.w * 0.5, b.y + b.h * 0.8, 0], [S + b.x + b.w * 0.96, b.y + b.h * 0.72, 0],
        [S + b.x + b.w + 20, b.y + b.h + 120, 0]);
    } else {
      pts.push([S + a.x + a.w * 0.62, a.y - 110, 0], [S + a.x + a.w + 70 * k, a.y + a.h * 0.12, 0], [S + a.x + a.w * 0.92, a.y + a.h * 0.74, 0],
        [S + a.x + a.w * 0.5, a.y + a.h * 0.8, 0], [S + a.x + a.w * 0.08, a.y + a.h * 0.74, 0], [S + a.x - 90 * k, a.y + a.h + 40, 0],
        [S + (a.x + b.x + b.w) / 2, b.y - 120, 0], [S + b.x + b.w + 60 * k, b.y + b.h * 0.2, 0], [S + b.x + b.w * 0.92, b.y + b.h * 0.74, 0],
        [S + b.x + b.w * 0.5, b.y + b.h * 0.8, 0], [S + b.x + b.w * 0.08, b.y + b.h * 0.74, 0], [S + b.x - 70 * k, b.y + b.h + 60, 0], [S + b.x + b.w * 0.4, b.y + b.h + 200, 0]);
    }
    pts.push([rcx + ring.w * 0.55, ring.y - 50, 0], [rcx + ring.w * 0.12, rcy - ring.h * 0.12, 0], [rcx - ring.w * 0.12, rcy + ring.h * 0.12, 0], [rcx - ring.w * 0.5, ring.y + ring.h + 40, 0]);
    if (narrow) pts.push([S + vw * 0.3, ring.y + ring.h + 160, 0], [S + vw + 40, m.y - 20, 0], [S + vw + 50, m.y + m.h + 30, 0]);
    else pts.push([S + m.x + m.w * 0.1, m.y - 60, 0], [S + m.x + m.w * 0.72, m.y + m.h * 0.3, 0], [S + m.x + m.w * 0.46, m.y + m.h + 20, 0]);
    const margin = narrow ? vw + 40 : Math.max(shelf.x + shelf.w + 44, vw - 60 * k);
    pts.push([S + vw * 0.34, sweep, 0], [S + vw * 0.1, sweep + 20, 0], [S - 170 * k, head.y + 40, 0], [S - 210 * k, row.y + row.h * 0.4, 0], [S - 90 * k, row.y + row.h * 0.74, 0],
      [S + vw * 0.2, row.y + row.h * 0.8, 0], [S + vw * 0.5, row.y + row.h * 0.62, 0], [S + vw * 0.8, row.y + row.h * 0.72, 0], [S + vw + 60 * k, row.y + row.h * 0.92, 0],
      [S + margin, shelf.y - 40, 0], [S + shelf.x + shelf.w * 0.8, shelf.y + shelf.h * 0.62, 0], [S + shelf.x + shelf.w * 0.4, shelf.y + shelf.h * 0.7, 0], [S + shelf.x + shelf.w * 0.1, shelf.y + shelf.h * 0.62, 0], [S + (narrow ? -40 : shelf.x - 60 * k), shelf.y + shelf.h + 90, 0], [S + (narrow ? -40 : sk.x + sk.w * 0.02), sk.y + sk.h * 0.34, 0], [S + (narrow ? vw * 0.5 : sk.x + sk.w * 0.55), sk.y + sk.h * 0.5, 0], [S + (narrow ? vw + 40 : sk.x + sk.w + 70 * k), sk.y + sk.h * 0.86, 0], [S + (narrow ? vw * 0.6 : vw * 0.5), sk.y + sk.h + 190, 0], [S + (narrow ? vw + 40 : vw - 90 * k), about.y + about.h * 0.22, 0], [S + (narrow ? vw + 40 : vw - 110 * k), about.y + about.h * 0.6, 0], [S + vw * 0.72, parts2.closer + 52, 0],
      [S + vw * 0.42, parts2.closer + 66, 0], [S + vw * 0.09, parts2.closer + vh * 0.2, 0], [S + vw * 0.11, parts2.foot - 170, 0], [S + vw * 0.26, parts2.foot + 60, 0]);

    // Catmull-Rom through the anchors, resampled at even steps
    const xs = [pts[0][0]], ys = [pts[0][1]], fr = [0];
    let run = 0, qx = pts[0][0], qy = pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, t2 = t * t, t3 = t2 * t;
        const cx = 0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3);
        const cy = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3);
        run += Math.hypot(cx - qx, cy - qy);
        qx = cx; qy = cy;
        if (run >= STEP) { xs.push(cx); ys.push(cy); fr.push(p1[2]); run = 0; }
      }
    }
    // round every corner: a wide running average, held still where the film leaves the slot
    const n = xs.length, R = narrow ? 18 : 34, hold0 = 60;
    let ax = Float64Array.from(xs), ay = Float64Array.from(ys);
    for (let pass = 0; pass < 5; pass++) {
      const cx = new Float64Array(n + 1), cy = new Float64Array(n + 1);
      for (let i = 0; i < n; i++) { cx[i + 1] = cx[i] + ax[i]; cy[i + 1] = cy[i] + ay[i]; }
      const bx = new Float64Array(n), by = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const r = Math.min(R, Math.floor(Math.max(0, i - hold0 * 0.2) * 0.5), n - 1 - i);
        bx[i] = (cx[i + r + 1] - cx[i - r]) / (2 * r + 1);
        by[i] = (cy[i + r + 1] - cy[i - r]) / (2 * r + 1);
      }
      ax = bx; ay = by;
    }
    // back to even spacing, so the film runs at one speed along the curve
    const ex = [ax[0]], ey = [ay[0]], ef = [0];
    let gone = 0;
    for (let i = 1; i < n; i++) {
      const seg = Math.hypot(ax[i] - ax[i - 1], ay[i] - ay[i - 1]);
      gone += seg;
      while (gone >= STEP) {
        gone -= STEP;
        const t = seg ? 1 - gone / seg : 1;
        ex.push(ax[i - 1] + (ax[i] - ax[i - 1]) * t);
        ey.push(ay[i - 1] + (ay[i] - ay[i - 1]) * t);
        ef.push(fr[i]);
      }
    }
    count = ex.length;
    px = Float32Array.from(ex); py = Float32Array.from(ey); front = Uint8Array.from(ef);
    nx = new Float32Array(count); ny = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = Math.max(0, i - 3), v = Math.min(count - 1, i + 3);
      const dx = px[v] - px[u], dy = py[v] - py[u], l = Math.hypot(dx, dy) || 1;
      nx[i] = dx / l; ny[i] = dy / l; // the direction of travel
    }
    // true perspective: where the strip is thin the frames are smaller too, so more film passes per pixel
    filmAt = new Float32Array(count);
    for (let i = 1; i < count; i++) filmAt[i] = filmAt[i - 1] + STEP / openAt(i);
  }
  const openRun = () => (vw > 760 ? 620 : 380) / STEP; // samples over which the film opens out to full size
  // how far the film has opened, 0.13 at the slot to 1 at full size
  function openAt(q) {
    const t = Math.min(1, q / openRun());
    return 0.13 + 0.87 * t * t * (3 - 2 * t);
  }

  function drawTape(top, x, reveal, mouth, creep, feeding) {
    layers[0].setTransform(dprNow, 0, 0, dprNow, 0, 0);
    layers[1].setTransform(dprNow, 0, 0, dprNow, 0, 0);
    layers[0].clearRect(0, 0, vw, vh);
    layers[1].clearRect(0, 0, vw, vh);
    if (!count || !filmSteps.length || reveal <= 0) return;
    const near = top < vh * 1.1;
    const ox = near ? mouth.x - px[0] : 0, oy = near ? mouth.y + top - py[0] : 0;
    const limit = Math.min(count - 2, Math.floor(reveal));
    const pad = stripH + 30;
    const grow = openRun();
    const pull = (q) => (q < 40 ? Math.pow(1 - q / 40, 2) : 0); // the first stretch bends to the slot
    // shadow first, as one soft line per layer
    for (const L of [0, 1]) {
      const c = layers[L];
      c.beginPath();
      let pen = false;
      for (let i = Math.round(grow * 0.75); i <= limit; i += 3) {
        const wx = px[i] - x, wy = py[i] - top;
        if (front[i] !== L || wx < -pad || wx > vw + pad || wy < -pad || wy > vh + pad) { pen = false; continue; }
        const k = pull(i);
        if (pen) c.lineTo(wx + ox * k + 5, wy + oy * k + 11); else { c.moveTo(wx + ox * k + 5, wy + oy * k + 11); pen = true; }
      }
      c.lineJoin = "round";
      c.strokeStyle = `rgba(25,18,12,${L ? 0.16 : 0.09})`;
      c.lineWidth = stripH * 0.96;
      c.stroke();
    }
    // narrow as it leaves the slot, opening out as if it is coming towards you
    const heightAt = (q) => {
      const h = stripH * openAt(q);
      return feeding ? h * Math.max(0.3, Math.min(1, (reveal - q) / 22)) : h; // the leader tapers while it is still feeding out
    };
    for (let i = 0; i <= limit;) {
      const wx = px[i] - x, wy = py[i] - top;
      if (wx < -pad || wx > vw + pad || wy < -pad || wy > vh + pad) { i++; continue; }
      const c = layers[front[i]];
      // one long slice where the strip runs straight, finer ones where it is thin or bending
      let span = 1;
      if (i >= grow) while (span < 8 && i + span < limit && front[i + span] === front[i] && nx[i] * nx[i + span] + ny[i] * ny[i + span] > 0.9999) span++;
      const j = Math.min(i + span, limit), parts = i < grow || nx[i] * nx[j] + ny[i] * ny[j] < 0.9995 ? 2 : 1;
      for (let s = 0; s < parts; s++) {
        const f = s / parts, q = i + f * span;
        const k = pull(q), h = heightAt(q);
        const ax = nx[i] + (nx[j] - nx[i]) * f, ay = ny[i] + (ny[j] - ny[i]) * f, al = Math.hypot(ax, ay) || 1;
        const sx = wx + (px[j] - px[i]) * f + ox * k, sy = wy + (py[j] - py[i]) * f + oy * k;
        const along = filmAt[i] + (filmAt[j] - filmAt[i]) * f;
        const u = (((along - creep) % filmW) + filmW) % filmW, len = STEP * span / parts + 1.4, run = len / openAt(q);
        let step = 0;
        while (step < filmSteps.length - 1 && filmSteps[step + 1].height >= h * dprNow) step++;
        const { tiles, scale, height } = filmSteps[step];
        const at = u * scale, t = Math.min(tiles.length - 1, Math.floor(at / TILE_STRIDE));
        c.setTransform(dprNow * ax / al, dprNow * ay / al, -dprNow * ay / al, dprNow * ax / al, dprNow * sx, dprNow * sy);
        if (tiles[t]) c.drawImage(tiles[t], at - t * TILE_STRIDE, 0, run * scale, height, -0.7, -h / 2, len, h); // a page opened at no size has no sane position yet, and one bad frame must not stop the site
      }
      i += span;
    }
    // the film slips under every line of text instead of crossing it
    for (const c of layers) {
      c.setTransform(dprNow, 0, 0, dprNow, 0, 0);
      c.globalCompositeOperation = "destination-out";
      for (const m of textMasks) {
        const mx = m.x - (m.inRail ? x : 0), my = m.y - top;
        if (mx < vw && my < vh && mx + m.soft.width > 0 && my + m.soft.height > 0) c.drawImage(m.soft, mx, my);
      }
      c.globalCompositeOperation = "source-over";
    }
  }

  // a soft-edged patch that hugs each line of words, measured from the text itself so it fits any screen
  const TEXT = ".lede, .hero h1, .card h3, .card > p, .lede2, .scrawl, .beyond h2, .proof header, .side em, .shelf-sec header, .shelf-detail, .about h2, .about p, .closer h2, .reach";
  const PAD = 10, BLUR = 10, EDGE = PAD + BLUR; // clear for PAD past the words, gone by EDGE
  function maskFor(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect(), soft = document.createElement("canvas");
    soft.width = r.width + EDGE * 2;
    soft.height = r.height + EDGE * 2;
    const g = soft.getContext("2d");
    g.shadowColor = "#000";
    g.shadowBlur = BLUR;
    g.shadowOffsetX = soft.width; // only the blurred shadow lands on the canvas, never the hard shape
    g.beginPath();
    for (const line of range.getClientRects()) {
      g.rect(line.left - r.left + BLUR - soft.width, line.top - r.top + BLUR, line.width + PAD * 2, line.height + PAD * 2);
    }
    g.fill();
    const waiting = el.closest(".rv:not(.in)") ? 20 : 0; // still sitting above its spot until it is revealed
    return { soft, x: r.left - EDGE, y: r.top - EDGE + waiting, inRail: !!el.closest(".rail") };
  }

  // the Story heading gets a wider patch: the film melts away from its sides, right down to the cards
  function headingMask(head, cardTop) {
    const edge = 90, soft = document.createElement("canvas");
    soft.width = head.w + edge * 2;
    soft.height = cardTop - head.y + 34;
    const g = soft.getContext("2d"), fade = g.createLinearGradient(0, 0, soft.width, 0), e = edge / soft.width;
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(e, "#000"); fade.addColorStop(1 - e, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, soft.width, soft.height);
    return { soft, x: head.x - edge, y: head.y - 34, inRail: false };
  }

  // ---------- Layout: the page is moved by hand so the cards can pin ----------
  const page = $("page"), works = $("story");
  // the pencil has to go in before the tape moves: that click is also what lets the browser play sound
  let armed = true, arming = false, tries = 0, lastTry = 0;
  // the header marks whichever section sits across the middle of the screen
  // ---------- Header: a black tab that rides the scroll, stretches as it travels, listens and catches the light.
  // The little cassette in the wordmark is geared to it. It runs on its own small loop and sleeps once everything has settled ----------
  const navBox = document.querySelector(".nav nav"), navLinks = [...navBox.querySelectorAll("a")];
  const navTab = navBox.querySelector(".tab"), navLit = navBox.querySelector(".lit"), navGhost = navBox.querySelector(".ghost");
  const navWave = navTab.querySelector(".wave"), waveCtx = navWave.getContext("2d"), navGlint = navTab.querySelector(".glint");
  const packL = $("packL"), packR = $("packR"), hubL = $("hubL"), hubR = $("hubR");
  const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let navTops = [], navOn = -1, navY = 0, lastNavY = 0, tabL = [], tabR = [], navW = 0, navWide = false, curL = 0, curR = 0, navPlaced = false, navRunning = false, navLast = 0;
  let markAngle = 0, markY = NaN, waveLevel = 0, wavePhase = 0, glintX = -40, glintOn = 0;

  // where you are as a link index plus how far you've travelled towards the next one; the tab rests while you're inside a section
  function navPos() {
    const c = navY + vh * 0.3, n = navLinks.length; // a line a third of the way down the screen decides where you are
    let i = 0;
    while (i < n - 1 && c >= navTops[i + 1]) i++;
    if (i === n - 1) return { i, f: 0 };
    const span = Math.min(vh * 0.3, (navTops[i + 1] - navTops[i]) * 0.4);
    return { i, f: clamp((c - (navTops[i + 1] - span)) / span, 0, 1) };
  }

  // the bars: a flat dotted line at rest, rippling with the scroll speed, and with a speech-like pulse while a voice note plays
  function drawWave(dt, w, speed, now) {
    const voiceLevel = playing ? 0.35 + 0.45 * Math.abs(Math.sin(now * 0.0071) * Math.sin(now * 0.0023 + 1)) : 0;
    const want = reduceMotion ? 0 : Math.max(clamp(speed / 2600, 0, 1), voiceLevel);
    waveLevel += (want - waveLevel) * (1 - Math.exp(-dt * (want > waveLevel ? 18 : 5)));
    wavePhase += dt * (2 + waveLevel * 10);
    const dpr = dprNow || 1, cw = Math.max(1, Math.round(w * dpr)), ch = Math.round(30 * dpr);
    if (navWave.width !== cw) navWave.width = cw;
    if (navWave.height !== ch) navWave.height = ch;
    waveCtx.clearRect(0, 0, cw, ch);
    waveCtx.fillStyle = "rgba(255, 255, 255, .26)";
    const n = Math.floor(w / 4);
    for (let k = 0; k < n; k++) {
      const shape = Math.sin((k / Math.max(1, n - 1)) * Math.PI); // the middle of the tab moves more than its edges
      const wobble = 0.55 + 0.45 * Math.sin(wavePhase * (1.3 + (k % 5) * 0.37) + k * 1.7);
      const h = Math.max(1, waveLevel * shape * wobble * 22);
      waveCtx.fillRect((2 + k * 4) * dpr, (15 - h / 2) * dpr, 1.2 * dpr, h * dpr);
    }
  }

  // the glint sweeps across in the direction of travel, brighter the faster the tab moves, and fades once it rests
  function glintAt(travel, dt, w) {
    const speed = Math.abs(travel) / dt;
    const want = reduceMotion ? 0 : clamp(speed / 500, 0, 1);
    glintOn += (want - glintOn) * (1 - Math.exp(-dt * (want > glintOn ? 14 : 4)));
    if (glintOn > 0.01) {
      glintX += (travel >= 0 ? 1 : -1) * Math.max(120, speed * 0.9) * dt;
      if (glintX > w + 30) glintX = -40;
      if (glintX < -40) glintX = w + 30;
    }
    navGlint.style.opacity = glintOn.toFixed(3);
    navGlint.style.transform = `translateX(${glintX.toFixed(1)}px) skewX(-20deg)`;
  }

  function navFrame(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - navLast) / 1000)); navLast = now;
    const delta = navY - lastNavY, speed = Math.abs(delta) / dt; lastNavY = navY;
    let travel = 0, settled = true;
    if (navWide && navTops.length) {
      const { i, f } = navPos(), j = Math.min(i + 1, navLinks.length - 1);
      const l = lerp(tabL[i], tabL[j], sstep(0.3, 1, f)), r = lerp(tabR[i], tabR[j], sstep(0, 0.7, f)); // the leading edge goes first
      const k = !navPlaced || reduceMotion ? 1 : 1 - Math.exp(-dt * 16);
      const before = (curL + curR) / 2;
      curL += (l - curL) * k; curR += (r - curR) * k;
      navPlaced = true;
      travel = (curL + curR) / 2 - before;
      const w = Math.max(0, curR - curL);
      navTab.style.transform = `translateX(${curL.toFixed(2)}px)`;
      navTab.style.width = `${w.toFixed(2)}px`;
      navLit.style.clipPath = `inset(4px ${(navW - curR).toFixed(2)}px 4px ${curL.toFixed(2)}px round 6px)`;
      drawWave(dt, w, speed, now);
      glintAt(travel, dt, w);
      const mid = (curL + curR) / 2;
      let best = 0;
      navLinks.forEach((a, n) => { if (Math.abs((tabL[n] + tabR[n]) / 2 - mid) < Math.abs((tabL[best] + tabR[best]) / 2 - mid)) best = n; });
      if (best !== navOn) { navOn = best; navLinks.forEach((a, n) => n === best ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")); }
      settled = Math.abs(l - curL) < 0.05 && Math.abs(r - curR) < 0.05 && waveLevel < 0.005 && glintOn < 0.005;
    }
    // the cassette's reels turn with the page scroll itself (the smoothed scroll, so a stepped wheel still turns them evenly),
    // forward going down and back going up; their tape packs shift sides from the top of the page to the end
    const reelMove = Number.isNaN(markY) ? 0 : y - markY; // the first frame starts from wherever the page already is
    markY = y;
    if (!reduceMotion) markAngle += reelMove * 0.9;
    const p = clamp(navY / Math.max(1, pageH - vh), 0, 1);
    packL.setAttribute("r", lerp(7.2, 3.4, p).toFixed(2));
    packR.setAttribute("r", lerp(3.4, 7.2, p).toFixed(2));
    hubL.setAttribute("transform", `rotate(${markAngle.toFixed(1)} 11 10)`);
    hubR.setAttribute("transform", `rotate(${(markAngle * 1.4).toFixed(1)} 23 10)`);
    if (settled && !playing && speed < 1 && Math.abs(reelMove) < 0.5) navRunning = false;
    else requestAnimationFrame(navFrame);
  }
  function navKick() {
    if (navRunning) return;
    navRunning = true;
    navLast = performance.now();
    requestAnimationFrame(navFrame);
  }
  // the grey ghost glides to whatever you point at; the first hover appears in place, later ones slide
  navLinks.forEach((a) => a.addEventListener("pointerenter", () => {
    navGhost.classList.toggle("still", !navGhost.classList.contains("on"));
    navGhost.style.setProperty("--gx", `${a.offsetLeft}px`);
    navGhost.style.setProperty("--gw", `${a.offsetWidth}px`);
    navGhost.classList.add("on");
  }));
  navBox.addEventListener("pointerleave", () => navGhost.classList.remove("on"));
  const lede = document.querySelector(".lede"), heroTitle = document.querySelector(".hero h1");
  let heroGap = null; // [bottom of the lede, top of the headline] on the first screen, measured in layout()
  let dprNow = 1, sA = 0, socialTop = 0, vw = 0, vh = 0, hold = 1, railRun = 0, worksTop = 0, pageH = 1, cardX = [], cardW = 0, reveals = [];

  function layout() {
    vw = root.clientWidth;
    vh = innerHeight;
    // the tilted cassette reaches 0.6 of its width left of its centre; the hero text wraps before that line,
    // and on upright phones the cassette fits the gap the text leaves between the lede and the headline
    const cas = cassetteSize();
    root.style.setProperty("--cas-l", `${Math.round(cas.cx - cas.width * 0.6)}px`);
    hold = vh * 1.1; // the pencil winds the tape here before the page moves
    pageH = page.offsetHeight;
    const prev = page.style.transform;
    page.style.transform = "none";
    rail.style.transform = "none";
    heroGap = [lede.getBoundingClientRect().bottom, heroTitle.getBoundingClientRect().top];
    worksTop = works.offsetTop;
    railRun = Math.max(0, rail.scrollWidth - vw);
    cardX = cards.map((c) => c.offsetLeft);
    cardW = cards[0].offsetWidth;
    socialTop = $("social").offsetTop;
    const top = (el) => el.getBoundingClientRect().top;
    reveals = [...document.querySelectorAll(".rv")].map((el) => ({ el, y: top(el) }));
    navTops = navLinks.map((a) => top($(a.dataset.go)));
    tabL = navLinks.map((a) => a.offsetLeft);
    tabR = navLinks.map((a) => a.offsetLeft + a.offsetWidth);
    navW = navBox.offsetWidth;
    navWide = getComputedStyle(navBox).display !== "none"; // the nav is hidden on phones; measured here, never per frame
    navPlaced = false; // a resize moves the links, so the tab jumps to its new place instead of sliding
    navKick();
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    dprNow = Math.min(devicePixelRatio || 1, 2);
    [tapeBack, tapeFront].forEach((cv, i) => {
      cv.width = vw * dprNow;
      cv.height = vh * dprNow;
      cv.style.height = `${vh}px`;
      layers[i].setTransform(dprNow, 0, 0, dprNow, 0, 0);
    });
    const button = box(talk);
    talkMiddle = button.y + button.h / 2;
    const video = box(yt);
    ytMiddle = video.y + video.h / 2;
    textMasks = [headingMask(box(works.querySelector("h2")), box(cards[0].querySelector(".shot")).y), ...[...document.querySelectorAll(TEXT)].map(maskFor)];
    buildTape(box, railCards, {
      moreA: cards[N - 2].querySelector(".shot"), moreB: cards[N - 1].querySelector(".shot"),
      media: $("beyondMedia"), keep: $("keepCircle"), shelf: $("shelfRow"), sketch: $("sketchStage"), about: $("about"), worksTop, worksEnd: worksTop + works.offsetHeight,
      head: $("socialHead"), posts: $("posts"), words: $("beyondText"),
      closer: top(document.querySelector(".closer")), foot: top(document.querySelector(".foot")),
    });
    // sample where the tape leaves the first screen
    sA = 0;
    while (sA < count - 1 && py[sA] < vh * 0.98 && px[sA] < vw) sA++;
    page.style.transform = prev;
    rail.style.transform = "";
    document.body.style.height = `${hold + railRun + pageH}px`;
  }
  // scroll position to page position: hold, run, pin, run
  function place(s) {
    const t = Math.max(0, s - hold);
    // the page hands over to the rail on a soft curve, so the scroll turns the corner instead of hitting it
    const x = bend(t - worksTop) - bend(t - worksTop - railRun);
    return { top: t - x, x };
  }
  const CORNER = 80;
  const bend = (d) => (d <= -CORNER ? 0 : d >= CORNER ? d : (d + CORNER) ** 2 / (4 * CORNER));
  const scrollFor = (top) => hold + (top > worksTop ? top + railRun : top);

  // ---------- Sound: synthesised, tied to the machine ----------
  const soundBtn = $("sound");
  let ac = null, out = null, primed = false, noise = null, soundOn = true, whirGain = null, whirFilter = null, windGain = null, windOsc = null;
  const voice = new Audio();
  voice.preload = "none";
  function startAudio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ac = new AC(); } catch (err) { ac = null; return; }
      ac.onstatechange = () => { if (ac.state === "suspended" && !document.hidden) ac.resume()?.catch?.(() => {}); };
      out = ac.createGain(); // everything synthesised runs through here, so mute and hidden tabs cut it at once
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = noise; src.loop = true;
      whirFilter = ac.createBiquadFilter();
      whirFilter.type = "bandpass"; whirFilter.frequency.value = 500; whirFilter.Q.value = 0.8;
      whirGain = ac.createGain();
      whirGain.gain.value = 0;
      src.connect(whirFilter).connect(whirGain).connect(out);
      src.start();
      // the fast-rewind motor: a thin rising whine
      windOsc = ac.createOscillator();
      windOsc.type = "sawtooth";
      windOsc.frequency.value = 220;
      const soft = ac.createBiquadFilter();
      soft.type = "lowpass"; soft.frequency.value = 1400;
      windGain = ac.createGain();
      windGain.gain.value = 0;
      windOsc.connect(soft).connect(windGain).connect(out);
      windOsc.start();
    }
    if (ac.state !== "running") ac.resume()?.catch?.(() => {});
  }
  // a gesture is the only thing that unlocks sound: older iPhones also want something played inside it,
  // and the audio session keeps the cassette audible with the ringer switch off, as the voice notes already are
  function gesture() {
    startAudio();
    if (primed || !ac) return;
    primed = true;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (err) {}
    const blip = ac.createBufferSource();
    blip.buffer = ac.createBuffer(1, 1, 22050);
    blip.connect(ac.destination);
    blip.start(0);
  }
  function setOut() {
    if (out) out.gain.setTargetAtTime(soundOn && !document.hidden ? 1 : 0, ac.currentTime, 0.02);
  }
  const audible = () => ac && soundOn && ac.state === "running";
  function tick(level, pitch) {
    if (!audible()) return;
    const t = ac.currentTime, src = ac.createBufferSource(), bandp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    bandp.type = "bandpass"; bandp.frequency.value = pitch; bandp.Q.value = 6;
    g.gain.setValueAtTime(level * 8, t); // a narrow band of noise comes out quiet: this lifts a click to about -14 dB, audible on laptop speakers
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(bandp).connect(g).connect(out);
    src.start(t, Math.random(), 0.04);
  }
  function thunk(freq = 190, level = 0.4) {
    if (!audible()) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.37, t + 0.09);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.15);
    tick(level * 0.5, 2400); // the edge of the hit; any louder and the two layers clip together
  }
  // Browsers keep audio locked until a click, tap or key; a scroll doesn't count. Ask on load, and again on every gesture.
  ["pointerdown", "pointerup", "click", "keydown", "touchstart", "touchend"].forEach((e) => addEventListener(e, gesture, { capture: true, passive: true }));
  ["pageshow", "focus"].forEach((e) => addEventListener(e, startAudio));
  document.addEventListener("visibilitychange", () => { setOut(); if (!document.hidden) startAudio(); });

  // every key on the machine makes the same recorded press
  const keyFile = fetch("assets/audio/key.mp3").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  let keySound = null;
  function press() {
    if (!audible() || !keySound) return;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = keySound;
    g.gain.value = 0.7;
    src.connect(g).connect(out);
    src.start();
  }
  addEventListener("load", async () => {
    startAudio();
    const raw = await keyFile;
    if (raw && ac) keySound = await ac.decodeAudioData(raw).catch(() => null);
  });
  document.querySelectorAll(".key").forEach((k) => {
    let held = 0;
    // a quick tap is over before the eye sees it, so the key stays down a moment
    const down = () => {
      startAudio();
      press();
      k.classList.add("down");
      clearTimeout(held);
      held = setTimeout(() => k.classList.remove("down"), 150);
    };
    k.addEventListener("pointerdown", down);
    k.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(); });
  });

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    voice.muted = !soundOn;
    setOut();
    syncVideo();
    root.classList.toggle("muted", !soundOn);
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.setAttribute("aria-label", soundOn ? "Turn sound off" : "Turn sound on");
  });

  // ---------- The player ----------
  const now = $("now"), nowText = $("nowText"), ready = nowText.innerHTML, clock = $("clock"), screen = $("screen"), keys = $("keys");
  let track = 0, playing = false;

  let reading = -1, shown = -1;
  function showState() {
    cards.forEach((c, i) => {
      const on = playing && i === track, open = on || reading === i;
      c.classList.toggle("flip", open);
      c.classList.toggle("reading", reading === i);
      c.querySelector(".front").inert = open;
      c.querySelector(".back").inert = !open;
      c.querySelector(".close span").textContent = on ? "Stop" : "Flip back";
      c.querySelector(".close path").setAttribute("d", on ? "M6 6h12v12H6z" : "M4 12l8-7v4h8v6h-8v4z");
      if (!on) {
        c.querySelector(".bar").style.transform = "scaleX(0)";
        c.querySelector(".clock").textContent = "";
      }
    });
    if (!playing) shown = -1;
    root.classList.toggle("playing", playing);
    root.classList.toggle("rewinding", rewinding);
    if (playing) nowText.textContent = stories[track].title;
    else if (rewinding) nowText.textContent = "Rewinding";
    else if (keys.classList.contains("ending")) nowText.innerHTML = "<span>End of tape &ndash;</span> Be kind, rewind";
    else nowText.innerHTML = ready;
    if (!playing) { clock.textContent = "00:00"; screen.style.setProperty("--p", 0); }
    // a title too long for the display runs along it
    const over = nowText.offsetWidth - now.clientWidth;
    now.classList.toggle("long", over > 0);
    now.style.setProperty("--run", `${-over}px`);
    wake();
  }
  // the bonus song bows out as the closing button comes up. iPhones ignore volume here, so there it simply stops when the fade would end
  let fadeStep = 0, fadeEnd = 0;
  function fadeOut() {
    endFade(); // scrolling past the button twice must not leave a second fade running
    fadeStep = setInterval(() => { voice.volume = Math.max(0, voice.volume - 0.05); }, 40);
    fadeEnd = setTimeout(stop, 800);
  }
  function endFade() {
    clearInterval(fadeStep);
    clearTimeout(fadeEnd);
    voice.volume = 1;
  }
  function play(i) {
    endFade();
    startAudio();
    rail.classList.add("heard");
    if (ytPlayer?.pauseVideo) ytPlayer.pauseVideo();
    mountPlayer();
    track = i;
    reading = -1;
    scripts[i].querySelectorAll("span").forEach((l) => { l.className = ""; });
    scripts[i].style.transform = "translate3d(0, 0, 0)";
    retried = false;
    voice.src = `assets/audio/note-${i + 1}.m4a?v=12`;
    playing = true;
    startVoice();
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: stories[i].title, artist: "Kartik Ajrot" });
    }
    showState();
  }
  function stop() {
    clearTimeout(watch);
    voice.pause();
    endFade();
    playing = false;
    showState();
  }
  // if a note won't start or stalls for good: try once more from the same spot, then open its words instead
  let retried = false, watch = 0;
  function startVoice() {
    clearTimeout(watch);
    watch = setTimeout(stuck, 9000);
    voice.play()?.catch?.((err) => { if (err.name !== "AbortError" && playing) retry(); });
  }
  function stuck() { if (playing && voice.readyState < 3) retry(); }
  function retry() {
    if (retried) {
      const words = track;
      stop();
      reading = words;
      showState();
      return;
    }
    retried = true;
    const at = voice.currentTime;
    voice.load();
    voice.currentTime = at;
    startVoice();
  }
  voice.addEventListener("ended", () => { thunk(240, 0.22); stop(); });
  voice.addEventListener("playing", () => clearTimeout(watch));
  voice.addEventListener("waiting", () => { clearTimeout(watch); watch = setTimeout(stuck, 12000); });
  voice.addEventListener("error", () => { if (playing) retry(); });
  // a phone call, headphones or a media key can pause the note from outside: the card follows
  voice.addEventListener("pause", () => { if (playing && voice.paused && !voice.ended) stop(); });
  addEventListener("pagehide", () => { if (playing) stop(); });
  // Instagram can't be heard from here, so pressing play inside it counts as leaving the note
  addEventListener("blur", () => { if (playing && document.activeElement?.tagName === "IFRAME") stop(); });
  try {
    navigator.mediaSession?.setActionHandler("pause", stop);
    navigator.mediaSession?.setActionHandler("stop", stop);
  } catch (err) {}

  let gliding = 0, endGlide = null;
  function glide(to, dur, done) {
    endGlide?.(); // a glide already running must still report back, or Rewind never lets go
    const from = scrollY, began = performance.now(), id = ++gliding;
    const finish = (ok) => {
      removeEventListener("wheel", cancel);
      removeEventListener("touchstart", cancel);
      endGlide = null;
      if (done) done(ok);
    };
    const cancel = () => { gliding++; finish(false); };
    endGlide = cancel;
    addEventListener("wheel", cancel, { passive: true });
    addEventListener("touchstart", cancel, { passive: true });
    (function step(t0) {
      if (id !== gliding) return;
      const t = clamp((t0 - began) / dur, 0, 1);
      scrollTo(0, from + (to - from) * easeInOut(t));
      if (t < 1) requestAnimationFrame(step);
      else finish(true);
    })(began);
  }
  // scroll position that brings a card to the middle of the rail
  const cardScroll = (i) => hold + worksTop + clamp(cardX[i] - (vw - cards[i].offsetWidth) / 2, 0, railRun);

  cards.forEach((c, i) => {
    c.querySelector(".front .key").addEventListener("click", () => play(i));
    c.querySelector(".read").addEventListener("click", () => {
      if (playing) stop();
      rail.classList.add("heard");
      reading = i;
      scripts[i].style.transform = "";
      scripts[i].querySelectorAll("span").forEach((l) => { l.className = ""; });
      showState();
      tick(0.2, 2200);
    });
    c.querySelector(".close").addEventListener("click", () => {
      reading = -1;
      stop();
    });
  });

  // the line being spoken rises to the middle of the card, the way lyrics follow a song
  function followVoice() {
    const list = lines[track], card = cards[track], t = voice.currentTime || 0;
    let at = 0;
    while (at < list.length - 1 && list[at + 1][0] - 0.12 <= t) at++; // a beat early: the eye needs a moment to catch a word
    if (voice.duration) {
      const done = (t / voice.duration).toFixed(4);
      card.querySelector(".bar").style.transform = `scaleX(${done})`;
      screen.style.setProperty("--p", done);
    }
    const sec = Math.floor(t), stamp = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    card.querySelector(".clock").textContent = stamp;
    clock.textContent = stamp.padStart(5, "0");
    if (at === shown) return;
    shown = at;
    const spans = scripts[track].children, box = scripts[track].parentElement;
    for (let i = 0; i < spans.length; i++) spans[i].className = i === at ? "cur" : i < at ? "past" : "";
    const line = spans[at];
    scripts[track].style.transform = `translate3d(0, ${(box.offsetHeight * 0.4 - line.offsetTop - line.offsetHeight / 2).toFixed(1)}px, 0)`;
  }
  $("kStop").addEventListener("click", stop);
  // Rewind: everything runs back and the tape winds into the cassette
  let rewinding = false, leftTop = false;
  // back at the very top, the pencil comes out of the reel with a thunk and waits to be picked up again
  function unseat() {
    leftTop = false;
    thunk(150, 0.5);
    if (!window.cassette3d) return;
    window.cassette3d.knock();
    armed = false; tries = 0; noteSays(false); window.cassette3d.seat(false);
  }
  const kRew = $("kRew");
  kRew.addEventListener("click", () => {
    if (rewinding || scrollY < 2) return;
    stop();
    dropPlayer();
    rewinding = true;
    showState();
    kRew.classList.add("on");
    glide(0, clamp(scrollY / 3, 1800, 3400), (finished) => {
      rewinding = false;
      showState();
      kRew.classList.remove("on");
      if (windGain) windGain.gain.setTargetAtTime(0, ac.currentTime, 0.04);
      if (finished) {
        unseat();
      }
    });
  });

  document.querySelectorAll("[data-go]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    armNow();
    if (a.dataset.go !== "top" && a.dataset.go !== "story") rail.classList.add("heard"); // asking for a section by name goes straight past Tape 1
    const el = $(a.dataset.go);
    const prev = page.style.transform;
    page.style.transform = "none";
    const top = el.getBoundingClientRect().top - 56;
    page.style.transform = prev;
    glide(a.dataset.go === "top" ? 0 : a.dataset.go === "story" ? hold + worksTop : scrollFor(Math.max(0, top)), 1200);
  }));

  // ---------- Instagram deck: only the top card holds a live player ----------
  // an embedded player can't be paused from outside, so taking it off the page is what stops it
  const slides = $("slides"), slideCount = slides.children.length;
  let slide = 0, live = null, liveTimer = 0, socialOn = false;
  function dropPlayer() {
    clearTimeout(liveTimer);
    if (live) { live.remove(); live = null; }
  }
  function mountPlayer() {
    dropPlayer();
  }
  // a short plays only when asked: its poster button swaps itself for YouTube's player
  slides.addEventListener("click", (e) => {
    const go = e.target.closest("[data-yt]");
    if (!go) return;
    stop();
    dropPlayer();
    live = document.createElement("iframe");
    live.className = "yt";
    live.title = `YouTube short: ${instagram[slide].title}`;
    live.allow = "autoplay; encrypted-media; picture-in-picture";
    live.src = `https://www.youtube-nocookie.com/embed/${go.dataset.yt}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    live.addEventListener("load", () => {
      live?.classList.add("ready");
      ytSay(live, { event: "listening", id: "short", channel: "widget" });
    });
    go.parentElement.appendChild(live);
    fitShort();
  });
  // the short loops: YouTube reports its state over postMessage once told we are listening, and on "ended" (0) it is sent back to the start
  const ytSay = (frame, msg) => frame?.contentWindow?.postMessage(JSON.stringify(msg), "https://www.youtube-nocookie.com");
  const ytCall = (frame, func, args = []) => ytSay(frame, { event: "command", func, args, id: "short", channel: "widget" });
  addEventListener("message", (e) => {
    if (!live || e.source !== live.contentWindow) return;
    let data;
    try { data = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    const state = data?.event === "onStateChange" ? data.info : data?.event === "infoDelivery" ? data.info?.playerState : undefined;
    if (state === 0) { ytCall(live, "seekTo", [0, true]); ytCall(live, "playVideo"); }
  });
  // a short is 9:16 and the card usually isn't, so the player is sized to cover the card (cropping a little) instead of letterboxing inside it
  function fitShort() {
    if (!live) return;
    const box = live.parentElement, w = box.clientWidth, h = box.clientHeight;
    const fw = Math.max(w, h * 9 / 16), fh = fw * 16 / 9;
    live.style.width = `${fw}px`;
    live.style.height = `${fh}px`;
  }
  addEventListener("resize", fitShort);
  // a stacked deck: the top post faces you, its neighbours fan out behind it
  function showSlide(n, quiet) {
    slide = (n + slideCount) % slideCount;
    [...slides.children].forEach((f, i) => {
      let d = i - slide;
      if (d > slideCount / 2) d -= slideCount;
      if (d < -slideCount / 2) d += slideCount;
      const a = Math.abs(d), near = a <= 2;
      f.style.transform = `translate(${d * 40}px, ${d * 40}px) rotate(${d * 8}deg) scale(${1 - a * 0.09})`;
      f.style.opacity = !near ? 0 : a === 0 ? 1 : 0.62 - (a - 1) * 0.14;
      f.style.zIndex = 10 - a;
      f.inert = a !== 0;
    });
    mountPlayer();
    if (!quiet) tick(0.2, 2200);
  }
  showSlide(0, true);
  $("prev").addEventListener("click", () => showSlide(slide - 1));
  $("next").addEventListener("click", () => showSlide(slide + 1));

  // ---------- The showreel: YouTube's player, with only our play and pause on show ----------
  const yt = $("beyondMedia"), ytToggle = $("ytToggle");
  let ytPlayer = null, ytWanted = false, ytMiddle = 0;
  function ytState(on) {
    yt.classList.toggle("playing", on);
    ytToggle.setAttribute("aria-label", on ? "Pause video" : "Play video");
    ytToggle.setAttribute("aria-pressed", String(on));
  }
  function syncVideo() {
    if (ytPlayer?.mute) { if (soundOn) ytPlayer.unMute(); else ytPlayer.mute(); }
  }
  function ytCreate() {
    ytPlayer = new YT.Player("ytFrame", {
      host: "https://www.youtube-nocookie.com",
      videoId: "jFGiBOBfENY",
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, cc_load_policy: 0, playsinline: 1, modestbranding: 1 },
      events: {
        onReady: (e) => { syncVideo(); if (ytWanted) e.target.playVideo(); },
        onStateChange: (e) => {
          // captions stay off even for viewers whose YouTube account turns them on
          if (e.data === YT.PlayerState.PLAYING) {
            try { e.target.unloadModule("captions"); e.target.unloadModule("cc"); } catch (err) {}
          }
          ytState(e.data === YT.PlayerState.PLAYING);
          if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING) clearTimeout(ytCheck);
          if (e.data === YT.PlayerState.ENDED) e.target.seekTo(0, true), e.target.playVideo();
        },
      },
    });
  }
  // the player is loaded before it is needed, so a click can start it straight away: Chrome only allows sound when play follows the click directly
  function ytLoad() {
    if (ytPlayer || window.onYouTubeIframeAPIReady) return; // already on its way
    window.onYouTubeIframeAPIReady = ytCreate;
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }
  new IntersectionObserver((entries, io) => {
    if (entries.some((x) => x.isIntersecting)) { ytLoad(); io.disconnect(); }
  }, { rootMargin: "150% 0px" }).observe(yt);
  // if the browser still refuses to start it, YouTube's own player takes the next click directly
  let ytCheck = 0;
  function ytWatch() {
    clearTimeout(ytCheck);
    ytCheck = setTimeout(() => {
      const st = ytPlayer?.getPlayerState?.();
      if (ytWanted && st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) yt.classList.add("native");
    }, 3000);
  }
  ytToggle.addEventListener("click", () => {
    stop();
    mountPlayer();
    if (ytPlayer?.getPlayerState) {
      if (ytPlayer.getPlayerState() === YT.PlayerState.PLAYING) { ytWanted = false; ytPlayer.pauseVideo(); }
      else { ytWanted = true; ytPlayer.playVideo(); ytWatch(); }
      return;
    }
    ytWanted = true;
    ytLoad();
    ytWatch();
  });

  // ---------- Motion ----------
  let y = scrollY, yVel = 0, angle = 0, reelSpeed = 0;
  let last = 0, running = false, seatedBefore = true, tickAt = 0, tickedAt = 0;

  function frame(t) {
    const dt = Math.min(0.05, Math.max(0.004, (t - last) / 1000)); // the first frame after a wake can read a tiny negative time
    last = t;

    // a critically damped spring: the page starts and stops softly, even from stepped mouse wheels
    const prev = y;
    if (reduceMotion) y = scrollY;
    else {
      const W = 12, sub = 2, h = dt / sub;
      for (let i = 0; i < sub; i++) {
        yVel += (W * W * (scrollY - y) - 2 * W * yVel) * h;
        y += yVel * h;
      }
    }
    render(dt, (y - prev) / dt);

    const moving = Math.abs(scrollY - y) > 0.1 || Math.abs(yVel) > 0.5 || Math.abs(reelSpeed) > 1 || playing;
    if (moving) requestAnimationFrame(frame);
    else { running = false; if (whirGain) whirGain.gain.setTargetAtTime(0, ac.currentTime, 0.05); }
  }

  // ---------- The closing button buzzes like a phone when you come close ----------
  const talk = $("talk");
  let talkMiddle = 0, talkCalling = false, talkNear = false;
  // a phone buzzing on a table: two short, low hums, timed with the button's first shake
  function buzz() {
    if (!talkCalling || playing || !audible()) return;
    [0, 0.54].forEach((at) => {
      const t = ac.currentTime + at, hum = ac.createOscillator(), soft = ac.createBiquadFilter(), g = ac.createGain();
      hum.type = "square";
      hum.frequency.value = 200;
      soft.type = "lowpass"; soft.frequency.value = 1800; // laptop speakers can't play a low hum, so the buzz lives in its overtones
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      g.gain.setValueAtTime(0.16, t + 0.33);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      hum.connect(soft).connect(g).connect(out);
      hum.start(t);
      hum.stop(t + 0.4);
    });
  }

  const soundHint = $("soundNote");
  // the beat rolls through the hint one letter at a time, so each letter needs its own box
  const soundWords = $("soundWords");
  soundHint.setAttribute("aria-label", soundWords.textContent);
  soundWords.setAttribute("aria-hidden", "true");
  soundWords.innerHTML = [...soundWords.textContent].map((c, i) => `<span style="--i:${i}">${c}</span>`).join("");
  let liveCassette = null; // drawn by a module that loads after this script
  // Where the cassette sits on the first screen (its centre, with the page at the top).
  // - Wide screens put the pencil beside it.
  // - A phone held sideways does too, with a smaller cassette right of centre: the text keeps a column on the left and
  //   the deck fits under the cassette's corner. The 480px line is the same as the max-height: 480px and landscape rules in styles.css.
  // - A phone held upright puts the pencil under it, `drop` below the cassette's centre, far enough down for its note to
  //   fit between the two (the note stands about 100px above the pencil; a big tilted cassette leaves it some of that room
  //   by itself, hence 0.35 of the width plus 95px). The cassette reaches 0.47 of its width above its centre and the
  //   pencil 0.1 below its line, and all of it stays inside the gap between the lede and the headline:
  //   the cassette shrinks before anything collides.
  function cassetteSize() {
    const sideways = vh <= 480 && vw > vh, wide = vw > 760 || sideways;
    const shortPhone = !wide && vh < 700;
    const ratio = shortPhone ? 0.72 : 0.52;
    let width = Math.min(vw * (wide ? 0.38 : 1.02), vh * (sideways ? 0.52 : shortPhone ? 0.38 : 0.7));
    const [top, bottom] = !wide && heroGap ? [heroGap[0] + 16, heroGap[1] - 16] : [-Infinity, Infinity];
    width = Math.min(width, (bottom - top) / (0.57 + ratio), (bottom - top - 95) / 0.92);
    const drop = wide ? 0 : Math.max(width * ratio, width * 0.35 + 95);
    const cy = clamp(vh / 2 - (shortPhone ? width * 0.14 : 0), top + width * 0.47, bottom - drop - width * 0.1);
    return { wide, width, cx: sideways ? vw * 0.56 : vw / 2, cy, drop };
  }
  function render(dt, speed) {
    const p = clamp(y / hold, 0, 1);
    const { top, x } = place(y);
    page.style.transform = `translate3d(0, ${(-top).toFixed(2)}px, 0)`;
    rail.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;

    // the cassette sits in the middle of the first screen and leaves with it
    if (playing) { angle += 150 * dt; followVoice(); }
    const { wide, width: cassetteW, cx, cy, drop } = cassetteSize();
    const inView = top < vh * 0.5 + cassetteW * 0.45; // stop drawing it as soon as it has left the screen
    liveCassette ??= $("cassette3d");
    if (liveCassette) liveCassette.style.visibility = inView ? "visible" : "hidden";
    if (window.cassette3d && inView) {
      window.cassette3d.update({
        p,
        wind: y * 0.012,
        cx,
        cy: cy - top,
        width: cassetteW,
        wide,
        drop,
        angle,
        locked: p > 0.2,
      });
    }

    // tape: out of the slot as the pencil winds, then always on past the edge of the screen
    const fed = easeOutSoft(p);
    drawTape(top, x, p < 1 ? sA * fed : count, window.cassette3d?.mouth ?? { x: vw / 2, y: vh * 0.7 }, sA * STEP * fed + Math.max(0, y - hold) * 0.22, p < 1);

    for (const r of reveals) if (!r.done && r.y - top < vh * 0.88) { r.done = true; r.el.classList.add("in"); }
    navY = top; // the header nav follows the page on its own loop
    navKick();
    // the live reel exists only while its section is on screen; the keys wait until there is something to rewind
    const nearSocial = Math.abs(socialTop - top) < vh * 1.05;
    if (nearSocial !== socialOn) { socialOn = nearSocial; if (socialOn) mountPlayer(); else dropPlayer(); }
    // the video stops once its middle has left the screen, the same as walking out of the room
    if (yt.classList.contains("playing") && (ytMiddle - top < 64 || ytMiddle - top > vh)) ytPlayer.pauseVideo();
    // once the closing button comes up it starts ringing, with sound on the first ring of each visit
    const near = talkMiddle - top > 0 && talkMiddle - top < vh * 0.8, calling = near && !reduceMotion;
    if (near !== talkNear) {
      talkNear = near;
      if (near && playing) fadeOut();
    }
    if (calling !== talkCalling) {
      talkCalling = calling;
      talk.classList.toggle("call", calling);
      if (calling) setTimeout(buzz, 900);
    }
    // a note belongs to its tape: scroll that tape off screen and it stops
    if (playing && rail.contains(cards[track]) && (cardX[track] - x > vw || cardX[track] + cardW - x < 0 || Math.abs(top - worksTop) > vh * 0.6)) stop();
    keys.classList.toggle("up", p > 0.02);
    // the tape has run out: ask to be rewound
    const ending = !rewinding && y > hold + railRun + pageH - vh - 60;
    if (ending !== keys.classList.contains("ending")) { keys.classList.toggle("ending", ending); showState(); }
    soundHint.classList.toggle("gone", p > 0.02);
    if (p > 0.02 && armed) note.classList.add("swap");

    // sound
    if (armed && !seatedBefore) thunk();
    seatedBefore = armed;
    // the reel is the scrollbar: it clicks and whirs the whole way down, voice note or not
    const clock = performance.now();
    if (armed && !rewinding && Math.abs(y - tickAt) > 34 && clock - tickedAt > 45) { tickAt = y; tickedAt = clock; tick(0.21, 1700 + Math.random() * 500); }
    const drive = armed || rewinding ? speed : 0;
    reelSpeed += (drive - reelSpeed) * (1 - Math.exp(-dt * 9));
    angle += reelSpeed * dt * 0.09;
    if (whirGain && audible()) {
      if (rewinding) {
        windGain.gain.setTargetAtTime(0.04, ac.currentTime, 0.08);
        windOsc.frequency.setTargetAtTime(190 + Math.min(620, Math.abs(speed) * 0.16), ac.currentTime, 0.06);
      }
      const loud = rewinding ? 0.8 : clamp(Math.abs(reelSpeed) / 2600, 0, 1) ** 2; // the ticks lead: the whir only rises under a fast scroll
      whirGain.gain.setTargetAtTime(Math.max(loud * (rewinding ? 0.1 : 0.06), playing ? 0.01 : 0), ac.currentTime, 0.05); // a note keeps a low motor hum under it
      whirFilter.frequency.setTargetAtTime(400 + loud * 500, ac.currentTime, 0.05);
    }
  }

  function wake() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  addEventListener("scroll", () => {
    if (!armed && scrollY > 0) scrollTo(0, 0);
    // scrolled all the way back up by hand: the pencil comes out, the same as after a rewind
    if (armed && !rewinding) {
      if (scrollY > vh * 0.3) leftTop = true;
      else if (leftTop && scrollY < 2) unseat();
    }
    if (!passed() && scrollY > hold + worksTop) { scrollTo(0, hold + worksTop); pushed(); }
    wake();
  }, { passive: true });
  startAudio();

  function arm() {
    if (armed || arming) return;
    arming = true;
    note.classList.add("swap"); // the note slips away while the pencil travels
    startAudio();
    window.cassette3d.seat(true);
  }
  function armNow() {
    if (armed) return;
    arm();
    armed = true;
    arming = false;
    note.hidden = true;
    wake();
  }
  // scrolling first: the pencil wiggles, and after a few tries it goes in by itself so nobody is stuck
  function tried() {
    const t = performance.now();
    if (arming || t - lastTry < 800) return;
    lastTry = t;
    window.cassette3d.nudge();
    if (++tries >= 3) arm();
  }
  const held = (e) => { if (armed) return; e.preventDefault(); tried(); };
  addEventListener("wheel", held, { passive: false });
  addEventListener("touchmove", held, { passive: false });
  addEventListener("keydown", (e) => {
    if (!e.target.closest("a, button") && [" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) held(e);
  });
  $("pencilBtn").addEventListener("click", arm);
  // the story waits at Tape 1 the way the cassette waits for the pencil: Hear it or Read it opens the way, and the fourth push carries you past by itself, so nobody is stuck
  const passed = () => rail.classList.contains("heard");
  const atWall = () => !passed() && scrollY >= hold + worksTop - 1;
  let pushes = 0, pushedAt = 0, shoveEnd = 0, touchY = 0;
  function pushed() {
    const t = performance.now();
    if (t - pushedAt < 700) return;
    pushedAt = t;
    if (++pushes >= 4) {
      rail.classList.add("heard");
      glide(cardScroll(1), 700); // a held swipe can't scroll any more, so the rail moves on for it
      return;
    }
    yVel += 700; // the page leans into the wall and springs back
    thunk(120, 0.3);
    rail.classList.remove("shove");
    void rail.offsetWidth; // restarts the animation
    rail.classList.add("shove");
    clearTimeout(shoveEnd);
    shoveEnd = setTimeout(() => rail.classList.remove("shove"), 650);
    wake();
  }
  addEventListener("wheel", (e) => { if (e.deltaY > 0 && atWall()) { e.preventDefault(); pushed(); } }, { passive: false });
  addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => {
    const now = e.touches[0].clientY;
    if (now < touchY && atWall()) { if (e.cancelable) e.preventDefault(); pushed(); }
    touchY = now;
  }, { passive: false });
  // the note says what to do next: pick up the pencil, then scroll, then it gets out of the way
  const note = $("pencilNote"), noteWord = $("pencilWord");
  const askWord = matchMedia("(pointer: coarse)").matches ? "tap me first" : noteWord.textContent;
  function noteSays(go) {
    noteWord.textContent = go ? "scroll now" : askWord;
    note.classList.toggle("go", go);
    note.classList.remove("swap");
  }
  noteSays(false);

  // the page is moved by hand, so keyboard focus has to bring things into view itself
  page.addEventListener("focusin", (e) => {
    armNow();
    const card = e.target.closest(".card");
    if (card !== cards[0]) rail.classList.add("heard"); // tabbing past Tape 1 counts as moving on
    if (card && rail.contains(card)) { glide(cardScroll(cards.indexOf(card)), 500); return; } // the stacked tapes below the rail are already in place
    if (!e.target.matches(":focus-visible")) return; // a mouse click already lands on something in view, only keyboard focus needs bringing on screen
    const r = e.target.getBoundingClientRect();
    if (r.top < 70 || r.bottom > vh - 70) scrollTo(0, scrollY + r.top - vh / 2);
  });

  addEventListener("cassette3d-ready", () => {
    window.cassette3d.onSeated = () => { armed = true; arming = false; noteSays(true); wake(); };
    if (scrollY < 2) { armed = false; seatedBefore = false; window.cassette3d.seat(false, true); }
    render(0.016, 0);
    // once the cassette has drawn, its slot position is known and the film can start from it
    requestAnimationFrame(() => requestAnimationFrame(() => { layout(); render(0.016, 0); wake(); }));
  });

  const boot = () => { layout(); showState(); render(0.016, 0); };
  // unpack every cover before anyone scrolls to it, so the first look at the story isn't spent decoding pictures
  addEventListener("load", () => document.querySelectorAll(".cover img").forEach((img) => {
    img.decode().catch(() => {});
    if (!img.classList.contains("fg")) return;
    const mask = new Image();
    mask.src = img.src.replace(".jpg", "-mask.png");
    mask.decode().catch(() => {});
  }));
  boot();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(boot);
  addEventListener("load", boot);
  let t;
  addEventListener("resize", () => {
    if (root.clientWidth === vw && Math.abs(innerHeight - vh) < 120) return; // a phone's address bar sliding away, not a real resize
    clearTimeout(t);
    t = setTimeout(boot, 120);
  });
})();
