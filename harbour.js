import * as C from './clock.js';
import * as T from './town.js';

const canvas = document.querySelector('canvas'), g = canvas.getContext('2d');
const scene = document.querySelector('.scene'), now = document.querySelector('#now'), caption = document.querySelector('#caption');
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Add ?at=2026-12-25T04:00 to the address to visit at another time.
const asked = new Date(new URLSearchParams(location.search).get('at') ?? NaN);
const shift = isNaN(asked) ? 0 : asked - Date.now();
const today = () => new Date(Date.now() + shift);

const rgb = Object.create(null);
const parse = c => Array.isArray(c) ? c : rgb[c] ??= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = parse(a); b = parse(b); return a.map((v, i) => v + (b[i] - v) * t); };
const css = c => { c = parse(c); return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; };
const luma = c => { c = parse(c); return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; };

// hour, top of sky, bottom of sky, sea
const SKY = [
  [0, '#171b42', '#30356e', '#1a2350'], [4.8, '#1d2150', '#46417c', '#1f2958'],
  [6.3, '#59609c', '#f2a993', '#5a6a97'], [8, '#93c2d6', '#ece7cf', '#4c93a1'],
  [13, '#82bed6', '#d9ece2', '#3d8a9c'], [16.8, '#8fb6cf', '#f3dba5', '#478799'],
  [18.4, '#66589a', '#f3946f', '#5c5889'], [19.6, '#282860', '#70508c', '#272e62'],
  [21, '#171b42', '#30356e', '#1a2350'], [24, '#171b42', '#30356e', '#1a2350'],
];
function palette(h, sky) {
  const i = SKY.findIndex(k => k[0] > h), a = SKY[i - 1], b = SKY[i], t = (h - a[0]) / (b[0] - a[0]);
  const night = 1 - Math.min(C.along(h, 5, 7.2), 1 - C.along(h, 17.6, 19.8));
  const dull = { rain: 0.45, fog: 0.55, cloud: 0.15, clear: 0 }[sky], grey = mix('#b9c4c6', '#2c3158', night);
  const [top, low, sea] = [1, 2, 3].map(n => mix(mix(a[n], b[n], t), grey, n === 3 ? dull / 2 : dull));
  return { top, low, sea, night };
}

let cw, ch, cols, ox, chars, inks, fills;
function resize() {
  // Whole device pixels, or seams show between the cells.
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ch = Math.round(Math.max(12, innerHeight * 0.74 / T.ROWS) * dpr) / dpr; cw = Math.round(ch * 0.55 * dpr) / dpr;
  cols = Math.max(T.COLS, Math.ceil(scene.clientWidth / cw)); ox = cols - T.COLS;
  canvas.width = cols * cw * dpr; canvas.height = T.ROWS * ch * dpr;
  canvas.style.width = cols * cw + 'px'; canvas.style.height = T.ROWS * ch + 'px';
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.font = `500 ${ch * 0.86}px "DM Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
}

function put(x, y, c, ink, fill) {
  x = Math.round(x) + ox; y = Math.round(y);
  if (x < 0 || x >= cols || y < 0 || y >= T.ROWS) return;
  const i = y * cols + x;
  if (c) { chars[i] = c; inks[i] = ink; }
  if (fill) fills[i] = fill;
}
const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(' };
const mirror = art => art.map(r => [...r].reverse().map(c => FLIP[c] ?? c).join(''));
function sprite(art, x, y, thing, p, lit) {
  const shade = c => mix(c, mix(c, '#3a4386', 0.72), p.night);
  art.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === ' ') return;
    const glow = lit && (c === '#' || c === 'O' || c === 'o');
    const ink = mix(thing.inks?.[c] ?? thing.ink, '#aab2e6', p.night * 0.6);
    put(x + i, y + j, c === '`' ? ' ' : c, glow ? '#fff3c4' : ink, glow ? '#eeb04c' : shade(thing.fills?.[c] ?? thing.fill));
  }));
}

