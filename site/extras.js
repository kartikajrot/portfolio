(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const soundOn = () => $("sound")?.getAttribute("aria-pressed") !== "false";

  /** A tiny Web Audio voice of its own, so the extras can pop and tick without reaching into site.js. */
  let ac = null;
  const unlock = () => {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ac = new AC();
  };
  ["pointerdown", "keydown", "touchstart"].forEach((e) => addEventListener(e, unlock, { once: true, passive: true }));
  function pop(pitch = 1, level = 0.05) {
    if (!ac || !soundOn() || ac.state !== "running") return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(520 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(180 * pitch, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.14);
  }

  /* ---------- The reading queue ---------- */
  const BOOKS = [
    ["Tuesdays with Morrie", "Mitch Albom", "Memoir", "#c8b987", "#2a2724", 92],
    ["Norwegian Wood", "Haruki Murakami", "Fiction", "#0b0a0a", "#f4efe4", 86],
    ["Dark Matter", "Blake Crouch", "Sci-fi", "#fb4044", "#f4efe4", 97],
    ["The Forty Rules of Love", "Elif Shafak", "Fiction", "#8d9171", "#f4efe4", 90],
    ["The Subtle Art of Not Giving a F*ck", "Mark Manson", "Self-help", "#f95004", "#f4efe4", 84],
    ["The Course of Love", "Alain de Botton", "Fiction", "#f4f4f5", "#2a2724", 95],
    ["Recursion", "Blake Crouch", "Sci-fi", "#fdf103", "#2a2724", 88],
    ["Ikigai", "Hector Garcia", "Philosophy", "#9dd0e1", "#2a2724", 93],
    ["For One More Day", "Mitch Albom", "Fiction", "#1a0002", "#f4efe4", 87],
    ["Man's Search for Meaning", "Viktor E. Frankl", "Philosophy", "#28303a", "#f4efe4", 96],
    ["To Kill a Mockingbird", "Harper Lee", "Classic", "#0d0f0e", "#f4efe4", 91],
    ["The Little Prince", "Antoine de Saint-Exupery", "Classic", "#030303", "#f4efe4", 85],
    ["Eleven Minutes", "Paulo Coelho", "Fiction", "#ee4c39", "#f4efe4", 94],
    ["Anxious People", "Fredrik Backman", "Fiction", "#f6ae28", "#2a2724", 89],
    ["The Sun and Her Flowers", "Rupi Kaur", "Poetry", "#f5f5eb", "#2a2724", 98],
    ["Milk and Honey", "Rupi Kaur", "Poetry", "#0c0416", "#f4efe4", 86],
    ["The Boy, the Mole, the Fox and the Horse", "Charlie Mackesy", "Illustrated", "#faf6f0", "#2a2724", 92],
    ["Written on the Body", "Jeanette Winterson", "Fiction", "#0f0e11", "#f4efe4", 88],
    ["Kafka on the Shore", "Haruki Murakami", "Fiction", "#cd9473", "#2a2724", 95],
    ["The Midnight Library", "Matt Haig", "Fiction", "#18233b", "#f4efe4", 90],
    ["The Love Hypothesis", "Ali Hazelwood", "Romance", "#2589a2", "#f4efe4", 84],
    ["The Island of Missing Trees", "Elif Shafak", "Fiction", "#2a378d", "#f4efe4", 97],
    ["Everything I Know About Love", "Dolly Alderton", "Memoir", "#024998", "#f4efe4", 89],
    ["Essays in Love", "Alain de Botton", "Philosophy", "#4f4e50", "#f4efe4", 93],
    ["The Palace of Illusions", "Chitra Banerjee Divakaruni", "Mythology", "#4e7134", "#f4efe4", 87],
    ["The Forest of Enchantments", "Chitra Banerjee Divakaruni", "Mythology", "#4d5330", "#f4efe4", 96],
    ["Just for the Summer", "Abby Jimenez", "Romance", "#fd4a35", "#f4efe4", 91],
    ["The Wedding People", "Alison Espach", "Fiction", "#e5ccb4", "#2a2724", 85],
    ["Happy Place", "Emily Henry", "Romance", "#fd2e9c", "#f4efe4", 94],
    ["My Friends", "Fredrik Backman", "Fiction", "#10566a", "#f4efe4", 90],
  ];
  const shelf = $("shelfRow");
  if (shelf) {
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    /**
     * The picked book opens in place: its cover rises over its slot and the spines on either side part to make room.
     * The book under the pointer is found from the pointer's x against the shelf's fixed slots, never from what is
     * drawn there, so parting the spines cannot move another book under the pointer and hovering cannot flicker.
     */
    const peek = document.createElement("div");
    peek.className = "shelf-peek";
    peek.setAttribute("aria-hidden", "true");
    peek.innerHTML = '<img alt=""><img alt="">';
    const covers = BOOKS.map((_, i) => `assets/books/${String(i + 1).padStart(2, "0")}.jpg`);
    addEventListener("load", () => covers.forEach((src) => { const im = new Image(); im.src = src; }));
    const layers = [...peek.children];
    let front = 0, want = -1, on = -1;
    function cover(i) {
      want = i;
      const back = layers[1 - front];
      back.src = covers[i];
      back.decode().catch(() => {}).then(() => {
        if (want !== i) return;
        back.classList.add("on");
        layers[front].classList.remove("on");
        front = 1 - front;
      });
    }
    const spines = BOOKS.map(([title, author, cat, bg, fg, h], i) => {
      const b = document.createElement("button");
      const no = String(i + 1).padStart(2, "0");
      b.className = "spine";
      b.type = "button";
      b.style.cssText = `--c:${bg};--sc:${fg};--h:${h}%`;
      b.setAttribute("aria-label", `${title} by ${author}`);
      b.innerHTML = `<span class="spine-no">${no}</span><span class="spine-text">${esc(title)}<span class="spine-author">${esc(author)}</span></span>`;
      b.addEventListener("focus", () => open(i));
      b.addEventListener("click", () => open(i));
      shelf.appendChild(b);
      return b;
    });
    shelf.appendChild(peek);
    function open(i, quiet) {
      if (i === on) return;
      const [title, author, cat] = BOOKS[i];
      on = i;
      const slot = spines[i], w = peek.offsetWidth, gap = Math.max(0, (w - slot.offsetWidth) / 2 + 6);
      spines.forEach((s, k) => {
        s.classList.toggle("is-on", k === i);
        s.style.transform = k < i ? `translateX(${-gap}px)` : k > i ? `translateX(${gap}px)` : "";
      });
      backing(gap);
      const x = Math.min(Math.max(slot.offsetLeft + slot.offsetWidth / 2 - w / 2, 0), shelf.scrollWidth - w);
      peek.style.left = `${x}px`;
      peek.classList.add("shown");
      cover(i);
      $("bookNo").textContent = String(i + 1).padStart(2, "0");
      $("bookCat").textContent = cat;
      $("bookTitle").textContent = title;
      $("bookAuthor").textContent = author;
      $("bookDetail").classList.add("shown");
      if (!quiet) pop(0.7 + (i % 6) * 0.06, 0.035);
    }
    /** The white backing spans only from the first book to the last, following them as they part, so the film shows past both ends. */
    function backing(gap) {
      const a = spines[0], z = spines[spines.length - 1];
      const l = a.offsetLeft - (on > 0 ? gap : 0), r = z.offsetLeft + z.offsetWidth + (on >= 0 && on < spines.length - 1 ? gap : 0);
      shelf.style.setProperty("--bl", `${l}px`);
      shelf.style.setProperty("--bw", `${r - l}px`);
    }
    addEventListener("resize", () => backing(0));
    requestAnimationFrame(() => backing(0));
    function close() {
      on = -1;
      backing(0);
      spines.forEach((s) => { s.classList.remove("is-on"); s.style.transform = ""; });
      peek.classList.remove("shown");
      $("bookDetail").classList.remove("shown");
    }
    shelf.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = shelf.getBoundingClientRect(), x0 = spines[0].offsetLeft, slotW = spines[1].offsetLeft - spines[0].offsetLeft;
      const i = Math.floor((e.clientX - r.left + shelf.scrollLeft - x0 + 1.5) / slotW);
      if (i >= 0 && i < spines.length) open(i);
    });
    shelf.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") close(); });
    shelf.addEventListener("focusout", (e) => { if (!shelf.contains(e.relatedTarget)) close(); });
  }


  /* ---------- Keep scroooooolling: googly balls fall through a cassette and bump the words on its label ---------- */
  const canvas = $("keepCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const colors = ["#35326f", "#ff8a3d", "#f4476b", "#b5338a", "#4a90d9"];
  const text = "Keep scroooooolling";
  const mouse = { x: 0, y: 0, active: false };
  let width = 0, height = 0, dpr = 1, visible = false, frame = 0, bounce = 0, lastPop = 0;
  let letterBounce = new Array(text.length).fill(0);
  let balls = [];

  function resize() {
    width = canvas.offsetWidth; height = canvas.offsetHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const R = () => Math.min(width, height) * 0.5;
  /** A new ball above the cassette, sized to it so a phone gets the same picture. */
  function spawn() {
    const r = R();
    return { x: width * (0.15 + Math.random() * 0.7), y: -40 - Math.random() * 140, vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * 0.5,
      r: r * (0.05 + Math.random() * 0.02), color: colors[(Math.random() * colors.length) | 0], wobble: Math.random() * Math.PI * 2, look: Math.random() * Math.PI * 2 };
  }
  /** Two googly eyes that look the way the ball is travelling. */
  function eyes(p) {
    const ang = Math.atan2(p.vy, p.vx), off = p.r * 0.34, er = p.r * 0.3;
    for (const s of [-1, 1]) {
      const ex = p.x + s * off, ey = p.y - p.r * 0.12;
      ctx.beginPath(); ctx.fillStyle = "#fff"; ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = "#111"; ctx.arc(ex + Math.cos(ang) * er * 0.45, ey + Math.sin(ang) * er * 0.45, er * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  function draw() {
    frame++;
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2, cy = height * 0.36, r = R();
    const fontSize = Math.max(20, Math.min(60, width * 0.08));
    ctx.font = `600 ${fontSize}px Geist, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const widths = [...text].map((c) => ctx.measureText(c).width), textW = widths.reduce((a, b) => a + b, 0);
    const textX = cx - textW / 2, textH = fontSize * 0.9;
    const box = { x: textX - 10, y: cy - textH / 2 + bounce, w: textW + 20, h: textH };

    if (frame % 6 === 0 && balls.length < 16) balls.push(spawn());
    for (const p of balls) {
      p.vy += 0.4 * (width / 640);
      p.wobble += 0.04;
      p.vx += Math.sin(p.wobble) * 0.02;
      if (mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy), reach = r * 0.28;
        if (d < reach) { const k = (1 - d / reach) * 1.6; p.vx += (dx / (d || 1)) * k; p.vy += (dy / (d || 1)) * k; }
      }
      p.x += p.vx; p.y += p.vy;
      // the cassette's sides are walls; the bottom is open, so balls drop out and come back from the top
      const wl = width * 0.05, wr = width * 0.95;
      if (p.x - p.r < wl) { p.x = wl + p.r; p.vx = Math.abs(p.vx) * 0.78; }
      if (p.x + p.r > wr) { p.x = wr - p.r; p.vx = -Math.abs(p.vx) * 0.78; }
      if (p.x + p.r > box.x && p.x - p.r < box.x + box.w && p.y + p.r > box.y && p.y - p.r < box.y + box.h && p.vy > 0) {
        p.vy *= -0.72;
        p.vx += (Math.random() - 0.5) * 0.6;
        bounce = -fontSize * 0.28;
        let acc = 0, idx = 0;
        for (let i = 0; i < widths.length; i++) { acc += widths[i]; if (p.x - textX <= acc) { idx = i; break; } }
        letterBounce[idx] = -fontSize * 0.18;
        const now = performance.now();
        if (mouse.active && now - lastPop > 70) { lastPop = now; pop(0.8 + idx / text.length, 0.04); } // only while the pointer is in the circle
      }
      if (p.y - p.r > height + 20) Object.assign(p, spawn());
      ctx.beginPath(); ctx.fillStyle = p.color; ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      eyes(p);
    }
    bounce *= 0.78;
    letterBounce = letterBounce.map((b) => b * 0.8);
    ctx.fillStyle = "#35326f";
    let x = textX;
    for (let i = 0; i < text.length; i++) { ctx.fillText(text[i], x, cy + letterBounce[i] + bounce); x += widths[i]; }
  }
  canvas.addEventListener("pointermove", (e) => {
    mouse.x = e.offsetX; mouse.y = e.offsetY; mouse.active = true;
  });
  canvas.addEventListener("pointerleave", () => { mouse.active = false; });
  /** The page moves by transform, so visibility is measured each frame instead of observed. */
  function loop() {
    const rc = canvas.getBoundingClientRect();
    const on = rc.bottom > -50 && rc.top < innerHeight + 50 && rc.width > 0;
    if (on && (Math.abs(canvas.offsetWidth - width) > 1 || !canvas.width)) resize();
    if (on && !balls.length) balls = Array.from({ length: 10 }, spawn);
    visible = on;
    if (on) draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /** The cluster tape types its last lines once it has been on screen for a moment, for visitors who never hover. */
  addEventListener("load", () => {
    const k8s = document.querySelector(".kc-k8s")?.closest(".card");
    if (!k8s) return;
    let seen = 0;
    const watch = () => {
      const r = k8s.getBoundingClientRect();
      const inView = r.left > -r.width * 0.2 && r.right < innerWidth + r.width * 0.2 && r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2;
      seen = inView ? seen + 1 : 0;
      if (seen > 40) { k8s.classList.add("live"); return; }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
})();
