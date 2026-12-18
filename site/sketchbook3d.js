// The sketchbook after the Reading Queue: a three.js book whose pages are two-sided cards that bend as they turn.
import * as THREE from "three";

/* The sketches, in page order: assets/sketches/01.jpg to 14.jpg, made from the phone photos by script/sketches.py.
   An entry can also be { caption, doodle } with no img, which draws one of the placeholder doodles below. */
const SKETCHES = Array.from({ length: 14 }, (_, i) => ({ img: `assets/sketches/${String(i + 1).padStart(2, "0")}.jpg` }));

const DOODLES = {
  cassette: `<rect x="38" y="78" width="224" height="146" rx="14"/><rect x="62" y="98" width="176" height="56" rx="6"/><path d="M76 118h92M76 132h60"/><circle cx="110" cy="182" r="17"/><circle cx="190" cy="182" r="17"/><path d="M110 170v24M98 182h24M190 170v24M178 182h24"/><rect x="134" y="172" width="32" height="20" rx="3"/><path d="M92 224l14-24h88l14 24"/><circle cx="56" cy="92" r="3"/><circle cx="244" cy="92" r="3"/>`,
  tower: `<path d="M24 252h252"/><path d="M150 252V128M143 252l4-118M157 252l-4-118"/><circle cx="150" cy="112" r="24"/><path d="M127 106h46M128 118h44"/><path d="M150 88V58M150 58v-24"/><path d="M146 70h8M147 50h6"/><path d="M36 252v-52h40v52M48 214h6M60 214h6M48 230h6M60 230h6"/><path d="M196 252v-72h34v72M230 252v-40h40v40M206 196h6M216 196h6M206 214h6M216 214h6"/><path d="M84 252v-28h26v28"/>`,
  chai: `<path d="M104 116l18 128h56l18-128z"/><path d="M110 156h80"/><path d="M128 162l4 76M150 162v78M172 162l-4 76"/><path d="M132 98c-12-18 14-24 2-46M164 98c-12-18 14-24 2-46"/><path d="M70 252h160"/>`,
  mountains: `<path d="M18 236l82-118 46 64 52-88 86 142z"/><path d="M84 142l16 8 12-10M184 110l14 10 12-12"/><circle cx="236" cy="64" r="20"/><path d="M52 74q8-8 16 0q8-8 16 0M88 52q6-6 12 0q6-6 12 0"/><path d="M40 252c40-10 80-10 120 0s80 10 120 0"/>`,
  drone: `<rect x="118" y="134" width="64" height="32" rx="9"/><path d="M118 142L80 112M182 142l38-30M118 158L80 190M182 158l38 32"/><ellipse cx="74" cy="108" rx="36" ry="6"/><ellipse cx="226" cy="108" rx="36" ry="6"/><ellipse cx="74" cy="194" rx="36" ry="6"/><ellipse cx="226" cy="194" rx="36" ry="6"/><path d="M74 108v8M226 108v8M74 194v8M226 194v8"/><circle cx="150" cy="184" r="10"/><path d="M150 166v8"/><path d="M60 250q30-14 60 0t60 0t60 0" stroke-dasharray="2 10"/>`,
  vase: `<ellipse cx="150" cy="70" rx="30" ry="7"/><path d="M120 70c-4 22-36 52-36 104 0 40 26 62 66 62s66-22 66-62c0-52-32-82-36-104"/><path d="M96 150c18 10 36-10 54 0s36 10 54 0"/><path d="M90 186c20 8 40-8 60 0s40 8 60 0"/><ellipse cx="150" cy="250" rx="96" ry="12"/><path d="M60 262h180"/>`,
  wheel: `<circle cx="150" cy="150" r="78"/><circle cx="150" cy="150" r="58"/><circle cx="150" cy="150" r="16"/><path d="M150 134V72M163 140l48-37M166 154l58 13M158 166l26 52M142 166l-26 52M134 154l-58 13M137 140l-48-37"/><path d="M230 60c-6-10-22-4-14 8l14 14 14-14c8-12-8-18-14-8z"/>`,
  plane: `<path d="M196 92l74-34-30 72z"/><path d="M196 92l44 18 0 20"/><path d="M40 246c40-90 110-40 150-140" stroke-dasharray="4 12"/><circle cx="40" cy="246" r="6"/><path d="M28 226h24"/>`,
};