let hits = [];
function draw(ms) {
  const d = today(), h = C.hourOf(d), sky = C.weather(d), p = palette(h, sky), tide = C.tide(d);
  const s = still.matches ? 0 : ms / 1000;
  chars = new Array(cols * T.ROWS).fill(' '); inks = new Array(cols * T.ROWS); fills = new Array(cols * T.ROWS);
  hits = [];
  const water = T.WATER - tide.level * 1.5, line = Math.round(water);
  const skyAt = y => mix(p.top, p.low, Math.min(1, y / 28) ** 1.3);
  const pale = p.night > 0.5 ? '#c9cdf0' : '#ffffff';

  // Sky
  if (sky !== 'fog') for (let n = 0; n < cols * 0.9; n++) {
    const on = p.night - 0.35 - C.random(n + 900) * 0.4;
    if (on > 0 && sky !== 'rain') put(C.random(n) * cols - ox, C.random(n + 300) * 23, C.random(n + 600) > 0.85 ? '+' : '.', mix(skyAt(8), '#fff6dc', Math.min(1, on * 2) * (0.6 + 0.3 * Math.sin(s * 0.7 + n))));
  }
  const disc = (at, r, paint) => {
    const cx = -ox * 0.6 + 4 + at * (T.COLS + ox * 0.6 - 14), cy = 26 - Math.sin(at * Math.PI) * 21;
    for (let y = -r; y <= r; y++) for (let x = -5; x <= 5; x++) if ((x / 1.85) ** 2 + y * y <= r * r + 2.3) paint(Math.round(cx) + x, Math.round(cy) + y, x / 4.6);
  };
  const sun = (h - 6) / 12.6;
  if (sun > 0 && sun < 1 && sky !== 'rain' && sky !== 'fog') disc(sun, 2, (x, y) => put(x, y, 'o', '#fff4c9', mix('#ffdc84', p.low, 0.15)));
  const phase = C.moonPhase(d), moon = (((h - 6 - phase * 24) % 24 + 24) % 24) / 12;
  if (moon < 1 && p.night > 0.2 && sky !== 'rain') disc(moon, 2, (x, y, u) => {
    const edge = Math.cos(phase * 2 * Math.PI), lit = phase < 0.5 ? u > edge : u < -edge;
    if (lit) put(x, y, C.random(Math.round(u * 9) * 7 + 5) > 0.7 ? 'o' : ' ', '#cfc7b4', mix('#f6eed6', skyAt(y), 0.12));
  });
  const cover = { clear: 0.93, cloud: 0.6, rain: 0.3, fog: 0.5 }[sky];
  for (let y = 3; y < 15; y++) for (let x = -ox; x < T.COLS; x++) {
    const u = x + s * 0.12 + d.getDate() * 40;
    const v = (Math.sin(u * 0.06 + y * 0.35) + Math.sin(u * 0.023 - y * 0.6 + 2) + Math.sin(u * 0.11 + y * 0.9)) / 3;
    if (v > cover - 0.25) put(x, y, v > cover - 0.1 ? '%' : ':', mix(skyAt(y), pale, p.night > 0.5 ? 0.18 : 0.62), mix(skyAt(y), pale, p.night > 0.5 ? 0.05 : 0.3));
  }

  // Sea. At slack water the surface goes flat and stays there.
  const speed = tide.slack ? 0 : tide.flow * 1.6;
  for (let y = line; y < T.ROWS; y++) for (let x = -ox; x < T.COLS; x++) {
    const depth = (y - line) / (T.ROWS - line), base = mix(p.sea, '#10262f', depth ** 1.2);
    const v = tide.slack ? (y === line ? 1 : C.random(y * 999 + x) > 0.97 ? 0.8 : 0) : Math.sin(x * 0.33 - s * speed + y * 1.9) * Math.sin(x * 0.071 + y * 0.8 + s * 0.23);
    put(x, y, v > 0.72 ? '~' : v > 0.4 ? '-' : ' ', mix(base, pale, y === line ? 0.6 : 0.34 * (1 - depth)), base);
  }

  // In most hours one stranger passes behind the town, taking a quarter of an hour over it.
  const hr = Math.floor(d / C.HOUR), min = (d / 60e3) % 60, start = 5 + C.random(hr) * 38;
  if (C.random(hr + 7) > 0.3 && min > start && min < start + 15) {
    const west = C.random(hr + 3) > 0.5, a = (min - start) / 15, from = -ox - 23, x = from + (west ? 1 - a : a) * (82 - from);
    sprite(west ? T.traderArt : mirror(T.traderArt), x, line - 4, { ink: '#4a4658', fill: '#a9657a' }, p, p.night > 0.4);
  }

  // Land
  const dim = c => mix(c, mix(c, '#2d3674', 0.75), p.night);
  for (let x = T.JETTY.to - 2; x < T.COLS; x++) {
    const top = T.hillTop(x);
    for (let y = top; y < T.ROWS; y++) {
      const r = C.random(x * 57 + y * 131), wall = y >= T.QUAY, wet = y >= line;
      let c = wall ? (y === T.QUAY ? '=' : (x + (y % 2) * 3) % 6 === 0 ? '|' : '_') : y === top ? '"' : r > 0.86 ? ',' : r > 0.8 ? "'" : ' ';
      let fill = wall ? dim(y === T.QUAY ? '#c9b48f' : y > 28 ? '#7f8d72' : '#a4967e') : dim(mix('#8fb27a', '#5f8f6d', (y - top) / 12));
      if (wet) fill = mix(fill, mix(p.sea, '#10262f', 0.5), 0.78);
      put(x, y, c, mix(fill, wall ? '#3c3a45' : '#2f5a45', wet ? 0.15 : 0.45), fill);
    }
  }
  for (let x = 13; x < 41; x++) for (let y = T.rockTop(x); y < T.ROWS; y++) {
    const wet = y >= line, fill = wet ? mix(dim('#6b6a78'), mix(p.sea, '#10262f', 0.5), 0.75) : dim(y > 28 ? '#66705f' : '#8a8590');
    put(x, y, C.random(x * 31 + y * 17) > 0.7 ? '^' : C.random(x + y * 77) > 0.7 ? '.' : ' ', mix(fill, '#2f2d3d', wet ? 0.2 : 0.5), fill);
  }
  for (let x = T.JETTY.from; x < T.JETTY.to; x++) {
    put(x, T.QUAY, '=', dim('#6b4a35'), dim('#b98d62'));
    if (x % 6 === 1) for (let y = T.QUAY + 1; y < T.ROWS - 2; y++) put(x, y, '|', y < line ? dim('#6b4a35') : mix(dim('#6b4a35'), mix(p.sea, '#10262f', 0.4), 0.7));
  }

  // Buildings
  for (const t of T.things) {
    sprite(t.art, t.x, t.y, t, p, t.lit?.(h));
    hits.push({ x: t.x, y: t.y, w: t.art[0].length, h: t.art.length, name: t.name, note: t.note });
  }
  if (C.ovenLit(h)) for (let n = 0; n < 9; n++) {
    const a = (n + s * 0.5 % 1);
    put(98 + Math.sin(a * 0.9 + s * 0.2) * a * 0.35 + a * 0.5, 18 - a, a < 3 ? 'o' : a < 6 ? '°' : '.', mix(pale, skyAt(18 - a), a / 11));
  }

  // Whoever is about
  const k = C.baker(h);
  if (k !== null) {
    const x = Math.round(97 + (T.JETTY.from + 2 - 97) * k);
    put(x, 25, 'o', mix('#7a4630', '#ffd9a8', p.night)); put(x, 26, 'A', mix('#fffdf4', '#dfe2ff', p.night));
    hits.push({ x: x - 1, y: 24, w: 3, h: 3, name: 'The baker', note: T.bakerNote });
  }
  // The cat is black, so after dark he is mostly eyes.
  const where = C.cat(h, sky), her = Math.round(97 + (T.JETTY.from + 2 - 97) * (k ?? 0));
  const spot = T.catSpots[where] ?? { x: where === 'following' ? her + 3 : her - 5, y: T.QUAY - 1, west: where === 'following' };
  const eyes = p.night > 0.5 && s % 7 > 0.3;
  [...(spot.asleep ? 'mm~' : spot.west ? '^m~' : '~m^')].forEach((c, i) => {
    const head = c === '^';
    put(spot.x + i, spot.y, head && eyes ? ':' : c, head && eyes ? '#ffd866' : p.night > 0.5 && where !== 'window' ? '#0b0e2a' : '#221d2b');
  });
  hits.push({ x: spot.x - 1, y: spot.y - 1, w: 5, h: 3, name: 'The cat', note: T.catNote });

  if (p.night < 0.6 && sky !== 'rain') for (let n = 0; n < 4; n++) {
    const a = s * (0.10 + n * 0.017) + n * 2;
    put(50 + n * 9 + Math.sin(a) * 22, 15 + n + Math.cos(a * 1.7) * 3, Math.sin(s * 3 + n * 2) > 0 ? 'v' : '-', mix(skyAt(15), '#33384f', 0.75));
  }

  // The All the Screens
  const bob = tide.slack ? 0 : Math.round(Math.sin(s * 0.8) * 0.5);
  const b = C.boat(h);
  if (b.away < 1) {
    const x = 43 - b.away * (62 + ox), y = line - 4 + bob;
    sprite(b.state === 'returning' ? mirror(T.boatArt) : T.boatArt, x, y, { ink: '#3f3b52', fill: '#f4ecd8', fills: { _: '#dd7a4e' } }, p, p.night > 0.4);
    hits.push({ x, y, w: 16, h: 5, name: 'The boat', note: T.boatNote });
  }

  if (sky === 'rain') for (let n = 0; n < cols; n++) {
    const y = (C.random(n) * line + s * 14) % line;
    put(C.random(n + 50) * cols - ox - y * 0.2, y, '/', mix(skyAt(y), pale, 0.4));
  }

  paint(p, skyAt, h, s, sky);
  const text = C.sentence(d);
  if (now.textContent !== text) now.textContent = text;
  const root = document.documentElement.style, ink = luma(p.top) > 0.47 ? '#0d1530' : '#fffaf0';
  root.setProperty('--sky', css(p.top)); root.setProperty('--ink', ink);
}

