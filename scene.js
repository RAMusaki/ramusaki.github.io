// The card itself: a memory stick (RAM) lying on an amber table. Each chip is a small box that opens and shows one project.
// Units are centimetres. On the stick: x runs along it, y goes up from the gold contacts, z sticks out of the front.
import * as THREE from './lib/three.module.min.js';
import { EMBLEM } from './brand.js';

const L = 13.3, H = 3.5, T = .13, CW = 1.16, CH = 1.5, CY = -.1, FLOAT = .55;
const C = { red: '#a41c13', trace: '#bd3527', deep: '#6d100c', cream: '#fff1dc', ink: '#2b0d0b', chip: '#191112', gold: '#f2b23c', amber: '#f5a02a' };
const CHIPS = [ // label on the lid, where it sits, which section it belongs to
  ['SOCCER PACKS', -5.78, 1], ['GAME JAMS', -4.42, 1], ['WEB DEV', -3.06, 2], ['MUSAKI', -1.70, 3],
  ['SCREEN SOLVER', 1.70, 4], ['RAM WATCH', 3.06, 4], ['RAM VOICE', 4.42, 4], ['PRICE BOT', 5.78, 4]];
// One camera position per section. t: point it looks at, az/el: angles in degrees, w/h: how much of the world must fit, sx/sy: where the point lands on screen.
const KEYS = [ // amin: where little Amin stands (x, z); on: 1 on the stick, 0 on the table; big: his height; fit: height of the subject where the text stands above it
  { t: [.25, .5, .25], az: -13, el: 50, w: 14.3, h: 8, sx: .5, sy: .66, amin: [4.7, 3.05], on: 0, big: 1.75, fit: 5.7 },
  { t: [-5.1, 1.15, -.1], az: 9, el: 19, w: 5.9, h: 4.1, sx: .69, sy: .55, amin: [-6.3, 1.12], on: 1, big: .95, fit: 2.9 },
  { t: [-2.8, 1.1, 0], az: -20, el: 17, w: 5.9, h: 4, sx: .67, sy: .56, amin: [-5.35, 1.12], on: 1, big: .95, fit: 3 },
  { t: [-1.7, 1.15, 0], az: 17, el: 16, w: 5.6, h: 3.9, sx: .32, sy: .56, amin: [-.55, 1.12], on: 1, big: .95, fit: 2.9 },
  { t: [3.74, .8, .1], az: 0, el: 21, w: 7.9, h: 4.4, sx: .5, sy: .72, amin: [6.95, 1.12], on: 1, big: .95, fit: 3.45 },
  { t: [0, 1.95, 0], az: -7, el: 9, w: 17.4, h: 9.4, sx: .5, sy: .72, amin: [7.75, 1.5], on: 0, big: 1.7, fit: 4.7 }];
const LITE = [ // the same scenes framed as separate pictures for phones
  { t: [.2, .5, .1], az: -58, el: 52, w: 11.6, h: 11.6, sx: .5, sy: .485, amin: [3.2, 3.6] }, { w: 3.9, h: 3.5, sx: .5, sy: .56 }, { w: 4.7, h: 3.6, sx: .5, sy: .56 }, { w: 3.6, h: 3.5, sx: .5, sy: .56 }, { w: 6.3, h: 3.2, sx: .5, sy: .6 }, { w: 16, h: 7, sx: .5, sy: .55, amin: [6.3, 1.9] }];
const FLIP = { t: [0, .5, 0], az: 0, el: 88, w: 14.2, h: 4.2, sx: .5, sy: .665 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), rad = d => d * Math.PI / 180;
const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
async function unpack() { // all the art in one packed file
  const b = new Uint8Array(await (await fetch('img/art.bin')).arrayBuffer()); for (let i = 0, k = 0x3C6E51A9; i < b.length; i++) { k ^= k << 13; k ^= k >>> 17; k ^= k << 5; b[i] ^= k & 255; }
  const size = new DataView(b.buffer); let from = 1 + b[0] * 4;
  return Promise.all(Array.from({ length: b[0] }, (_, i) => new Promise((ok, no) => { const n = size.getUint32(1 + i * 4, true), url = URL.createObjectURL(new Blob([b.subarray(from, from += n)])), im = new Image(); im.onload = () => { URL.revokeObjectURL(url); ok(im); }; im.onerror = no; im.src = url; })));
}