const host = document.getElementById("sketchStage");
const count = document.getElementById("skCount"), prevBtn = document.getElementById("skPrev"), nextBtn = document.getElementById("skNext");
const soundOn = () => document.getElementById("sound")?.getAttribute("aria-pressed") !== "false";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (host) init().catch((e) => console.warn("sketchbook:", e));

async function init() {
  const PW = 1, PH = 1.5, T = 0.008, SEG = 48;
  const TEX_W = 720, TEX_H = Math.round(TEX_W * PH / PW);

  /* ---------- Page art, drawn to canvases ---------- */
  await Promise.all([document.fonts.load('64px "Reenie Beanie"'), document.fonts.load('500 20px "Geist Mono"')]).catch(() => {});
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function paper(ctx, w, h, tint = "#fcfaf6") {
    ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(img, 0, 0);
  }
  /** Shade toward the spine, so the gutter reads; `side` is which edge the spine is on. */
  function gutter(ctx, w, h, side) {
    const g = side === "left" ? ctx.createLinearGradient(0, 0, w * 0.16, 0) : ctx.createLinearGradient(w, 0, w * 0.84, 0);
    g.addColorStop(0, "rgba(40,30,20,.16)"); g.addColorStop(1, "rgba(40,30,20,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  async function sketchFace(s, n, side) {
    const c = document.createElement("canvas"); c.width = TEX_W; c.height = TEX_H;
    const ctx = c.getContext("2d");
    paper(ctx, TEX_W, TEX_H);
    if (s.img) {
      const im = await loadImg(s.img);
      const k = Math.max(TEX_W / im.width, TEX_H / im.height);
      ctx.drawImage(im, (TEX_W - im.width * k) / 2, (TEX_H - im.height * k) / 2, im.width * k, im.height * k);
    } else {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="600" height="600"><g fill="none" stroke="#1d1b22" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${DOODLES[s.doodle] || ""}</g></svg>`;
      const im = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
      const sz = TEX_W * 0.8;
      ctx.drawImage(im, (TEX_W - sz) / 2, TEX_H * 0.12, sz, sz);
      ctx.fillStyle = "#35326f"; ctx.font = `${Math.round(TEX_W * 0.085)}px "Reenie Beanie", cursive`; ctx.textAlign = "center";
      ctx.fillText(s.caption || "", TEX_W / 2, TEX_H * 0.86);
    }
    ctx.fillStyle = "#a39b8a"; ctx.font = `500 ${Math.round(TEX_W * 0.026)}px "Geist Mono", monospace`;
    ctx.textAlign = side === "left" ? "right" : "left";
    ctx.fillText(String(n).padStart(2, "0"), side === "left" ? TEX_W * 0.92 : TEX_W * 0.08, TEX_H * 0.96);
    gutter(ctx, TEX_W, TEX_H, side);
    return c;
  }
  function noteFace(lines, small, side) {
    const c = document.createElement("canvas"); c.width = TEX_W; c.height = TEX_H;
    const ctx = c.getContext("2d");
    paper(ctx, TEX_W, TEX_H);
    ctx.fillStyle = "#1d1b22"; ctx.textAlign = "center";
    ctx.font = `${Math.round(TEX_W * 0.1)}px "Reenie Beanie", cursive`;
    lines.forEach((l, i) => ctx.fillText(l, TEX_W / 2, TEX_H * 0.46 + (i - (lines.length - 1) / 2) * TEX_W * 0.11));
    if (small) { ctx.fillStyle = "#a39b8a"; ctx.font = `500 ${Math.round(TEX_W * 0.026)}px "Geist Mono", monospace`; ctx.fillText(small, TEX_W / 2, TEX_H * 0.62); }
    gutter(ctx, TEX_W, TEX_H, side);
    return c;
  }
  /** A seeded random, so the painted cover looks the same on every visit. */
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  /** One loaded brush stroke along a cubic curve: a soft body, then dozens of bristle lines across its width that
      thin out and break up toward the ends, like gouache dragged with a flat brush. */
  function brush(ctx, pts, width, color, rand) {
    const [p0, p1, p2, p3] = pts, n = 140, path = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      path.push([x, y]);
    }
    const norm = path.map((p, i) => { const q = path[Math.min(i + 1, n)], r = path[Math.max(i - 1, 0)], dx = q[0] - r[0], dy = q[1] - r[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; });
    const shade = (k) => { const c = parseInt(color.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(c >> 16)},${f((c >> 8) & 255)},${f(c & 255)})`; };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalAlpha = 0.92; ctx.strokeStyle = color; ctx.lineWidth = width * 0.86;
    ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    const bristles = Math.round(width / 1.6);
    for (let b = 0; b < bristles; b++) {
      const off = (b / (bristles - 1) - 0.5) * width, k = 0.82 + rand() * 0.36, start = Math.floor(rand() * rand() * 30), end = n - Math.floor(rand() * rand() * 40);
      ctx.strokeStyle = shade(k); ctx.globalAlpha = 0.35 + rand() * 0.45; ctx.lineWidth = 1.2 + rand() * 2.6;
      ctx.beginPath();
      let pen = false;
      for (let i = start; i <= end; i++) {
        const [x, y] = path[i], [nx, ny] = norm[i], j = (rand() - 0.5) * 1.2;
        const px = x + nx * (off + j), py = y + ny * (off + j);
        if (pen) ctx.lineTo(px, py); else { ctx.moveTo(px, py); pen = true; }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  /** The cover: warm, looping brush strokes on cream, in the spirit of a painted notebook, with black handwriting.
      The back cover carries on the same strokes, mirrored, so the two read as one wrap-around painting. */
  function coverFace(front) {
    const c = document.createElement("canvas"); c.width = TEX_W; c.height = TEX_H;
    const ctx = c.getContext("2d"), W = TEX_W, H = TEX_H, S = W / 720, rand = rng(front ? 7 : 11);
    paper(ctx, W, H, "#fbeee2");
    ctx.save();
    if (!front) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    const P = (x, y) => [x * S, y * S];
    const strokes = [
      [[P(-60, 330), P(120, 80), P(420, -30), P(560, -90)], 150, "#f5a640"],
      [[P(80, -60), P(140, 300), P(420, 330), P(780, 210)], 120, "#f7bd52"],
      [[P(-60, 600), P(220, 520), P(470, 610), P(790, 470)], 105, "#f2774f"],
      [[P(-50, 230), P(60, 560), P(-30, 900), P(150, 1130)], 125, "#e8542c"],
      [[P(790, 330), P(420, 250), P(240, 560), P(360, 800)], 135, "#f07aa0"],
      [[P(360, 800), P(450, 980), P(720, 900), P(790, 700)], 135, "#f07aa0"],
      [[P(800, 60), P(600, 330), P(780, 660), P(540, 900)], 165, "#e93a62"],
      [[P(540, 900), P(400, 1050), P(210, 990), P(120, 1140)], 165, "#e93a62"],
      [[P(330, 1140), P(320, 930), P(130, 780), P(-60, 840)], 115, "#f6a6bd"],
    ];
    for (const [pts, w, col] of strokes) brush(ctx, pts, w * S, col, rand);
    ctx.restore();
    ctx.fillStyle = "#1d1b22";
    ctx.shadowColor = "rgba(255,246,236,.7)"; ctx.shadowBlur = 6 * S;
    /** Handwriting sized to fit `maxW` of the cover, centred on (cx, cy) and tilted by `rot`. */
    const scrawl = (text, cx, cy, rot, maxW) => {
      let px = W * 0.085;
      ctx.font = `${px}px "Reenie Beanie", cursive`;
      const w = ctx.measureText(text).width;
      if (w > maxW) { px *= maxW / w; ctx.font = `${px}px "Reenie Beanie", cursive`; }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.textAlign = "center"; ctx.fillText(text, 0, 0); ctx.restore();
    };
    if (front) {
      scrawl("drawn for the fun of it", W * 0.6, H * 0.355, -0.2, W * 0.46);
      scrawl("and kept for the love of it", W * 0.5, H * 0.87, -0.1, W * 0.74);
    } else {
      scrawl("K.A. · sketchbook", W * 0.5, H * 0.92, 0, W * 0.5);
    }
    ctx.shadowColor = "transparent";
    const g = front ? ctx.createLinearGradient(0, 0, W * 0.08, 0) : ctx.createLinearGradient(W, 0, W * 0.92, 0);
    g.addColorStop(0, "rgba(90,30,20,.22)"); g.addColorStop(1, "rgba(90,30,20,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    return c;
  }

  /* faces in reading order: [front of leaf 0, back of leaf 0, front of leaf 1, ...]; fronts sit right of the spine, backs left */
  const faces = [coverFace(true), noteFace(["If found, please", "return to Kartik."], "BERLIN · SKETCHES BETWEEN DEPLOYS", "right")];
  for (let i = 0; i < SKETCHES.length; i++) faces.push(await sketchFace(SKETCHES[i], i + 1, faces.length % 2 ? "right" : "left"));
  faces.push(noteFace(["more pages", "soon :)"], "", faces.length % 2 ? "right" : "left"));
  if (faces.length % 2 === 0) faces.push(noteFace([], "", "right"));
  faces.push(coverFace(false));
  const N = faces.length / 2;

  /* ---------- Scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const canvas = renderer.domElement;
  canvas.className = "sk-canvas";
  host.appendChild(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0.45, 6.2);
  camera.lookAt(0, -0.04, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcd7ce, 1.75));
  const key = new THREE.DirectionalLight(0xfffaf0, 1.9);
  key.position.set(-2.2, 2.8, 3.6);
  scene.add(key);

  const book = new THREE.Group();
  scene.add(book);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); return t; };
  const edgePaper = new THREE.MeshStandardMaterial({ color: 0xf8f6f1, roughness: 0.9 });
  const edgeCover = new THREE.MeshStandardMaterial({ color: 0xf3dccb, roughness: 0.7 });

  /** Each leaf is a thin box, so a turning page always shows paper on both sides and along its rim, never the page behind. */
  const leaves = [];
  for (let j = 0; j < N; j++) {
    const hard = j === 0 || j === N - 1, th = hard ? T * 2.4 : T, w = hard ? PW * 1.04 : PW;
    const geo = new THREE.BoxGeometry(w, hard ? PH * 1.03 : PH, th, SEG, 1, 1);
    geo.translate(w / 2, 0, 0);
    const base = geo.attributes.position.array.slice();
    const edge = hard ? edgeCover : edgePaper;
    const front = new THREE.MeshStandardMaterial({ map: tex(faces[2 * j]), roughness: hard ? 0.62 : 0.78 });
    const back = new THREE.MeshStandardMaterial({ map: tex(faces[2 * j + 1]), roughness: hard ? 0.62 : 0.78 });
    const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, front, back]);
    book.add(mesh);
    leaves.push({ mesh, geo, base, th, w, hard, cur: null, tgt: null });
  }

  /* A silver ribbon bookmark hanging out of the bottom of the book, a few twisted strands that sway as pages turn. */
  const ribbonTex = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 256;
    const x = c.getContext("2d"), r = rng(3);
    x.fillStyle = "#b9b9bd"; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 26; i++) { x.strokeStyle = r() > 0.5 ? "#e9e9ee" : "#8d8d93"; x.lineWidth = 1 + r() * 2; x.beginPath(); const sx = r() * 64; x.moveTo(sx, 0); x.lineTo(sx + (r() - 0.5) * 10, 256); x.stroke(); }
    return tex(c);
  })();
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.22, 1, 6), new THREE.MeshStandardMaterial({ map: ribbonTex, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide }));
  ribbon.geometry.translate(0, -0.11, 0);
  ribbon.position.set(0.09, -PH * 0.515, -0.03);
  book.add(ribbon);

  /* ---------- Layout ---------- */
  let at = 0, shift = -PW / 2, shiftTgt = -PW / 2;
  const GUTTER = 0.5, K = 2.1;
  /** Where leaf j rests: angle around the spine (0 = flat to the right, PI = flat to the left, toward the camera between),
      an offset outward and back for every page beneath the top one so the stacks fan, and `g`, how steeply the page
      rises out of the gutter before it flattens (signed: + on the right, - on the left). */
  function rest(j) {
    const closed = at === 0 || at === N, turned = j < at;
    /* open, the covers lie flat at the back from the spine out, so whatever lifts off the stacks has red board behind it */
    if (!closed && leaves[j].hard) return { ang: turned ? Math.PI + 0.05 : -0.05, x: 0, z: -0.25, g: 0 };
    const d = Math.min(turned ? at - 1 - j : j - at, 6);
    const v = closed ? 0.12 : 0.05, spread = closed ? 0.1 : 1, g = closed || leaves[j].hard ? 0 : GUTTER * (1 - d * 0.12);
    const ang = turned ? Math.PI - v + d * 0.03 * spread : v - d * 0.03 * spread;
    const out = d * 0.065 * spread, back = -d * (closed ? T * 1.4 : 0.035);
    return { ang, x: turned ? -out : out, z: back, g: turned ? -g : g };
  }
  leaves.forEach((l, j) => { l.cur = { ...rest(j), curl: 0, lift: 0 }; l.tgt = rest(j); });

  /** Bend a leaf. Along the page (s from spine 0 to edge 1) the direction is
        ang + g * e^(-5s)            the rise out of the gutter, which fades as the page lifts,
          - curl * s^1.7 * (1 + 0.3y) the far edge trailing (or leading, when dragged) the turn, a little more at the top
      so a turning page rolls like paper instead of swinging like a board. The two long edges are bent separately and
      the face is ruled between them, which gives the slight diagonal of a page lifted by its corner. */
  const curveB = { x: new Float32Array(SEG + 1), z: new Float32Array(SEG + 1), a: new Float32Array(SEG + 1) };
  const curveT = { x: new Float32Array(SEG + 1), z: new Float32Array(SEG + 1), a: new Float32Array(SEG + 1) };
  function curve(out, ang, g, curl, W) {
    const ds = W / SEG;
    let px = 0, pz = 0;
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG, a = ang + g * Math.exp(-5 * s) - curl * Math.pow(s, 1.7);
      out.x[i] = px; out.z[i] = pz; out.a[i] = a;
      px += Math.cos(a) * ds; pz += Math.sin(a) * ds;
    }
  }
  function shape(l) {
    const p = l.geo.attributes.position.array, b = l.base, c = l.cur, W = l.w, half = (l.hard ? PH * 1.03 : PH) / 2;
    const curl = l.hard ? c.curl * 0.25 : c.curl;
    curve(curveB, c.ang, c.g, curl * 0.7, W);
    curve(curveT, c.ang, c.g, curl * 1.3, W);
    for (let v = 0; v < p.length; v += 3) {
      const s = Math.min(Math.max(b[v] / W, 0), 1), f = s * SEG, i = Math.min(Math.floor(f), SEG - 1), t = f - i;
      const yn = (b[v + 1] / half + 1) / 2, off = b[v + 2];
      const bx = curveB.x[i] + (curveB.x[i + 1] - curveB.x[i]) * t, bz = curveB.z[i] + (curveB.z[i + 1] - curveB.z[i]) * t, ba = curveB.a[i] + (curveB.a[i + 1] - curveB.a[i]) * t;
      const tx = curveT.x[i] + (curveT.x[i + 1] - curveT.x[i]) * t, tz = curveT.z[i] + (curveT.z[i + 1] - curveT.z[i]) * t, ta = curveT.a[i] + (curveT.a[i + 1] - curveT.a[i]) * t;
      const xx = bx + (tx - bx) * yn, zz = bz + (tz - bz) * yn, a = ba + (ta - ba) * yn;
      p[v] = c.x + xx - Math.sin(a) * off;
      p[v + 1] = b[v + 1];
      p[v + 2] = c.z + c.lift + zz + Math.cos(a) * off;
    }
    l.geo.attributes.position.needsUpdate = true;
    l.geo.computeVertexNormals();
  }

  /* ---------- Sizing ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    /* fit about 2.5 page widths across, and the page height with room for the lift of a turning leaf */
    /* a phone has no room for the fanned stacks, so it frames just the open spread */
    const fitW = (camera.aspect < 1.4 ? 2.12 : 2.45) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const fitH = (PH + (camera.aspect < 1.4 ? 0.12 : 0.3)) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.z = Math.max(fitW, fitH) + 0.2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    kick();
  }
  new ResizeObserver(resize).observe(host);

  /* ---------- Paper sound ---------- */
  let ac = null;
  addEventListener("pointerdown", () => { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); } }, { once: true, passive: true });
  const audible = () => ac && soundOn() && ac.state === "running";
  /* The page turn is a real recording: flip 2 of "10 Book Page Flips" by StarNinjas (OpenGameArt, CC0), trimmed to
     the turn itself. Its loudest moment, the page landing, sits 0.48 s in, so a click starts it a beat into the turn. */
  let flipBuf = null;
  const loadFlip = () => {
    if (flipBuf || !ac) return;
    flipBuf = "loading";
    fetch("assets/audio/page-flip.m4a").then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((d) => { flipBuf = d; }).catch(() => { flipBuf = null; });
  };
  addEventListener("pointerdown", loadFlip, { passive: true });
  addEventListener("keydown", loadFlip);
  /** Play the page turn, a touch higher or lower each time so a run of turns never sounds copied. */
  function flip(rate = 1, level = 1) {
    if (!audible() || !(flipBuf instanceof AudioBuffer)) return;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = flipBuf;
    src.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
    g.gain.value = 0.9 * level;
    src.connect(g).connect(ac.destination);
    src.start();
  }

  /* ---------- Turning ---------- */
  const pageNo = (f) => (f >= 2 && f < 2 + SKETCHES.length ? f - 1 : 0);
  function label() {
    const a = pageNo(2 * at - 1), b = pageNo(2 * at);
    count.textContent = at === 0 ? "Cover" : at === N ? "The end" : a && b ? `Pages ${a}-${b} of ${SKETCHES.length}` : a || b ? `Page ${a || b} of ${SKETCHES.length}` : "Inside cover";
    prevBtn.disabled = at === 0;
    /* on the back cover the next button becomes "back to the start" */
    nextBtn.disabled = false;
    nextBtn.classList.toggle("restart", at === N);
    nextBtn.innerHTML = at === N ? "&#8634;" : "&#8250;";
    nextBtn.setAttribute("aria-label", at === N ? "Back to the cover" : "Next page");
  }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /** Animate leaf l from where it is now to its rest pose; `dir` is +1 for right to left, -1 back, 0 for a settle. */
  function launch(l, dir, dur) {
    l.anim = { from: { ...l.cur }, t0: performance.now(), dur, dir, landed: false };
  }
  function go(dir, fromDrag, quick) {
    const t = Math.max(0, Math.min(N, at + dir));
    if (t === at) return;
    const turning = dir > 0 ? leaves[at] : leaves[t];
    at = t;
    turning.tgt = rest(leaves.indexOf(turning));
    const left = Math.abs(turning.tgt.ang - turning.cur.ang) / Math.PI;
    const dur = Math.max(quick ? 260 : 320, (quick ? 420 : fromDrag ? 700 : 1050) * left);
    launch(turning, dir, dur);
    /* the pages it uncovers settle into their new pose only once the turning leaf is clear of them, so nothing
       underneath rises through it (the first sketch would otherwise poke through the cover as it opens) */
    const when = performance.now() + dur * 0.45;
    leaves.forEach((l, j) => { if (l !== turning) { l.tgtNext = rest(j); l.tgtAt = when; } });
    shiftTgt = at === 0 ? -PW / 2 : at === N ? PW / 2 : 0;
    label();
    /* a click: the recording starts a beat into the turn so its landing meets the page; a riffle plays it faster
       and softer; a drag that is let go only needs the landing, which comes sooner */
    if (quick) flip(1.4, 0.55);
    else if (fromDrag) setTimeout(() => flip(1.15), Math.max(0, dur * 0.85 - 420));
    else setTimeout(() => flip(), Math.max(0, dur * 0.82 - 480));
    kick();
  }
  /** Riffle back to the cover: every turned leaf falls back in quick succession, like thumbing the pages shut. */
  let riffling = null;
  function riffle() {
    if (riffling || at === 0) return;
    riffling = setInterval(() => {
      if (at === 0) { clearInterval(riffling); riffling = null; return; }
      go(-1, false, true);
    }, 85);
  }
  /* a long press on the back button riffles all the way to the cover */
  let holdTimer = null, held = false;
  prevBtn.addEventListener("pointerdown", () => { held = false; holdTimer = setTimeout(() => { held = true; riffle(); }, 550); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => prevBtn.addEventListener(ev, () => clearTimeout(holdTimer)));
  prevBtn.addEventListener("click", () => { if (!held) go(-1); held = false; });
  nextBtn.addEventListener("click", () => (at === N ? riffle() : go(1)));
  host.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "Home") { e.preventDefault(); riffle(); }
  });

  /* Dragging: grab the right page to pull it over, or the left one to pull it back. The page follows the pointer around
     the spine with its edge leading, and on release it finishes the turn or falls back, depending on how far and fast. */
  const v3 = new THREE.Vector3();
  const toScreen = (x) => { v3.set(x, 0, 0).applyMatrix4(book.matrixWorld).project(camera); return v3.x; };
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    drag = { x0: e.clientX, t0: performance.now(), lastX: e.clientX, lastT: performance.now(), vx: 0, leaf: null, dir: 0, r };
    if (at === 0 || at === N) return;
    const spine = toScreen(0), dir = nx > spine ? 1 : -1, l = dir > 0 ? leaves[at] : leaves[at - 1];
    if (l.hard) return;
    drag.leaf = l; drag.dir = dir;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !drag.leaf) return;
    const now = performance.now();
    drag.vx = (e.clientX - drag.lastX) / Math.max(now - drag.lastT, 1); drag.lastX = e.clientX; drag.lastT = now;
    if (!drag.moving && Math.abs(e.clientX - drag.x0) < 6) return;
    if (!drag.moving) drag.moving = true;
    const r = drag.r, spine = toScreen(0), edge = toScreen(PW) - spine;
    const nx = Math.min(Math.max((((e.clientX - r.left) / r.width) * 2 - 1 - spine) / edge, -1), 1);
    const l = drag.leaf, ang = Math.acos(nx), p = ang / Math.PI;
    l.anim = null;
    l.cur.ang = ang;
    l.cur.g = GUTTER * Math.cos(Math.PI * p);
    l.cur.curl = -drag.dir * K * 0.45 * Math.sin(Math.PI * p);
    l.cur.lift = 0.03 * Math.sin(Math.PI * p);
    l.dragging = true;
    kick();
  });
  const release = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moving) {
      if (Math.abs(e.clientX - d.x0) > 40) return go(e.clientX < d.x0 ? 1 : -1);
      const r = d.r, nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      return go(at === 0 ? 1 : at === N ? -1 : nx > toScreen(0) ? 1 : -1);
    }
    const l = d.leaf; l.dragging = false;
    const p = l.cur.ang / Math.PI, flick = d.vx * -d.dir > 0.35;
    const done = d.dir > 0 ? p > 0.5 || flick : p < 0.5 || flick;
    if (done) go(d.dir, true);
    else { l.tgt = rest(leaves.indexOf(l)); launch(l, -d.dir, 420); kick(); }
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  /* ---------- Loop: runs only while something moves ---------- */
  let running = false, last = 0;
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 6);
    let moving = !!drag;
    for (const l of leaves) {
      const c = l.cur, g = l.tgt;
      if (l.tgtNext) { if (now >= l.tgtAt) { l.tgt = l.tgtNext; l.tgtNext = null; } moving = true; }
      if (l.dragging) { shape(l); moving = true; continue; }
      if (l.anim) {
        const a = l.anim, raw = reduceMotion ? 1 : Math.min((now - a.t0) / a.dur, 1), e = ease(raw), f = a.from;
        c.ang = f.ang + (g.ang - f.ang) * e;
        /* a leaf sinking back (the cover going under the open pages) only sinks once it is past the spine, and one
           rising rises early, so a turning leaf never dips behind the page it is still covering */
        const zt = g.z < f.z ? Math.min(Math.max((e - 0.55) / 0.45, 0), 1) : Math.min(e / 0.45, 1);
        c.x = f.x + (g.x - f.x) * e; c.z = f.z + (g.z - f.z) * zt * zt * (3 - 2 * zt);
        c.g = f.g + (g.g - f.g) * e;
        /* the far edge trails the turn most as the page lifts, then rolls flat before it lands */
        const roll = Math.sin(Math.PI * Math.pow(e, 0.7));
        c.curl = f.curl * (1 - e) + a.dir * K * roll * (a.dir ? 1 : 0);
        c.lift = f.lift * (1 - e) + (a.dir ? 0.035 * Math.sin(Math.PI * e) : 0);
        if (raw >= 1) { l.anim = null; Object.assign(c, g); c.curl = 0; c.lift = 0; l.settle = now; }
        moving = true;
      } else {
        c.ang += (g.ang - c.ang) * k; c.x += (g.x - c.x) * k; c.z += (g.z - c.z) * k; c.g += (g.g - c.g) * k;
        /* a last little wobble of the far edge after it lands */
        const since = l.settle ? (now - l.settle) / 1000 : 9;
        c.curl = since < 0.6 ? 0.07 * Math.sin(since * 26) * Math.exp(-since * 7) : 0;
        if (since < 0.6 || Math.abs(g.ang - c.ang) > 1e-3 || Math.abs(g.x - c.x) > 1e-4 || Math.abs(g.z - c.z) > 1e-4) moving = true;
        else { Object.assign(c, g); c.curl = 0; }
      }
      shape(l);
    }
    shift += (shiftTgt - shift) * k;
    if (Math.abs(shiftTgt - shift) > 1e-4) moving = true; else shift = shiftTgt;
    book.position.x = shift;
    ribbon.position.x = at === N ? -0.09 : 0.09;
    ribbon.rotation.z = 0.12 * Math.sin(now / 420) * (moving ? 1 : 0) + 0.05;
    book.updateMatrixWorld();
    renderer.render(scene, camera);
    if (moving) requestAnimationFrame(frame); else running = false;
  }
  label();
  resize();
  kick();
  /* the page scrolls by transform, so re-render after layout settles */
  addEventListener("load", () => { resize(); kick(); });
}