function paint(p, skyAt, h, s, sky) {
  for (let y = 0; y < T.ROWS; y++) {
    g.fillStyle = css(skyAt(y)); g.fillRect(0, y * ch, cols * cw, ch);
    for (let x = 0; x < cols; x++) { const f = fills[y * cols + x]; if (f) { g.fillStyle = css(f); g.fillRect(x * cw, y * ch, cw, ch); } }
  }
  for (let i = 0; i < chars.length; i++) if (chars[i] !== ' ') {
    g.fillStyle = css(inks[i]); g.fillText(chars[i], (i % cols + 0.5) * cw, ((i / cols | 0) + 0.55) * ch);
  }
  // The light: a turning beam seen from the side, so it swings out, shortens, and flashes past you.
  if (!T.things[0].lit(h)) return;
  const turn = Math.cos(s * 0.55), lx = (26.5 + ox) * cw, ly = 14.5 * ch, reach = turn * cw * (sky === 'fog' ? 45 : 105);
  const beam = g.createLinearGradient(lx, 0, lx + reach, 0);
  beam.addColorStop(0, `rgba(255,232,160,${0.5 * p.night})`); beam.addColorStop(1, 'rgba(255,232,160,0)');
  g.fillStyle = beam; g.beginPath(); g.moveTo(lx, ly - ch * 0.3); g.lineTo(lx + reach, ly - ch * 3.4); g.lineTo(lx + reach, ly + ch * 3.4); g.lineTo(lx, ly + ch * 0.3); g.fill();
  const r = ch * (2.2 + 3 * (1 - Math.abs(turn)) ** 3), halo = g.createRadialGradient(lx, ly, 0, lx, ly, r);
  halo.addColorStop(0, `rgba(255,240,190,${0.85 * p.night})`); halo.addColorStop(1, 'rgba(255,232,160,0)');
  g.fillStyle = halo; g.fillRect(lx - r, ly - r, r * 2, r * 2);
}

canvas.addEventListener('click', e => {
  const x = e.offsetX / cw - ox, y = e.offsetY / ch;
  const hit = hits.findLast(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);
  caption.textContent = hit ? hit.note : 'Just weather there, for now.';
});

let last = -1e9;
function tick(ms) {
  if (ms - last > (still.matches ? 20000 : 90)) { last = ms; draw(ms); }
  requestAnimationFrame(tick);
}
await document.fonts.load('500 16px "DM Mono"').catch(() => {});
resize();
scene.scrollLeft = (ox + 82) * cw - scene.clientWidth / 2;
addEventListener('resize', () => { resize(); last = -1e9; });
requestAnimationFrame(tick);