export async function start(canvas, { calm = false, onSlow = () => {}, onPick = () => {}, still = false } = {}) {
  const names = ['amin', 'pack', 'ball', 'duel', 'ghost', 'yuki', 'rain', 'pitch', 'room.jpg', 'site.webp', 'cat.webp', 'barber.webp'];
  const [pics] = await Promise.all([unpack(), document.fonts.load('700 40px Tektur', 'RAM'), document.fonts.load('500 40px Geologica', 'aə')]);
  const img = Object.fromEntries(names.map((n, i) => [n.split('.')[0], pics[i]]));

  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  let sharp = Math.min(devicePixelRatio || 1, 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .5, 120), maxAniso = gl.capabilities.getMaxAnisotropy();

  /* ---------- light: a warm lamp from the upper left, and a soft room for the gold to reflect ---------- */
  {
    const room = new THREE.Scene(); room.background = new THREE.Color('#d98a3c');
    const panel = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(-6, 9, 5, 9, 5, '#fff3dd', 5); panel(9, 5, 2, 4, 9, '#ffd49a', 2.4); panel(0, 1.6, 12, 22, 5, '#fff0d8', 3); panel(0, -8, 0, 20, 20, '#8a3a12', .7); panel(0, 2.6, -11, 24, 3.4, '#ffe2ad', 2.6); panel(0, 9, -8, 24, 5, '#ffeccb', 3.2); panel(3, 5.6, -10, 24, 1.1, '#7a2410', .5);
    const g = new THREE.PMREMGenerator(gl); scene.environment = g.fromScene(room, .03).texture; scene.environmentIntensity = .55; g.dispose();
  }
  const lamp = new THREE.DirectionalLight('#fff0da', 2.8), aim = new THREE.Object3D(); scene.add(lamp, aim, new THREE.HemisphereLight('#fff4e4', '#d9772a', 1.05)); lamp.target = aim;
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .02; lamp.shadow.radius = 3.5;
  Object.assign(lamp.shadow.camera, { near: 1, far: 60 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color: '#8a2f04', opacity: .5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* ---------- helpers ---------- */
  const tex = (c, pixel) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; } else t.anisotropy = Math.min(8, maxAniso); return t; };
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const add = (to, geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function rounded(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0).lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2).lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI).lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
  const thick = (shape, d, bevel = .015) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10, bevelEnabled: bevel > 0 });
  // Pixel art with real thickness: every edge of the drawing gets a wall in the colour of its pixel. A strip of frames gives an animation.
  function relief(im, frames, height, depth, o = {}) {
    const [c, g] = paper(im.width, im.height); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width / frames, h = c.height, u = height / h;
    const on = (f, x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y * c.width) + f * w + x) * 4 + 3] > 120;
    const geos = Array.from({ length: frames }, (_, f) => {
      const p = [], n = [], t = [], ix = [], X = x => (x - w / 2) * u, Y = y => (h - y) * u, q = depth / 2;
      const quad = (a, b, cc, e, nn, uv) => { const k = p.length / 3; p.push(...a, ...b, ...cc, ...e); for (let i = 0; i < 4; i++) n.push(...nn); t.push(...uv); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      const U = x => (f * w + x) / c.width, W = y => 1 - y / h, u0 = U(0), u1 = U(w);
      quad([X(0), 0, q], [X(w), 0, q], [X(w), Y(0), q], [X(0), Y(0), q], [0, 0, 1], [u0, 0, u1, 0, u1, 1, u0, 1]);
      quad([X(w), 0, -q], [X(0), 0, -q], [X(0), Y(0), -q], [X(w), Y(0), -q], [0, 0, -1], [u1, 0, u0, 0, u0, 1, u1, 1]);
      const run = (len, test, put) => { let s = -1; for (let i = 0; i <= len; i++) { const hit = i < len && test(i); if (hit && s < 0) s = i; if (!hit && s >= 0) { put(s, i); s = -1; } } };
      for (let y = 0; y < h; y++) {
        const v = W(y + .5);
        run(w, x => on(f, x, y) && !on(f, x, y - 1), (a, b) => quad([X(a), Y(y), q], [X(b), Y(y), q], [X(b), Y(y), -q], [X(a), Y(y), -q], [0, 1, 0], [U(a), v, U(b), v, U(b), v, U(a), v]));
        run(w, x => on(f, x, y) && !on(f, x, y + 1), (a, b) => quad([X(a), Y(y + 1), -q], [X(b), Y(y + 1), -q], [X(b), Y(y + 1), q], [X(a), Y(y + 1), q], [0, -1, 0], [U(a), v, U(b), v, U(b), v, U(a), v]));
      }
      for (let x = 0; x < w; x++) {
        const v = U(x + .5);
        run(h, y => on(f, x, y) && !on(f, x - 1, y), (a, b) => quad([X(x), Y(b), -q], [X(x), Y(b), q], [X(x), Y(a), q], [X(x), Y(a), -q], [-1, 0, 0], [v, W(b), v, W(b), v, W(a), v, W(a)]));
        run(h, y => on(f, x, y) && !on(f, x + 1, y), (a, b) => quad([X(x + 1), Y(b), q], [X(x + 1), Y(b), -q], [X(x + 1), Y(a), -q], [X(x + 1), Y(a), q], [1, 0, 0], [v, W(b), v, W(b), v, W(a), v, W(a)]));
      }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); G.setIndex(ix); return G;
    });
    const map = tex(c, true), m = new THREE.Mesh(geos[0], new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', emissiveIntensity: .42, color: '#c9c0b8', roughness: 1, envMapIntensity: .25, alphaTest: .5, ...o }));
    m.castShadow = true; m.receiveShadow = false; m.userData.frame = i => { m.geometry = geos[((i | 0) % frames + frames) % frames]; }; return m;
  }

  /* ---------- the printed board ---------- */
  const S = 300, X = x => (x + L / 2) * S, Y = y => (H / 2 - y) * S;
  const PINS = 76, pinX = i => (i - (PINS - 1) / 2) * .168, KEY = .588; // KEY: the notch between the contacts
  function traces(g, colour, k) {
    g.strokeStyle = colour; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = .034 * S * k;
    const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x) * k, Y(y) * k)); g.stroke(); };
    CHIPS.forEach(([, cx], i) => {
      for (let j = 0; j < 7; j++) {
        const x = cx - .45 + j * .15, px = pinX(Math.round((cx * 1.03 + (j - 3) * .168) / .168 + (PINS - 1) / 2)), y = -1.02 - Math.abs(j - 3) * .03;
        path([[x, -.8], [x, y], [px, y - Math.abs(px - x)], [px, -1.4]]);
      }
      const side = cx < 0 ? -1 : 1, n = cx < 0 ? 3 - i : i - 4;
      for (let j = 0; j < 3; j++) { const x = cx - side * (.2 + j * .11), y = .79 + (n * 3 + j) * .042; path([[x, .6], [x, y - .05], [x - side * .05, y], [side * (.62 - (n * 3 + j) * .035), y], [side * (.52 - (n * 3 + j) * .035), y - .1], [side * (.52 - (n * 3 + j) * .035), .5]]); }
    });
  }
  const outline = new THREE.Shape(), a = L / 2, b = H / 2; // notches on both short sides, and the key notch at the bottom
  outline.moveTo(-a, -b).lineTo(KEY - .085, -b).lineTo(KEY - .085, -b + .3).absarc(KEY, -b + .3, .085, Math.PI, 0, true).lineTo(KEY + .085, -b).lineTo(a, -b).lineTo(a, -.2).absarc(a, 0, .16, -Math.PI / 2, Math.PI / 2, true).lineTo(a, b - .1).lineTo(a - .1, b).lineTo(-a + .1, b).lineTo(-a, b - .1).lineTo(-a, .16).absarc(-a, 0, .16, Math.PI / 2, -Math.PI / 2, true).lineTo(-a, -b);
  const plain = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / L, 1 / H); t.offset.set(.5, .5); return t; };
  const [face, fg] = paper(L * S, H * S), [glowC, gg] = paper(L * S / 2, H * S / 2), [backC, bg] = paper(L * S / 2, H * S / 2);
  const emblem = new Path2D(EMBLEM);
  {
    fg.fillStyle = C.red; fg.fillRect(0, 0, face.width, face.height);
    fg.fillStyle = C.deep; fg.globalAlpha = .28; fg.fillRect(0, Y(-1.36), face.width, 400); fg.globalAlpha = 1;
    traces(fg, C.trace, 1); gg.fillStyle = '#000'; gg.fillRect(0, 0, glowC.width, glowC.height); traces(gg, '#fff', .5);
    bg.fillStyle = C.red; bg.fillRect(0, 0, backC.width, backC.height); traces(bg, C.trace, .5);
    fg.strokeStyle = C.cream; fg.lineWidth = 6;
    for (const [, cx] of CHIPS) { // white corner marks around each chip, as printed on real boards
      const w = CW / 2 + .05, h = CH / 2 + .05, q = .16; for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { fg.beginPath(); fg.moveTo(X(cx + sx * w), Y(CY + sy * (h - q))); fg.lineTo(X(cx + sx * w), Y(CY + sy * h)); fg.lineTo(X(cx + sx * (w - q)), Y(CY + sy * h)); fg.stroke(); }
    }
    for (const x of [-6.32, 6.32]) for (const y of [1.42, -1.1]) { fg.fillStyle = C.gold; fg.beginPath(); fg.arc(X(x), Y(y), .1 * S, 0, 7); fg.fill(); fg.fillStyle = C.ink; fg.beginPath(); fg.arc(X(x), Y(y), .05 * S, 0, 7); fg.fill(); }
    fg.fillStyle = C.cream; fg.textBaseline = 'middle'; fg.font = `700 ${.36 * S}px Tektur`; fg.textAlign = 'left'; fg.fillText('AMIN RAHIMOV', X(-6.05), Y(1.52)); fg.textAlign = 'right'; fg.fillText('BAKU', X(6.05), Y(1.52));
    fg.textAlign = 'center'; fg.font = `800 ${.36 * S}px Tektur`; fg.fillText('RAM', X(0), Y(-.72));
  }
  const stick = new THREE.Group(), tilt = new THREE.Group(); scene.add(stick); stick.add(tilt);
  const boardMat = mat('#fff', { map: plain(tex(face)), emissiveMap: plain(tex(glowC)), emissive: '#ffe2a0', emissiveIntensity: 0, roughness: .6, envMapIntensity: .3 });
  const body = new THREE.ExtrudeGeometry(outline, { depth: T, bevelEnabled: false, curveSegments: 14 });
  add(tilt, body, [mat('#fff', { map: plain(tex(backC)), roughness: .6, envMapIntensity: .3 }), mat('#d9b27a', { roughness: .8 })], 0, 0, -T / 2);
  add(tilt, new THREE.ShapeGeometry(outline, 14), boardMat, 0, 0, T / 2 + .002, false);
  const goldMat = mat(C.gold, { metalness: 1, roughness: .26, envMapIntensity: 1.7, emissive: '#7a4200', emissiveIntensity: .55 });
  const pins = new THREE.InstancedMesh(box(.118, .4, .012), goldMat, PINS * 2), M = new THREE.Matrix4(); let pinN = 0;
  for (let i = 0; i < PINS; i++) if (Math.abs(pinX(i) - KEY) > .15) for (const z of [T / 2 + .008, -T / 2 - .008]) pins.setMatrixAt(pinN++, M.makeTranslation(pinX(i), -1.54, z));
  pins.count = pinN; pins.receiveShadow = true; tilt.add(pins);
  { // small capacitors above the chips
    const at = []; for (const [, cx] of CHIPS) for (let j = 0; j < 2; j++) at.push([cx + (j ? .38 : -.38), -1.08 + (j ? 0 : .02)]);
    const mid = new THREE.InstancedMesh(box(.12, .108, .088), mat('#b98955'), at.length), ends = new THREE.InstancedMesh(box(.2, .1, .078), mat('#e9e2d8', { metalness: .8, roughness: .35 }), at.length);
    at.forEach(([x, y], i) => { mid.setMatrixAt(i, M.makeTranslation(x, y, T / 2 + .045)); ends.setMatrixAt(i, M.makeTranslation(x, y, T / 2 + .04)); }); tilt.add(mid, ends); mid.castShadow = ends.castShadow = false;
  }
  { // the gold RAM emblem in the middle: turn its outline from the drawing into a solid
    const s = new THREE.Shape(), k = 1.12 / 830, P = (x, y) => [(x - 441) * k, (428 - y) * k]; let cx = 0, cy = 0;
    for (const [, op, args] of EMBLEM.matchAll(/([MHVLCQZ])([^MHVLCQZ]*)/g)) { const n = (args.match(/-?[\d.]+/g) || []).map(Number); if (op === 'M' || op === 'L') { [cx, cy] = n; s[op === 'M' ? 'moveTo' : 'lineTo'](...P(cx, cy)); } if (op === 'H') s.lineTo(...P(cx = n[0], cy)); if (op === 'V') s.lineTo(...P(cx, cy = n[0])); if (op === 'C') { s.bezierCurveTo(...P(n[0], n[1]), ...P(n[2], n[3]), ...P(n[4], n[5])); cx = n[4]; cy = n[5]; } if (op === 'Q') { s.quadraticCurveTo(...P(n[0], n[1]), ...P(n[2], n[3])); cx = n[2]; cy = n[3]; } }
    add(tilt, thick(s, .07, .018), goldMat, 0, .06, T / 2 + .01);
  }
  { // the back: a paper label with the short version of the card
    const w = 11.4, h = 2.35, k = 200, [c, g] = paper(w * k, h * k); g.fillStyle = C.cream; g.fillRect(0, 0, c.width, c.height); g.fillStyle = C.red; g.fillRect(0, 0, 2.55 * k, c.height);
    g.save(); g.fillStyle = C.cream; g.translate(.52 * k, .3 * k); g.scale(1.5 * k / 830, 1.5 * k / 830); g.translate(-26, -50); g.fill(emblem); g.restore(); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `800 ${.42 * k}px Tektur`; g.fillText('RAM', 1.275 * k, 2.1 * k);
    g.fillStyle = C.ink; g.textAlign = 'left'; g.font = `800 ${.68 * k}px Tektur`; g.fillText('Amin Rahimov', 2.95 * k, .85 * k); g.font = `500 ${.29 * k}px Geologica`; g.fillText('Websites, Telegram bots, game art', 2.98 * k, 1.36 * k); g.fillText('GitHub: RAMusaki', 2.98 * k, 1.76 * k); g.fillText('LinkedIn: Amin Rəhimov', 2.98 * k, 2.13 * k);
    g.imageSmoothingEnabled = false; g.fillStyle = C.amber; g.fillRect(c.width - 2.2 * k, 0, 2.2 * k, c.height); g.drawImage(img.amin, 0, 0, 26, 30, c.width - 2.07 * k, .15 * k, 1.94 * k, 2.2 * k); // where a pass has its photo: pixel Amin
    const m = add(tilt, new THREE.PlaneGeometry(w, h), mat('#fff', { map: tex(c), roughness: .75, envMapIntensity: .3 }), 0, .28, -T / 2 - .006, false); m.rotation.x = Math.PI;
  }

  /* ---------- chips: a box, a lid on a hinge, and things that stand up when it opens ---------- */
  const dark = mat(C.chip, { roughness: .5, envMapIntensity: .45 }), hit = [];
  const chips = CHIPS.map(([name, cx, section], i) => {
    const g = new THREE.Group(); g.position.set(cx, CY, T / 2); tilt.add(g);
    add(g, box(CW, CH, .07), dark, 0, 0, .035); for (const s of [-1, 1]) { add(g, box(.05, CH, .06), dark, s * (CW / 2 - .025), 0, .1); add(g, box(CW, .05, .06), dark, 0, s * (CH / 2 - .025), .1); }
    const hinge = new THREE.Group(); hinge.position.set(0, CH / 2, .13); g.add(hinge);
    const [c, x] = paper(464, 600); x.fillStyle = C.chip; x.fillRect(0, 0, 464, 600); for (let k = 0; k < 900; k++) { x.fillStyle = k % 2 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.13)'; x.fillRect(Math.random() * 464, Math.random() * 600, 3, 3); }
    x.fillStyle = '#e6d3bf'; x.beginPath(); x.arc(52, 548, 15, 0, 7); x.fill(); x.textAlign = 'center'; const words = name.split(' '); let size = 104; x.font = `700 ${size}px Tektur`; while (Math.max(...words.map(w => x.measureText(w).width)) > 400) x.font = `700 ${--size}px Tektur`; words.forEach((w, k) => x.fillText(w, 232, 300 + (k - (words.length - 1) / 2) * size * 1.08 + size * .34));
    const lid = add(hinge, box(CW, CH, .07), dark, 0, -CH / 2, .035); lid.userData.chip = i; hit.push(lid);
    const top = add(hinge, new THREE.PlaneGeometry(CW - .03, CH - .03), mat('#fff', { map: tex(c), roughness: .5, envMapIntensity: .45 }), 0, -CH / 2, .0712, false);
    const inside = add(hinge, new THREE.PlaneGeometry(CW - .1, CH - .1), mat('#fff'), 0, -CH / 2, -.002, false); inside.rotation.x = Math.PI;
    const ground = add(g, new THREE.PlaneGeometry(CW - .1, CH - .1), mat('#fff'), 0, 0, .072, false);
    return { g, hinge, inside, ground, top, section, o: 0, v: 0, hover: 0, stands: [], tick: null };
  });
  // Doors are real links laid over things in the scene. A door covers the outline of its flat rectangles: [object, left, bottom, right, top, depth].
  const doors = [], door = (name, section, chip, rects, swell) => doors.push({ name, section, chip, rects, swell });
  const lidOf = k => [chips[k].hinge, -CW / 2, -CH, CW / 2, 0, 0], boxOf = k => [chips[k].g, -CW / 2, -CH / 2, CW / 2, CH / 2, .1];
  function shape(d) { // the outline on screen, in percent of the window
    const p = d.rects.flatMap(([o, l, b, r, t, z]) => [[l, b], [r, b], [r, t], [l, t]].map(([x, y]) => { const v = o.localToWorld(new THREE.Vector3(x, y, z)).project(cam); return [(v.x + 1) * 50, (1 - v.y) * 50]; })).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = l => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0])) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half([...p].reverse())];
  }
  // stand(chip, object, x, y): the object lies flat in the closed box and rises with the lid
  const stand = (k, o, x, y, rise = 1) => { const p = new THREE.Group(); p.position.set(x, y, .085); p.add(o); chips[k].g.add(p); chips[k].stands.push({ p, rise }); return p; };
  const dress = (k, back, ground, glow = .5) => { for (const [m, t] of [[chips[k].inside, back], [chips[k].ground, ground]]) { if (typeof t === 'string') m.material.color.set(t); else { m.material.map = t; m.material.emissiveMap = t; m.material.emissive.set('#fff'); m.material.emissiveIntensity = glow; m.material.color.set('#b9b0a8'); } m.material.roughness = .95; m.material.envMapIntensity = .2; } };
  const print = (im, pixel = true) => { const [c, g] = paper(im.width, im.height); g.drawImage(im, 0, 0); return tex(c, pixel); };

  { // SOCCER PACKS: a pack and a bouncing ball on the pitch
    dress(0, print(img.pitch), '#4f9c36'); const pack = relief(img.pack, 1, 1.12, .12); stand(0, pack, -.13, -.05); const ball = relief(img.ball, 1, .4, .16); stand(0, ball, .3, -.46); door('soccer', 1, 0, [lidOf(0), boxOf(0)], pack);
    chips[0].tick = t => { const k = Math.abs(Math.sin(t * 2.6)); ball.position.y = k * .5; ball.rotation.z = -Math.floor(t * 5) * .5; ball.scale.y = 1 - .12 * (1 - k) ** 6; pack.rotation.y = Math.sin(t * .9) * .22; };
    ball.geometry.translate(0, -.2, 0); ball.position.y = .2; const bounce = chips[0].tick; chips[0].tick = t => { bounce(t); ball.position.y += .2; };
  }
  { // GAME JAMS: rain behind the window (pm), a girl who turns into a ghost (Ghost Mirror), a card (GambleOrDie)
    const t = print(img.rain); t.repeat.set(1 / 8, 1); dress(1, t, '#45405f'); const ghost = relief(img.ghost, 1, 1.02, .05, { transparent: true, opacity: .9, emissiveIntensity: .75 }), girl = relief(img.yuki, 1, .92, .09), card = relief(img.duel, 1, .62, .05);
    const who = new THREE.Group(); who.add(ghost, girl); stand(1, who, -.2, .05); stand(1, card, .3, -.42); door('pm', 1, 1, [lidOf(1)]); door('ghost', 1, 1, [[who, -.36, 0, .36, .98, 0]], who); door('gamble', 1, 1, [[card, -.25, 0, .25, .64, .03]], card);
    chips[1].tick = s => { t.offset.x = Math.floor(s * 9) % 8 / 8; const g = s % 5 > 2.6; ghost.visible = g; girl.visible = !g; ghost.position.y = .06 + Math.sin(s * 2) * .05; card.rotation.y = Math.sin(s * 1.3) * .5; };
  }
  const crowd = []; let look = [0, 0]; // web section: a phone and a sign come out onto the board next to the open chip
  // web section: a phone and a sign come out onto the board next to the open chip
  { // WEB DEV: code on the lid, the DevOra site in a browser window with its cat leaning out, and a small shop's site on a phone
    const [c, g] = paper(464, 600); g.fillStyle = '#2a1013'; g.fillRect(0, 0, 464, 600); const ink = ['#f5a02a', '#fff1dc', '#e4573d', '#cfb2fb'];
    [[0, 90, 60], [1, 120, 150], [2, 70, 110, 80], [2, 160, 60], [3, 90, 130], [2, 60, 90], [1, 80], [0, 50], [0, 110, 90], [1, 60, 140, 60], [2, 130, 40], [1, 70], [0, 40]].forEach(([tab, ...w], r) => { let x = 34 + tab * 38; w.forEach((n, k) => { g.fillStyle = ink[(r + k * 2) % 4]; g.beginPath(); g.roundRect(x, 34 + r * 42, n, 18, 9); g.fill(); x += n + 14; }); });
    dress(2, tex(c), '#3a1518', .6);
    const smooth = im => print(im, false), lit = (map, o) => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', emissiveIntensity: .55, color: '#a59c94', roughness: .8, envMapIntensity: .2, ...o });
    const win = new THREE.Group(), w = 1.86, h = 1.24; add(win, thick(rounded(w + .06, h + .06, .06), .06, .012), mat(C.ink, { roughness: .4 }), 0, h / 2 + .06, -.04); add(win, new THREE.PlaneGeometry(w, h), lit(smooth(img.site)), 0, h / 2 + .06, .036, false);
    const cat = new THREE.Group(), cw = 1.04, ch = cw * 613 / 942; win.add(cat); cat.position.set(.42, .5, .16); add(cat, new THREE.PlaneGeometry(cw, ch), lit(smooth(img.cat), { transparent: true, alphaTest: .35 }));
    const eyes = [[35.54, 44.91, 9.69, 28.66, 2.9], [56.59, 46.53, 9.66, 28.66, 2.8]].map(([x, y, a, b, r]) => { const e = add(cat, new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({ color: '#cf9dff' }), ((x + a / 2) / 100 - .5) * cw, (.5 - (y + b / 2) / 100) * ch, .02, false); e.scale.set(a / 100 * cw, b / 100 * ch, 1); e.rotation.z = -rad(r); return { e, x: e.position.x, y: e.position.y, h: e.scale.y }; });
    stand(2, win, .16, -.28); door('devora', 2, 2, [[win, -w / 2, .03, w / 2, h + .09, .036]], win);
    // the phone: the page scrolls by itself, waits, and comes back
    const ph = new THREE.Group(), long = img.barber.height / img.barber.width, page = smooth(img.barber), sw = .56, sh = 1.14, part = sh / sw / long; page.repeat.set(1, part); add(ph, thick(rounded(sw + .07, sh + .1, .09), .06, .012), mat('#171012', { roughness: .3 }), 0, .66, -.04); add(ph, new THREE.PlaneGeometry(sw, sh), lit(page), 0, .66, .036, false);
    const sign = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: .26, emissive: '#7a4200', emissiveIntensity: .7, envMapIntensity: 1.7 }), bar = (x, y, r, n) => { const o = add(sign, thick(rounded(n, .1, .02), .08, .012), gold, x, y, -.04); o.rotation.z = r; }; // the sign </>
    for (const d of [-1, 1]) { bar(d * .3, .4, -d * .62, .32); bar(d * .3, .22, d * .62, .32); } bar(0, .31, 1.25, .58);
    const out = (o, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = Math.PI / 2; p.add(o); tilt.add(p); crowd.push({ p, o: 0, v: 0, wait: crowd.length * .16 }); return p; };
    out(ph, -1.6, -.3, T / 2 + .205); out(sign, -4.5, -1.12, T / 2 + .01);
    chips[2].tick = t => {
      const f = t % 9, go = f < 1.5 ? 0 : f < 4.5 ? ease((f - 1.5) / 3) : f < 6 ? 1 : ease(1 - Math.min(1, (f - 6) / 2)); page.offset.y = (1 - part) * (1 - go * .72);
      cat.position.y = .5 + Math.sin(t * 1.7) * .02; cat.rotation.z = Math.sin(t * 1.1) * .02; const blink = t % 4.1 > 3.95 ? .08 : 1; for (const q of eyes) { q.e.position.x += (q.x + look[0] * .026 - q.e.position.x) * .15; q.e.position.y += (q.y - look[1] * .018 - q.e.position.y) * .15; q.e.scale.y = q.h * blink; }
      ph.rotation.y = -.12 + Math.sin(t * .9) * .1; sign.rotation.y = Math.sin(t * 1.2) * .35;
    };
  }
  { // MUSAKI: a frame from the channel and a play button
    dress(3, print(img.room, false), '#4a1612', .62); const s = new THREE.Shape(); s.moveTo(-.2, -.24).quadraticCurveTo(-.2, -.3, -.14, -.27).lineTo(.25, -.04).quadraticCurveTo(.3, 0, .25, .04).lineTo(-.14, .27).quadraticCurveTo(-.2, .3, -.2, .24).lineTo(-.2, -.24);
    const g = new THREE.Group(), play = add(g, thick(s, .1, .03), mat(C.cream, { emissive: C.cream, emissiveIntensity: .25 }), 0, .42, 0); stand(3, g, .2, -.42); chips[3].tick = t => { play.rotation.y = Math.sin(t * 1.4) * .5; play.position.y = .42 + Math.sin(t * 2) * .04; };
  }
  const screen = (w, h, paint) => { const [c, g] = paper(w, h); paint(g); return tex(c); };
  { // ScreenSolver: a phone that reads a task and explains it
    dress(4, '#f7d9a4', '#8c1f17'); const g = new THREE.Group(); add(g, thick(rounded(.62, 1.16, .09), .05, .012), mat('#1c1517', { roughness: .3 }), 0, .6, -.03);
    const t = screen(280, 540, x => { x.fillStyle = C.cream; x.fillRect(0, 0, 280, 540); x.fillStyle = C.ink; x.font = '700 46px Tektur'; x.fillText('2x + 6 = 14', 24, 92); x.fillStyle = '#e9c9a0'; x.fillRect(24, 124, 232, 4); x.font = '600 34px Geologica'; x.fillStyle = C.ink; x.fillText('2x = 14 − 6', 24, 200); x.fillText('2x = 8', 24, 262); x.fillStyle = C.red; x.beginPath(); x.roundRect(24, 312, 232, 96, 20); x.fill(); x.fillStyle = C.cream; x.font = '700 54px Tektur'; x.fillText('x = 4', 66, 378); x.fillStyle = '#e9c9a0'; for (const [y, w] of [[446, 200], [476, 150]]) x.fillRect(24, y, w, 12); });
    add(g, new THREE.PlaneGeometry(.56, 1.08), new THREE.MeshBasicMaterial({ map: t }), 0, .6, .034, false); const ray = add(g, box(.6, .025, .03), new THREE.MeshBasicMaterial({ color: C.amber }), 0, .6, .04, false); stand(4, g, 0, -.1); chips[4].tick = s => { ray.position.y = .6 + Math.cos(s * 1.7) * .5; g.rotation.y = Math.sin(s * .8) * .16; };
  }
  { // RAM Watch: an eye that follows the pointer, in front of a page where one line has changed
    dress(5, screen(464, 600, x => { x.fillStyle = C.cream; x.fillRect(0, 0, 464, 600); x.fillStyle = C.ink; x.fillRect(40, 44, 250, 34); x.fillStyle = '#dcbd92'; for (let i = 0; i < 9; i++) x.fillRect(40, 118 + i * 50, [384, 340, 372, 300, 384, 250, 360, 384, 210][i], 18); x.fillStyle = C.red; x.fillRect(30, 206, 404, 42); }), '#d8622a', .3);
    const g = new THREE.Group(), eye = new THREE.Group(); g.add(eye); eye.position.y = .5; add(eye, new THREE.SphereGeometry(.4, 40, 28), mat('#fff8ec', { roughness: .22 })); const disc = (r, z, c, o) => add(eye, new THREE.SphereGeometry(r, 28, 18), mat(c, o), 0, 0, z, false); disc(.2, .235, '#b7271d', { roughness: .25 }); disc(.12, .33, '#160a0a', { roughness: .1 }); disc(.035, .435, '#fff', { emissive: '#fff', emissiveIntensity: .8 }).position.set(.05, .06, .425);
    stand(5, g, 0, -.22); chips[5].tick = () => { eye.rotation.y += (look[0] * .7 - eye.rotation.y) * .12; eye.rotation.x += (look[1] * .5 - eye.rotation.x) * .12; };
  }
  { // RAM Voice: a microphone and the sound of a voice
    dress(6, '#5b1420', '#2f0c14'); const g = new THREE.Group(), m = new THREE.Group(); add(m, new THREE.CapsuleGeometry(.17, .2, 8, 24), mat('#efe3d2', { metalness: .35, roughness: .35 }), 0, .82, 0); for (let i = 0; i < 4; i++) add(m, new THREE.TorusGeometry(.172, .012, 8, 28), mat('#a48f7c', { metalness: .5 }), 0, .74 + i * .06, 0, false).rotation.x = Math.PI / 2; add(m, new THREE.CylinderGeometry(.18, .18, .05, 28), mat(C.red), 0, .66, 0); add(m, new THREE.CylinderGeometry(.025, .025, .5, 12), mat('#a48f7c', { metalness: .7, roughness: .3 }), 0, .34, 0); add(m, new THREE.CylinderGeometry(.2, .22, .05, 28), mat('#a48f7c', { metalness: .7, roughness: .3 }), 0, .03, 0);
    g.add(m); const bars = Array.from({ length: 7 }, (_, i) => add(g, new THREE.CapsuleGeometry(.032, .5, 4, 10), mat(C.gold, { emissive: C.amber, emissiveIntensity: .5 }), (i - 3) * .145, .7, -.34, false)); stand(6, g, 0, -.22); chips[6].tick = t => bars.forEach((o, i) => { o.scale.y = .3 + 1.15 * Math.abs(Math.sin(t * 3.1 + i * 1.3) * Math.sin(t * 1.7 + i * .6)); });
  }
  { // Price Bot: a price going down, step by step, and a tag
    dress(7, screen(464, 600, x => { x.fillStyle = '#ffdf9e'; x.fillRect(0, 0, 464, 600); x.fillStyle = C.red; [430, 360, 380, 270, 150].forEach((h, i) => x.fillRect(40 + i * 80, 560 - h, 62, h)); }), '#8c1f17', .3);
    const s = new THREE.Shape(); s.moveTo(-.42, -.22).lineTo(.2, -.22).lineTo(.44, 0).lineTo(.2, .22).lineTo(-.42, .22).lineTo(-.42, -.22); const o = new THREE.Path(); o.absarc(.24, 0, .05, 0, 7); s.holes.push(o);
    const g = new THREE.Group(), tag = new THREE.Group(); g.add(tag); tag.position.y = .5; add(tag, thick(s, .06, .012), mat(C.cream)); const lbl = add(tag, new THREE.PlaneGeometry(.52, .36), mat('#fff', { map: screen(260, 180, x => { x.fillStyle = C.cream; x.fillRect(0, 0, 260, 180); x.fillStyle = C.red; x.font = '800 128px Tektur'; x.textAlign = 'center'; x.fillText('−30%', 130, 136, 244); }), roughness: .9 }), -.12, 0, .075, false); lbl.renderOrder = 1; stand(7, g, 0, -.3); chips[7].tick = t => { tag.rotation.z = .28 + Math.sin(t * 2.2) * .12; tag.rotation.y = Math.sin(t * 1.1) * .25; };
  }

  /* ---------- the socket at the end of the page ---------- */
  const socket = new THREE.Group(), latches = []; scene.add(socket);
  {
    const m = mat('#3a1614', { roughness: .5 }); for (const z of [-1, 1]) add(socket, box(L + .5, .62, .2), m, 0, .31, z * .19); add(socket, box(L + .5, .16, .5), m, 0, .08, 0); for (const s of [-1, 1]) add(socket, box(.5, .74, .58), m, s * (L / 2 + .3), .37, 0);
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * (L / 2 + .36), .3, 0); socket.add(p); add(p, thick(rounded(.26, 1.5, .1), .24, .02), mat(C.cream), 0, .75, -.12); add(p, box(.24, .22, .22), mat(C.cream), -s * .16, 1.42, 0); latches.push([p, s]); }
  }

  /* ---------- little Amin ---------- */
  const amin = relief(img.amin, 12, 1, .055, { emissiveIntensity: .5 }), who = new THREE.Group(); who.add(amin); scene.add(who); let ax = KEYS[0].amin[0], turned = 0;

  /* ---------- moving everything ---------- */
  let W = 1, Hh = 1, s = 0, goal = 0, flipGoal = 0, flip = 0, flipV = 0, yaw = 0, yawV = 0, drag = null, seat = 0, seatV = 0, glow = 0, time = 0, hoverChip = -1, open = null, jolt = 0, lite = null, room = null;
  function resize() { W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight; gl.setPixelRatio(sharp); gl.setSize(W, Hh, false); }
  function shot(s) { // the camera between two sections
    const i = Math.min(KEYS.length - 2, Math.floor(s)), k = clamp(s - i), a = { ...KEYS[i], ...(lite && LITE[i]) }, b = { ...KEYS[i + 1], ...(lite && LITE[i + 1]) }, o = {};
    for (const j of [a, b]) if (room && !lite) { const q = room[j === a ? i : i + 1]; if (q < 0) j.sy += clamp(-q - .5, 0, .17); else if (q) { j.sy = q + (1 - q) * .5; j.h = j.fit / Math.max(.3, .97 - q); if (W < 820) j.sx = .5; } }
    for (const n of ['az', 'el', 'w', 'h', 'sx', 'sy', 'big', 'on']) o[n] = mix(a[n], b[n], k); o.t = a.t.map((v, j) => mix(v, b.t[j], k)); o.amin = a.amin.map((v, j) => mix(v, b.amin[j], k)); return o;
  }
  function step(dt) {
    time += dt; const calmK = calm ? 0 : 1, soft = still || calm ? 1 : 1 - Math.exp(-dt * 5.5); s += (goal - s) * soft; if (Math.abs(goal - s) < .0004) s = goal;
    // turning the card over: it always settles on one of its two sides
    if (!drag) { const to = Math.round(flipGoal); flipV += ((to - flip) * 60 - flipV * 11) * dt; flip += flipV * dt; yawV += (-yaw * 40 - yawV * 9) * dt; yaw += yawV * dt; } if (still) { flip = flipGoal; yaw = 0; }
    const k = shot(s), hero = clamp(1 - s * 1.6), side = Math.abs(flip - 2 * Math.round(flip / 2)), over = ease(clamp(side)) * hero, end = clamp(s - 4), up = ease(clamp((end - .12) / .58));
    // the socket
    const want = end > .93 ? 1 : 0; if (still) seat = open ? open.seat ?? 0 : want; else { seatV += ((want - seat) * 170 - seatV * (want ? 21 : 16)) * dt; const old = seat; seat += seatV * dt; if (old < .97 && seat >= .97 && want) jolt = 1; } jolt *= Math.exp(-dt * 7); glow += ((seat > .9 ? 1 : 0) - glow) * (still ? 1 : 1 - Math.exp(-dt * 3)); if (still) glow = clamp((seat - .8) / .2);
    socket.position.y = -1.9 * (1 - ease(clamp(end * 1.7))); socket.visible = end > .02; latches.forEach(([p, d]) => { p.rotation.z = -d * .42 * (1 - clamp((seat - .55) / .45)); });
    boardMat.emissiveIntensity = glow * (.75 + .25 * Math.sin(time * 2.4) * calmK);
    // the stick: lies on air, then stands up over the socket
    const bob = Math.sin(time * 1.1) * .035 * calmK * (1 - up), lift = Math.sin(clamp(side) * Math.PI) * 1.5;
    stick.position.set(0, mix(FLOAT + bob + lift * hero, H / 2 + .2 + (1 - clamp(seat, 0, 1.03)) * 1.05, up), 0); stick.rotation.set(-Math.PI / 2 * (1 - up) + Math.sin(time * .8) * .012 * calmK * hero, 0, 0); tilt.rotation.set(flip * Math.PI, 0, yaw * hero);
    // chips
    chips.forEach((c, i) => {
      const on = open ? open.lids?.[i] ?? 0 : Math.abs(s - c.section) < .42 && side < .1 ? 1 : 0, knock = s < .3 && side < .1 && !still && !calm && i === [2, 6, 0, 4, 3, 7, 1, 5][Math.floor(time / 1.7) % 8] && time % 1.7 < .22 ? .13 : 0, peek = on ? 0 : i === hoverChip ? .12 : knock, to = Math.max(on, peek); if (still) c.o = to; else { c.wait = on ? Math.min(1, (c.wait || 0) + dt * 3) : 0; const g = on && c.wait < (c.section === 4 ? (i - 4) * .28 : (i % 2) * .3) ? 0 : to; c.v += ((g - c.o) * 85 - c.v * 11.5) * dt; c.o = Math.max(0, c.o + c.v * dt); }
      const o = c.o; c.hinge.rotation.x = -o * 1.78; c.inside.visible = c.ground.visible = o > .015; for (const q of c.stands) { q.p.visible = o > .13; q.p.rotation.x = Math.PI / 2 * clamp(o * 1.05 - .05, 0, 1.12); const z = clamp((o - .12) * 1.6); q.p.scale.setScalar(Math.max(.001, z)); } if (o > .02) c.tick?.(time * (calmK || .0001) + (calm ? 1.2 : 0));
    });
    crowd.forEach(q => { const on = open ? open.lids?.[2] ?? 0 : Math.abs(s - 2) < .36 ? 1 : 0; if (still) q.o = on; else { q.t = on ? (q.t || 0) + dt : 0; q.v += (((on && q.t > q.wait + .25 ? 1 : 0) - q.o) * 120 - q.v * 13) * dt; q.o = Math.max(0, q.o + q.v * dt); } q.p.visible = q.o > .02; q.p.scale.setScalar(Math.max(.001, q.o)); });
    // little Amin walks along the stick after the camera, then jumps down to the table
    const px = ax, sp = 5.6; ax += still ? k.amin[0] - ax : clamp((k.amin[0] - ax) * 4, -sp, sp) * dt; const vel = still ? 0 : (ax - px) / Math.max(dt, .001), moving = Math.abs(vel) > .22, up2 = ease(clamp((k.on - .25) / .5));
    who.position.set(ax, up2 * (FLOAT + bob + T / 2) + Math.sin(clamp((k.on - .1) / .8) * Math.PI) * 1.1 + .004, k.amin[1]); who.scale.setScalar(k.big); who.rotation.x = -Math.max(over * 1.2, rad(Math.max(0, k.el - 21)) * .8);
    const f = lite?.pose ?? (moving ? 6 + Math.floor(time * 11) % 6 : s < .3 ? 4 + (time * 3 % 2 | 0) * (time % 5 < 3.4) : s > 4.7 ? 2 + (time * 4 % 2 | 0) * (time % 4 < 2) : time % 3.4 > 3.25 ? 1 : 0); amin.userData.frame(f);
    turned += ((moving && vel < 0 ? Math.PI : 0) - turned) * (still ? 1 : 1 - Math.exp(-dt * 14)); amin.rotation.y = turned; who.rotation.y = rad(k.az) * .8 * (1 - over);
    // camera
    const z = {}; for (const n of ['az', 'el', 'w', 'h', 'sx', 'sy']) z[n] = mix(k[n], lite && n[0] === 's' ? .5 : FLIP[n], over); const t = k.t.map((v, j) => mix(v, FLIP.t[j], over)), asp = W / Hh;
    const dist = Math.max(z.w / asp, z.h) / (2 * Math.tan(rad(cam.fov / 2))), A = rad(z.az + look[0] * 2.2 * calmK * (1 - over)), E = rad(z.el - look[1] * 1.6 * calmK * (1 - over));
    cam.position.set(t[0] + dist * Math.sin(A) * Math.cos(E), t[1] + dist * Math.sin(E), t[2] + dist * Math.cos(A) * Math.cos(E)); cam.lookAt(t[0], t[1], t[2]); cam.position.y += Math.sin(time * 60) * jolt * .05 * calmK; cam.aspect = asp; cam.setViewOffset(W, Hh, (.5 - z.sx) * W, (.5 - z.sy) * Hh, W, Hh);
    // the shadow map covers only what is in view, so that shadows stay crisp in close-ups
    const r = clamp(z.w * .62, 3.4, 9.6), q = lamp.shadow.camera; aim.position.set(t[0], .5, 0); lamp.position.set(t[0] - 7, 15, 7.5); if (Math.abs(q.right - r) > .02) { q.left = -r; q.right = r; q.top = r; q.bottom = -r; q.updateProjectionMatrix(); }
    gl.render(scene, cam);
    for (const d of doors) {
      const on = !!d.el && Math.abs(s - d.section) < .2 && chips[d.chip].o > .85; if (on) d.el.style.clipPath = `polygon(${shape(d).map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join()})`;
      if (on !== !!d.on) { d.on = on; d.el.style.display = on ? 'block' : 'none'; } if (d.swell) d.swell.scale.setScalar(mix(d.swell.scale.x, on && d.el.matches(':hover') ? 1.06 : 1, .18));
    }
  }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), box2 = document.documentElement, off = new AbortController(), on = (el, ev, fn, o = {}) => el.addEventListener(ev, fn, { signal: off.signal, ...o });
  const chipAt = e => { if (e.target.closest?.('a,button')) return -1; pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / Hh * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(hit, false)[0]; return h && Math.abs(flip - 2 * Math.round(flip / 2)) < .3 && s < 4.4 ? h.object.userData.chip : -1; };
  if (!still) {
    on(window, 'pointermove', e => {
      look = [clamp(e.clientX / W * 2 - 1, -1, 1), clamp(e.clientY / Hh * 2 - 1, -1, 1)];
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); yaw = drag.yaw - dx / W * .9; flip = drag.flip - dy / Hh * 1.6; return; }
      hoverChip = chipAt(e); box2.style.cursor = hoverChip >= 0 ? 'pointer' : s < .4 && e.clientY > Hh * .42 && !e.target.closest?.('a,button') ? 'grab' : '';
    });
    on(window, 'pointerdown', e => { if (e.button || e.target.closest?.('a,button')) return; const c = chipAt(e); if (s < .4 && (c >= 0 || e.clientY > Hh * .42)) { drag = { x: e.clientX, y: e.clientY, yaw, flip, far: 0, c }; e.preventDefault(); box2.style.cursor = 'grabbing'; } else if (c >= 0) onPick(chips[c].section); });
    for (const ev of ['pointerup', 'pointercancel', 'blur']) on(window, ev, () => { if (!drag) return; const d = drag; drag = null; box2.style.cursor = ''; if (d.far < 6) { if (d.c >= 0) onPick(chips[d.c].section); return; } const turn = flip - d.flip; flipGoal = Math.round(d.flip) + (Math.abs(turn) > .22 ? Math.sign(turn) : 0); tell(); });
  }
  let tell = () => {};
  on(window, 'resize', resize); resize();

  /* ---------- the loop, and stepping down on slow computers ---------- */
  let raf = 0, last = 0, slow = 0, seen = 0, level = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop); const ms = now - last; last = now; if (ms > 400) return; step(Math.min(.04, ms / 1000)); seen++;
    if (seen > 40) { slow = mix(slow, ms > 34 ? 1 : 0, .03); if (slow > .62) { slow = 0; seen = 0; level++; if (level === 1) { sharp = Math.min(sharp, 1); resize(); } else if (level === 2) { gl.shadowMap.enabled = false; floor.visible = false; scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); } else if (level === 3) onSlow(); } }
  }
  if (!still) { step(.016); raf = requestAnimationFrame(t => { last = t; loop(t); }); }
  return {
    go(v) { goal = v; if (v > .5 && Math.round(flipGoal) % 2) { flipGoal = Math.round(flipGoal) + 1; tell(); } },
    doors(map) { for (const d of doors) d.el = map[d.name]; }, shapes: () => Object.fromEntries(doors.map(d => [d.name, shape(d)])), room(v) { room = v; }, jump(v) { goal = s = v; ax = shot(v).amin[0]; }, turn() { flipGoal = Math.round(flipGoal) + 1; tell(); return Math.round(flipGoal) % 2 !== 0; }, onTurn(fn) { tell = () => fn(Math.abs(Math.round(flipGoal) % 2) === 1); },
    // for making the pictures of the light version
    frame(v, o = {}) { goal = s = v; open = o.open || null; flipGoal = flip = o.flip || 0; lite = o.lite || null; time = o.time ?? 1.2; resize(); step(1e-6); return canvas; }, steps(n, dt = .016) { for (let i = 0; i < n; i++) step(dt); },
    stop() { for (const d of doors) if (d.el) d.el.style.display = 'none'; cancelAnimationFrame(raf); off.abort(); box2.style.cursor = ''; gl.dispose(); }
  };
}
