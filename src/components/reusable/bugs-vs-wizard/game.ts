// The rules, the drawing and the controls of BugsVsWizard. Its words are in the markup (BugsVsWizard.astro), so they
// get translated; this file only picks which ones show. It is loaded when the game first comes on screen.
import { BI, BUG, INK, LOOP, RAIL, RAIL_LOOP, TAU, el, lights, pa, server, star, type Kind, type Rail } from './sprites.ts';

type Mode = 'title' | 'play' | 'won' | 'lost';
type Point = [number, number];
interface Bug { k: Kind; l: number; d: number; hp: number; max: number; t: number; flash: number; see: number; bite: number; nib: number; eta: number; v: number; to?: number; doom?: number; dead?: boolean }
interface Placed { k: Rail; l: number; d: number; hp: number; cd: number; born: number; fired: number; jolt: number }
/** A turret's shot runs along its lane; a spell flies from the staff to a bug, or to a spot. */
interface Dart { lane: number; d: number; end?: boolean }
interface Spell { from: Point; to: Point; bug?: Bug; t: number; len: number; bow: number; end?: boolean }
interface Effect { k: 'ring' | 'wave' | 'stamp'; l: number; d: number; r: number; t: number; life: number }
interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; z: number; c: string }
interface State {
  wave: number; queue: Kind[]; size: number; next: number; meets: Kind[]; meet: number; rest: number; lastLane: number;
  bugs: Bug[]; darts: Dart[]; spells: Spell[]; rails: Map<number, Placed>; servers: number[]; hit: number[];
  tokens: number; pips: number; kills: number; first: boolean; sel: Rail | null;
  cooldown: number; cast: number; shake: number; think: number; fx: Effect[]; bits: Bit[]; orbs: { x: number; y: number; t: number }[];
}

const LANES = 5, N = 7;                          // five servers, seven tiles a lane
const PIPS = [5, 6, 8, 10, 10];                  // how many bugs earn a guardrail, wave by wave
/** v: tiles a second. r: size. */
const KIND: Record<Kind, { hp: number; v: number; r: number; fly?: boolean }> = {
  typo: { hp: 2, v: 0.42, r: 0.4 },
  null: { hp: 1, v: 0.8, r: 0.4, fly: true },
  leak: { hp: 4, v: 0.27, r: 0.42 },
  ghost: { hp: 3, v: 0.4, r: 0.44 },
  merge: { hp: 4, v: 0.36, r: 0.44 },
  half: { hp: 1, v: 0.55, r: 0.36 },
  boss: { hp: 120, v: 0.17, r: 1.25 },
};
/** In the order they are unlocked, one a wave. */
const RAILS: Rail[] = ['wall', 'test', 'rule', 'trace', 'sign'];
const RAIL_HP: Record<Rail, number> = { wall: 10, test: 4, rule: 5, trace: 4, sign: 1 };
/** meet: the bugs introduced first. gap: seconds between bugs. The boss joins the last wave by itself. */
const WAVES: { meet: Kind[]; gap: number; mix: Partial<Record<Kind, number>> }[] = [
  { meet: ['typo'], gap: 1.5, mix: { typo: 14 } },
  { meet: ['null'], gap: 0.98, mix: { typo: 15, null: 10 } },
  { meet: ['leak'], gap: 0.8, mix: { typo: 15, null: 9, leak: 9 } },
  { meet: ['ghost', 'merge'], gap: 0.66, mix: { typo: 13, null: 9, leak: 5, ghost: 10, merge: 8 } },
  { meet: ['boss'], gap: 0.66, mix: { typo: 15, null: 11, leak: 6, ghost: 8, merge: 8 } },
];
const LAST = WAVES.length - 1;
/** On a very big window the picture is drawn a little coarser, so that a graphics chip without much power keeps up. */
const MAX_PIXELS = 5e6;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = Math.random, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const key = (l: number, d: number) => l * 10 + d;
function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j]!, list[i]!]; }
  return list;
}
const fresh = (): State => ({
  wave: 0, queue: [], size: 1, next: 2, meets: [], meet: 0, rest: 0, lastLane: -1,
  bugs: [], darts: [], spells: [], rails: new Map(), servers: Array<number>(LANES).fill(2), hit: Array<number>(LANES).fill(0),
  tokens: 0, pips: 0, kills: 0, first: true, sel: null, cooldown: 0, cast: 9, shake: 0, think: 0, fx: [], bits: [], orbs: [],
});

/** Starts the game in one .bvw element. The return value is for trying things out from a test; the page doesn't use it. */
export function mount(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const stage = $('.bvw__stage'), cv = $<HTMLCanvasElement>('.bvw__cv'), g = cv.getContext('2d')!, bg = $<HTMLCanvasElement>('.bvw__bg');
  const say = $('.bvw__say'), meetBox = $('.bvw__meet'), tray = $('.bvw__rails'), meter = $('.bvw__meter'), pauseBtn = $<HTMLButtonElement>('.bvw__pause'), soundBtn = $('.bvw__sound');
  const cards = $$<HTMLButtonElement>('.bvw__rail'), pips = $$('.bvw__pips i'), waves = $('.bvw__waves'), screens = $$('.bvw__screen');
  const word = (k: string) => $(`[data-w="${k}"]`).textContent!.trim();
  const railSay = (k: Rail) => $(`[data-rail-say="${k}"]`).textContent!.trim();
  const num = (k: string, v: number) => $$(`[data-n="${k}"]`).forEach((e) => { e.textContent = String(v); });

  let S = fresh(), mode: Mode = 'title', paused = false, seen = true, clock = 0, settle = 0;
  const unlocked = () => (mode === 'title' ? 0 : S.wave + 1);

  // ---------- where things are. A lane runs from its server (0) to the port the bugs come out of (N). ----------
  let W = 1, H = 1, dpr = 1, tall = false, cw = 1, ch = 1, u = 1, A = Math.PI, aim = 0;
  let B = { x: 0, y: 0, w: 1, h: 1 }, C = B;
  const at = (l: number, d: number): Point => (tall ? [B.x + (l + 0.5) * cw, B.y + B.h - (d + 1.15) * ch] : [B.x + (d + 1.15) * cw, B.y + (l + 0.5) * ch]);
  const un = (x: number, y: number): Point => (tall ? [(x - B.x) / cw - 0.5, (B.y + B.h - y) / ch - 1.15] : [(y - B.y) / ch - 0.5, (x - B.x) / cw - 1.15]);
  const tileAt = (x: number, y: number): Point | null => { const [l, d] = un(x, y), L = Math.round(l), D = Math.floor(d); return L >= 0 && L < LANES && D >= 0 && D < N ? [L, D] : null; };
  const box = (e: Element) => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  function layout(): void {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (W * H)));
    cv.width = W * dpr; cv.height = H * dpr;
    tall = W / H <= 0.9; // the same shape as the @container rule in BugsVsWizard.astro: change both
    B = box($('.bvw__board')); C = box($('.bvw__cat'));
    const len = N + 1.6;
    if (tall) { cw = B.w / LANES; ch = B.h / len; } else { cw = B.w / len; ch = B.h / LANES; }
    u = Math.min(cw, ch) * 0.5; A = tall ? Math.PI / 2 : Math.PI; aim = tall ? 0 : 1.15;
    poses.clear(); meterAt = null;
    root.style.setProperty('--_cat', `${Math.round(catBox().h)}px`);
    paintBoard();
    cards.forEach((b) => icon(b.querySelector('canvas')!, b.dataset.k as Rail));
    draw();
  }

  const cat = new Image();
  cat.onload = () => { layout(); };
  cat.src = root.dataset.cat ?? '';
  function catBox() {
    const r = cat.naturalWidth / cat.naturalHeight || 0.85, h = tall ? C.h * 1.3 : Math.min(C.h * 0.86, (C.w * 1.02) / r), w = h * r;
    return { w, h, x: tall ? C.x + 8 : C.x + (C.w - w) / 2 - 4, y: C.y + C.h - h + (tall ? 6 : 4) };
  }
  /** The tip of the staff. The cat is mirrored on wide screens, so it points at the lanes. */
  const staff = (): Point => { const b = catBox(); return [b.x + b.w * (tall ? 0.076 : 0.924), b.y + b.h * 0.51]; };

  /** The motherboard never moves, so it has a canvas of its own under the game's and is painted once per size. */
  function paintBoard(): void {
    bg.width = cv.width; bg.height = cv.height;
    const c = bg.getContext('2d')!;
    c.scale(dpr, dpr);
    const m = 6, x0 = B.x - m, y0 = B.y - m + 3, w0 = B.w + m * 2, h0 = B.h + m * 2 - 6;
    c.fillStyle = '#00030f88'; c.beginPath(); c.roundRect(x0 + 4, y0 + 9, w0, h0, 20); c.fill();
    c.beginPath(); c.roundRect(x0, y0, w0, h0, 20); c.fillStyle = '#0a2a63'; c.fill();
    c.lineWidth = 3; c.strokeStyle = '#2f7fbd'; c.stroke();
    c.save(); c.clip();
    for (let l = 0; l < LANES; l++) for (let d = 0; d < N; d++) {
      const p = at(l, d + 0.5), x = p[0] - cw / 2, y = p[1] - ch / 2;
      c.fillStyle = (l + d) % 2 ? '#123f86' : '#0f3675'; c.fillRect(x - 0.5, y - 0.5, cw + 1, ch + 1);
      c.fillStyle = '#ffffff0d'; c.fillRect(x, y, cw, 3);
      c.fillStyle = '#0000001f'; c.fillRect(x, y + ch - 4, cw, 4);
    }
    for (let l = 0; l < LANES; l++) {
      for (const s of [-0.3, 0.3]) { // copper traces carry each lane into its server
        c.beginPath(); c.moveTo(...at(l + s, -0.35)); c.lineTo(...at(l + s, N));
        c.globalAlpha = 0.55; c.lineWidth = Math.max(2, u * 0.07); c.strokeStyle = '#2f86b8'; c.stroke();
        for (let d = 0; d < N; d++) if ((d + l) % 3 === 0) { el(c, ...at(l + s, d + 0.5), u * 0.09); c.fillStyle = '#0a2a63'; c.fill(); c.lineWidth = u * 0.06; c.strokeStyle = '#5fc4e6'; c.stroke(); }
        c.globalAlpha = 1;
      }
      c.save(); // the port the bugs come out of
      c.translate(...at(l, N + 0.2));
      if (tall) c.rotate(-Math.PI / 2);
      const w = (tall ? ch : cw) * 0.42, h = (tall ? cw : ch) * 0.4, f = c.createLinearGradient(-w * 0.4, 0, w, 0);
      c.beginPath(); c.roundRect(-w * 0.7, -h, w * 2.2, h * 2, 8); c.fillStyle = '#8a9bb8'; c.fill(); c.lineWidth = 3; c.strokeStyle = BI; c.stroke();
      f.addColorStop(0, '#ff3b4e'); f.addColorStop(0.6, '#5c0a1c'); f.addColorStop(1, '#1d0610');
      c.beginPath(); c.roundRect(-w * 0.45, -h * 0.74, w * 2, h * 1.48, 6); c.fillStyle = f; c.fill(); c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#ffd27a';
      for (let i = 0; i < 5; i++) c.fillRect(-w * 0.42, -h * 0.55 + i * h * 0.24, w * 0.3, h * 0.09);
      c.restore();
    }
    c.restore();
  }

  // ---------- sound: a few short tones, made on the spot. Only after a press, and the choice is kept. ----------
  let audio: AudioContext | null = null, loud = true;
  const store = root.dataset.store;
  function saved(): Record<string, unknown> {
    try { return store ? (JSON.parse(localStorage.getItem(store) || '{}') as Record<string, unknown>) : {}; } catch { return {}; }
  }
  loud = saved().gameSound !== 'off';
  const showSound = () => soundBtn.setAttribute('aria-pressed', String(loud));
  function wakeSound(): void {
    if (!loud) return;
    try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound here: the game plays on in silence */ }
  }
  function beep(from: number, to: number, len = 0.1, type: OscillatorType = 'square', vol = 0.035, wait = 0): void {
    if (!loud || mode === 'title' || !audio) return;
    const t = audio.currentTime + wait, o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  const tune = (notes: number[], len = 0.12) => notes.forEach((f, i) => beep(f, f, len * 1.7, 'triangle', 0.05, i * len));

  // ---------- what the cat says ----------
  let sayFor = 0;
  function talk(text: string, secs: number): void {
    sayFor = secs;
    if (say.textContent === text) return;
    say.textContent = text; say.hidden = !text;
    if (text && !calm.matches) say.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 300);
  }

  // ---------- waves ----------
  /** The state a wave starts with, for "Restore the backup". */
  let keep: { wave: number; rails: Placed[]; tokens: number; pips: number; kills: number; first: boolean } | null = null;
  function startWave(i: number): void {
    const w = WAVES[i]!, queue: Kind[] = [];
    for (const [k, n] of Object.entries(w.mix)) for (let j = 0; j < n; j++) queue.push(k as Kind);
    shuffle(queue);
    for (const k of [...w.meet].reverse()) { const j = queue.indexOf(k); if (j > -1) { queue.splice(j, 1); queue.unshift(k); } }
    if (i === LAST) queue.splice(5, 0, 'boss');
    if (i) S.tokens++;
    Object.assign(S, { wave: i, queue, size: queue.length, next: w.meet.length * 2.5 + 0.4, rest: 0, meets: [...w.meet], meet: 0, darts: [], spells: [] });
    meetBox.hidden = true;
    keep = { wave: i, rails: [...S.rails.values()].map((r) => ({ ...r })), tokens: S.tokens, pips: S.pips, kills: S.kills, first: S.first };
    if (i) { talk(word('new').replace('{name}', cards[i]!.querySelector('span')!.textContent!.trim()), 5); tune([392, 523, 659]); } else talk(word('tap'), 5);
    hud();
  }
  function retry(): void {
    if (!keep) return;
    const k = keep;
    S = Object.assign(fresh(), { rails: new Map(k.rails.map((r) => [key(r.l, r.d), { ...r }])), tokens: k.tokens - (k.wave ? 1 : 0), pips: k.pips, kills: k.kills, first: k.first });
    startWave(k.wave);
    S.tokens++; // a little help for the second try
    talk(word('retry'), 3);
    hud();
  }
  /** A new bug's picture, name and trick, for two and a half seconds. */
  function introduce(): void {
    const k = S.meets.shift();
    meetBox.hidden = true;
    if (!k) return;
    S.meet = 2.5;
    const text = $(`[data-bug="${k}"]`), pic = meetBox.querySelector('canvas')!, c = pic.getContext('2d')!, z = k === 'boss' ? 88 : k === 'merge' || k === 'ghost' ? 66 : 76;
    meetBox.querySelector('b')!.textContent = text.querySelector('b')!.textContent;
    meetBox.querySelector('span')!.textContent = text.querySelector('span')!.textContent;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 260, 220); c.translate(130, 116); c.scale(z, z);
    BUG[k](c, 0.35, A);
    meetBox.hidden = false;
  }

  // ---------- rules ----------
  function spawn(k: Kind, l?: number, d = N + 0.1, v = 0): Bug {
    if (l === undefined) { do l = k === 'boss' ? 2 : Math.floor(rnd() * LANES); while (k !== 'boss' && l === S.lastLane); S.lastLane = l; }
    const b: Bug = { k, l, d, hp: KIND[k].hp, max: KIND[k].hp, t: rnd() * 9, flash: 0, see: 1, bite: 0, nib: 0, eta: 3, v };
    S.bugs.push(b);
    return b;
  }
  const covers = (b: Bug, l: number) => Math.abs(l - b.l) < (b.k === 'boss' ? 1.5 : 0.5);
  const lit = (b: Bug) => { for (const r of S.rails.values()) if (r.k === 'trace' && Math.abs(r.l - b.l) <= 1) return true; return false; };
  function burst(x: number, y: number, n: number, k: Kind | 'bolt'): void {
    const colors = k === 'bolt' ? ['#c8f7ff', '#35d3ea', '#fff'] : ['#ff3b3f', '#bd1530', '#ffb0a4', '#5a0a18'];
    for (let i = 0; i < (calm.matches ? Math.min(n, 6) : n); i++) {
      const a = rnd() * TAU, s = (k === 'boss' ? 4.5 : 2.6) * (0.3 + rnd()) * u;
      S.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.35 + rnd() * 0.4, z: u * (0.08 + rnd() * 0.13), c: colors[i % colors.length]! });
    }
  }
  const effect = (k: Effect['k'], l: number, life: number, d = 0, r = 1) => S.fx.push({ k, l, d, r, t: 0, life });
  function hurt(b: Bug, n: number): void {
    if (b.dead) return;
    b.hp -= n; b.flash = 0.12; b.see = Math.max(b.see, 0.9);
    if (b.hp > 0) { beep(300, 180, 0.05, 'square', 0.02); return; }
    b.dead = true; S.kills++;
    const [x, y] = at(b.l, b.d);
    burst(x, y, b.k === 'boss' ? 90 : 14, b.k);
    beep(520, 90, 0.13, 'sawtooth');
    if (b.k === 'merge') for (const v of [0, 1]) { const l = clamp(b.l + (v ? 1 : -1), 0, LANES - 1); spawn('half', b.l, b.d + (l === b.l ? 0.4 : 0), v).to = l; }
    if (b.k === 'boss') { S.shake = calm.matches ? 0 : 0.8; tune([196, 262, 330, 392, 523], 0.09); S.queue = S.queue.slice(0, 3); }
    if (b.k !== 'half') S.orbs.push({ x, y, t: 0 });
  }
  function earn(): void {
    if (++S.pips >= PIPS[S.wave]!) {
      S.pips = 0; S.tokens++;
      tune([523, 659, 784], 0.08);
      if (S.first) talk(word('drag'), 99); else if (S.tokens === 1) talk(word('ready'), 3);
    }
    hud();
  }
  function place(l: number, d: number): boolean {
    const k = S.sel;
    if (!k || S.tokens < 1 || (k !== 'sign' && S.rails.has(key(l, d)))) return false;
    S.tokens--; S.sel = null;
    if (S.first) { S.first = false; talk(word('nice'), 3); }
    if (k === 'sign') {
      effect('stamp', l, 1);
      for (const b of S.bugs) if (covers(b, l)) b.doom = 0.22;
      beep(120, 40, 0.3, 'square', 0.06, 0.2);
    } else {
      S.rails.set(key(l, d), { k, l, d, hp: RAIL_HP[k], cd: 0.6, born: 0, fired: 0, jolt: 0 });
      effect('ring', l, 0.45, d + 0.5);
      beep(180, 360, 0.12, 'triangle', 0.07);
    }
    hud();
    return true;
  }
  /** Aims at the nearest bug you can see, or at the spot itself. */
  function castAt(x: number, y: number): void {
    if (S.cooldown > 0) return;
    S.cooldown = 0.23; S.cast = 0;
    const to = un(x, y), from = un(...staff());
    let best: Bug | undefined, near = 0.85;
    for (const b of S.bugs) {
      if (b.d > N + 0.3 || (b.k === 'ghost' && b.see < 0.4)) continue;
      const q = Math.hypot(b.l - to[0], b.d - to[1]) - (b.k === 'boss' ? 0.9 : 0);
      if (q < near) { near = q; best = b; }
    }
    const end = best ? [best.l, best.d] as const : to;
    S.spells.push({ from, to, ...(best && { bug: best }), t: 0, len: clamp(Math.hypot(end[0] - from[0], end[1] - from[1]) / 24, 0.1, 0.38), bow: (rnd() - 0.5) * 0.9 });
    beep(880, 1500, 0.07, 'triangle', 0.03);
  }
  /** A bug got in. The first time, the server's backup clears the lane; the second time, the game is lost. */
  function breach(b: Bug): void {
    const lanes = b.k === 'boss' ? [1, 2, 3] : [clamp(Math.round(b.l), 0, LANES - 1)];
    if (lanes.some((l) => S.servers[l]! < 2)) {
      for (const l of lanes) if (S.servers[l]! < 2) S.servers[l] = 0;
      b.dead = true;
      end(false);
      return;
    }
    for (const l of lanes) {
      S.servers[l] = 1; S.hit[l] = 1;
      effect('wave', l, 0.6);
      for (const o of S.bugs) if (o !== b && o.k !== 'boss' && covers(o, l)) o.doom = 0.05 + Math.max(0, o.d) * 0.07;
    }
    if (b.k === 'boss') { hurt(b, 12); b.d += 3; } else { b.dead = true; burst(...at(b.l, b.d), 14, b.k); }
    S.shake = calm.matches ? 0 : 0.35;
    beep(200, 50, 0.4, 'sawtooth', 0.06);
    talk(word('backup'), 2.5);
  }

  function step(dt: number): void {
    S.cooldown -= dt; S.cast += dt; S.shake = Math.max(0, S.shake - dt);
    if (mode === 'play') {
      if (S.meet > 0) { S.meet -= dt; if (S.meet <= 0) introduce(); } else if (S.meets.length) introduce();
      if ((S.next -= dt) <= 0 && S.queue.length) {
        const k = S.queue.shift()!, rush = S.queue.length / S.size < 0.35 ? 0.55 : 1;
        spawn(k);
        S.next = WAVES[S.wave]!.gap * rush * (0.75 + rnd() * 0.5) * (k === 'boss' ? 2 : 1);
      }
      if (!S.queue.length && !S.bugs.length && !S.meets.length && (S.rest += dt) > 1.1) { if (S.wave === LAST) end(true); else startWave(S.wave + 1); }
    }
    for (const r of S.rails.values()) {
      r.cd -= dt; r.born += dt; r.fired = Math.max(0, r.fired - dt * 5); r.jolt = Math.max(0, r.jolt - dt * 6);
      if (r.k === 'test' && r.cd <= 0 && S.bugs.some((b) => !b.dead && covers(b, r.l) && b.d > r.d + 0.3 && b.d < N + 0.1)) {
        r.cd = 1.5; r.fired = 1;
        S.darts.push({ lane: r.l, d: r.d + 0.9 });
        beep(620, 420, 0.05, 'triangle', 0.02);
      }
      if (r.k === 'rule' && r.cd <= 0) {
        const near = S.bugs.filter((b) => !b.dead && b.d < N && Math.hypot(Math.max(0, Math.abs(b.l - r.l) - (b.k === 'boss' ? 1 : 0)), b.d - r.d - 0.5) < 1.75);
        if (near.length) { r.cd = 2.4; r.fired = 1; effect('ring', r.l, 0.4, r.d + 0.5, 1.75); near.forEach((b) => hurt(b, 1)); }
      }
    }
    for (const b of [...S.bugs]) {
      if (b.dead) continue;
      const boss = b.k === 'boss';
      b.t += dt; b.flash -= dt; b.nib -= dt;
      if (b.doom !== undefined && (b.doom -= dt) <= 0) { delete b.doom; hurt(b, boss ? 18 : 99); if (b.dead) continue; }
      if (b.to !== undefined) b.l += Math.sign(b.to - b.l) * Math.min(Math.abs(b.to - b.l), dt * 2.6);
      if (b.k === 'leak' && b.max < 11) { b.max += dt * 0.42; b.hp += dt * 0.42; }
      const shown = lit(b);
      if (b.k === 'ghost') b.see += ((shown || b.d > N - 0.8 || Math.sin(b.t * 1.5) > 0.45 ? 1 : 0.1) - b.see) * Math.min(1, dt * 5);
      let wall: Placed | undefined;
      if (!KIND[b.k].fly) for (const r of S.rails.values()) { const q = b.d - r.d - 0.5; if (covers(b, r.l) && q > -0.35 && q < (boss ? 1.25 : 0.72) && (!wall || r.d > wall.d)) wall = r; }
      if (!wall) b.d -= KIND[b.k].v * (shown ? 0.5 : 1) * dt;
      else if ((b.bite -= dt) <= 0) {
        b.bite = boss ? 0.55 : 0.8; b.nib = 0.15;
        wall.jolt = 1; wall.hp -= boss ? 4 : 1;
        beep(140, 90, 0.05, 'square', 0.015);
        if (wall.hp <= 0) { S.rails.delete(key(wall.l, wall.d)); burst(...at(wall.l, wall.d + 0.5), 16, 'bolt'); beep(240, 60, 0.25, 'sawtooth', 0.04); }
      }
      if (boss && (b.eta -= dt) <= 0 && b.d < N - 0.6 && mode === 'play') { b.eta = 4; const right = rnd() < 0.5; spawn('half', b.l + (right ? 1 : -1), b.d, right ? 1 : 0).to = right ? LANES - 1 : 0; }
      if (b.d < -0.25) { breach(b); if (mode !== 'play' && mode !== 'title') break; }
    }
    for (const s of S.darts) {
      s.d += dt * 8;
      const b = S.bugs.find((o) => !o.dead && covers(o, s.lane) && Math.abs(o.d - s.d) < (o.k === 'boss' ? 0.8 : 0.35));
      if (b) { hurt(b, 1); s.end = true; burst(...at(s.lane, s.d), 4, 'bolt'); } else if (s.d > N) s.end = true;
    }
    for (const s of S.spells) {
      if ((s.t += dt / s.len) < 1) continue;
      s.end = true;
      const b = s.bug && !s.bug.dead ? s.bug : S.bugs.find((o) => !o.dead && Math.hypot(o.l - s.to[0], o.d - s.to[1]) < (o.k === 'boss' ? 1.4 : 0.6));
      burst(...at(...(b ? [b.l, b.d] as Point : s.to)), 6, 'bolt');
      if (b) hurt(b, 1);
    }
    for (const o of S.orbs) if ((o.t += dt / 0.55) >= 1 && mode === 'play') earn();
    S.bugs = S.bugs.filter((b) => !b.dead); S.darts = S.darts.filter((s) => !s.end); S.spells = S.spells.filter((s) => !s.end); S.orbs = S.orbs.filter((o) => o.t < 1);
    drift(dt);
  }
  /** Sparks, rings and flashes. They finish on their own after a game ends. */
  function drift(dt: number): void {
    for (const f of S.fx) f.t += dt;
    for (const p of S.bits) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += dt * u * 5; }
    S.fx = S.fx.filter((f) => f.t < f.life); S.bits = S.bits.filter((p) => p.t < p.life);
    S.hit = S.hit.map((h) => Math.max(0, h - dt * 2));
  }
  /** Plays by itself behind the title. */
  function demo(dt: number, skill: number): void {
    if ((S.think -= dt) > 0) return;
    S.think = (0.3 + rnd() * 0.25) / skill;
    if (S.tokens > 0 && mode === 'play') {
      const k = RAILS[Math.floor(rnd() * unlocked())]!;
      S.sel = k;
      if (!place(Math.floor(rnd() * LANES), k === 'wall' ? 3 + Math.floor(rnd() * 2) : k === 'test' ? Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 3))) S.sel = null;
      return;
    }
    const b = S.bugs.filter((o) => o.d < N - 0.3 && (o.k !== 'ghost' || o.see > 0.4)).sort((p, q) => p.d / KIND[p.k].v - q.d / KIND[q.k].v)[0];
    if (b) castAt(...at(b.l + (rnd() - 0.5) * 0.9, b.d + (rnd() - 0.5) * 0.9));
  }

  // ---------- drawing ----------
  /** Pictures of everything that is on the board many times or that seldom changes, drawn once at the size they're shown. */
  const poses = new Map<string, HTMLCanvasElement>();
  function pose(id: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    let p = poses.get(id);
    if (!p) {
      p = document.createElement('canvas'); p.width = Math.ceil(w * dpr); p.height = Math.ceil(h * dpr);
      const c = p.getContext('2d')!;
      c.scale(p.width / w, p.height / h); paint(c);
      poses.set(id, p);
    }
    return p;
  }
  /** Copies such a picture to the middle of c, where one unit is z pixels. It reaches r units each way; `at`: the size it's kept in. */
  function stamp(c: CanvasRenderingContext2D, id: string, r: number, at: number, paint: (c: CanvasRenderingContext2D) => void): void {
    const w = r * 2 * at;
    c.drawImage(pose(id, w, w, (p) => { p.scale(at, at); p.translate(r, r); paint(p); }), -r, -r, r * 2, r * 2);
  }
  const frameOf = (t: number, k: { loop: number; poses: number }) => Math.floor(((t % k.loop) / k.loop) * k.poses);
  function paintRail(c: CanvasRenderingContext2D, k: Rail, t: number, hp: number, fired: number): void {
    const m = RAIL_LOOP[k], f = frameOf(t, m), look = k === 'wall' ? (hp < 0.38 ? 2 : hp < 0.7 ? 1 : 0) : k === 'rule' && fired > 0.05 ? 1 : 0;
    if (k === 'test' && fired > 0) { RAIL.test(c, (f / m.poses) * m.loop, hp, fired, aim); return; } // it kicks back for a moment
    stamp(c, `${k}${f}/${look}`, m.r, u * 0.92, (p) => RAIL[k](p, (f / m.poses) * m.loop, [1, 0.5, 0.2][look], k === 'rule' ? look : 0, aim));
  }
  /** A round glow that fades out evenly. */
  function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
    c.drawImage(pose(color, 128, 128, (p) => { const q = p.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, color); q.addColorStop(1, '#5ff0ff00'); p.fillStyle = q; p.fillRect(0, 0, 128, 128); }), x - r, y - r, r * 2, r * 2);
  }
  /** Where the bugs' lights fly to. Measuring the page is slow, so only once per size. */
  let meterAt: { x: number; y: number } | null = null;
  let shook = false;
  function draw(): void {
    const c = g, t = clock, still = calm.matches;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (S.shake > 0 || shook) {
      const x = Math.sin(t * 70) * S.shake * 9, y = Math.cos(t * 61) * S.shake * 7;
      shook = S.shake > 0; c.translate(x, y); bg.style.transform = shook ? `translate(${x}px, ${y}px)` : '';
    }
    if (!still) {
      c.beginPath(); c.fillStyle = '#bff4ff';
      for (let l = 0; l < LANES; l++) for (const s of [-1, 1]) { const [x, y] = at(l + s * 0.3, N - ((t * 0.9 + l * 1.7 + (s > 0 ? 3.1 : 0)) % N)); c.moveTo(x + u * 0.09, y); c.arc(x, y, u * 0.09, 0, TAU); }
      c.fill();
    }
    for (const r of S.rails.values()) if (r.k === 'trace') {
      glow(c, ...at(r.l, r.d + 0.5), u * 3.4, '#5ff0ff55');
      c.fillStyle = '#5ff0ff14';
      for (let l = Math.max(0, r.l - 1); l <= Math.min(LANES - 1, r.l + 1); l++) { const a = at(l - 0.5, 0), b = at(l + 0.5, N); c.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); }
    }
    const sel = mode === 'play' ? S.sel : null;
    if (sel) for (let l = 0; l < LANES; l++) for (let d = 0; d < N; d++) {
      if (sel !== 'sign' && S.rails.has(key(l, d))) continue;
      const [x, y] = at(l, d + 0.5);
      c.beginPath(); c.roundRect(x - cw / 2 + 4, y - ch / 2 + 4, cw - 8, ch - 8, 9);
      c.fillStyle = sel === 'sign' && over?.[0] === l ? '#5ff0ff55' : '#5ff0ff1f'; c.fill();
      c.lineWidth = 1.5; c.strokeStyle = '#5ff0ff77'; c.stroke();
    }
    S.servers.forEach((up, l) => {
      const z = tall ? Math.min(ch * 0.56, cw * 0.62) : Math.min(ch * 0.43, cw * 0.72);
      c.save(); c.translate(...at(l, -0.62)); c.scale(z, z);
      if (S.hit[l]) server(c, t + l, up, S.hit[l]); else stamp(c, `server${up}${lights(t + l, up)}`, 1.25, z, (p) => server(p, t + l, up));
      c.restore();
    });
    // Far things first, so near ones overlap them. The boss goes under everything, so the small bugs on it can be seen.
    const list: { y: number; paint: () => void }[] = [];
    for (const r of S.rails.values()) {
      const [x, y] = at(r.l, r.d + 0.5), b = still ? 1 : Math.min(1, r.born * 5), z = u * 0.92 * (b < 1 ? 0.6 + b * 0.5 : 1);
      list.push({ y: y + 0.1, paint: () => { c.save(); c.translate(x + Math.sin(t * 50) * r.jolt * u * 0.06, y); c.scale(z, z); paintRail(c, r.k, t + r.l, r.hp / RAIL_HP[r.k], r.fired); c.restore(); } });
    }
    for (const b of S.bugs) { const p = at(b.l, b.d); list.push({ y: b.k === 'boss' ? -1 : p[1], paint: () => paintBug(c, b, p) }); }
    list.sort((a, b) => a.y - b.y).forEach((o) => o.paint());
    for (const s of S.darts) { const [x, y] = at(s.lane, s.d); el(c, x, y, u * 0.2); c.fillStyle = '#0ea795'; c.fill(); el(c, x - u * 0.04, y - u * 0.04, u * 0.13); c.fillStyle = '#b8fff2'; c.fill(); }
    for (const s of S.spells) paintSpell(c, s);
    for (const f of S.fx) paintEffect(c, f);
    for (const p of S.bits) { c.globalAlpha = Math.min(1, 2 * (1 - p.t / p.life)); c.fillStyle = p.c; c.fillRect(p.x - p.z / 2, p.y - p.z / 2, p.z, p.z); }
    c.globalAlpha = 1;
    paintCat(c, t);
    if (S.orbs.length) {
      const m = (meterAt ??= box(meter));
      for (const o of S.orbs) { const k = o.t * o.t * (3 - 2 * o.t), x = o.x + (m.x + 50 - o.x) * k, y = o.y + (m.y + 11 - o.y) * k - Math.sin(o.t * Math.PI) * 40; star(c, x, y, u * 0.34, '#35d3ea'); star(c, x, y, u * 0.19, '#fff'); }
    }
    if (sel && ptr && (ptr.mouse || ptr.drag || byKey) && (over || ptr.drag)) {
      const [x, y] = over ? at(over[0], over[1] + 0.5) : [ptr.x, ptr.y - u * 0.4];
      c.save(); c.globalAlpha = 0.85; c.translate(x, y); c.scale(u * 0.8, u * 0.8); paintRail(c, sel, t, 1, 0); c.restore();
    } else if (!sel && mode === 'play' && !paused && ptr?.on && (ptr.mouse || byKey)) {
      const r = u * 0.5 * (S.cast < 0.12 ? 0.8 : 1);
      for (const [w, color] of [[5, '#030a1caa'], [2.5, '#c8f7ff']] as const) {
        c.lineWidth = w; c.strokeStyle = color; el(c, ptr.x, ptr.y, r); c.stroke();
        c.beginPath();
        for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; c.moveTo(ptr.x + Math.cos(a) * r * 0.75, ptr.y + Math.sin(a) * r * 0.75); c.lineTo(ptr.x + Math.cos(a) * r * 1.3, ptr.y + Math.sin(a) * r * 1.3); }
        c.stroke();
      }
    }
    const target = S.bugs[0];
    if (S.first && !S.kills && mode === 'play' && target && target.d < N - 0.4) { el(c, ...at(target.l, target.d), u * (1.05 + (still ? 0 : Math.sin(t * 6) * 0.12))); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
    c.restore();
  }
  function paintBug(c: CanvasRenderingContext2D, b: Bug, p: Point): void {
    const boss = b.k === 'boss', z = u * KIND[b.k].r * 2.05 * (b.k === 'leak' ? 0.72 + (b.max / 11) * 0.5 : 1);
    c.save(); c.translate(...p);
    if (b.nib > 0) c.translate(Math.cos(A) * u * 0.16, Math.sin(A) * u * 0.16);
    c.scale(z, z);
    if (b.k === 'ghost') c.globalAlpha = clamp(b.see, 0.1, 1);
    if (b.d > N - 0.05) { const k = 0.6 + 0.4 * clamp((N + 0.1 - b.d) / 0.15, 0, 1); c.scale(k, k); }
    if (b.k === 'boss') BUG.boss(c, b.t, A);
    else {
      const k = b.k, m = LOOP[k], f = frameOf(b.t, m); // a leak is kept at its biggest
      stamp(c, `${k}${b.v}/${f}`, m.r, u * KIND[k].r * 2.05 * (k === 'leak' ? 1.22 : 1), (p) => BUG[k](p, (f / m.poses) * m.loop, A, b.v));
    }
    if (b.flash > 0) { c.globalAlpha = 0.55; el(c, 0, 0, 0.95, 0.8); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
    if (b.hp < b.max - 0.5 || boss) {
      const w = u * (boss ? 2.6 : 0.9), x = Math.min(p[0] - w / 2, B.x + B.w - w - 8), y = Math.max(p[1] - z * (boss ? 1.32 : 1.15), B.y + 8);
      c.fillStyle = INK; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, u * 0.13 + 4, 4); c.fill();
      c.fillStyle = '#ffd9d2'; c.beginPath(); c.roundRect(x, y, Math.max(2, w * clamp(b.hp / b.max, 0, 1)), u * 0.13, 3); c.fill();
    }
  }
  function paintSpell(c: CanvasRenderingContext2D, s: Spell): void {
    const a = at(...s.from), b = at(...(s.bug && !s.bug.dead ? [s.bug.l, s.bug.d] as Point : s.to));
    for (let i = calm.matches ? 0 : 7; i >= 0; i--) {
      const k = clamp(s.t - i * 0.045, 0, 1), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * s.bow * u;
      if (i) { el(c, x, y, u * 0.26 * (1 - i / 8)); c.globalAlpha = 0.6 * (1 - i / 8); c.fillStyle = '#35d3ea'; c.fill(); c.globalAlpha = 1; } else { star(c, x, y, u * 0.55, '#5ff0ff'); el(c, x, y, u * 0.2); c.fillStyle = '#fff'; c.fill(); }
    }
  }
  function paintEffect(c: CanvasRenderingContext2D, f: Effect): void {
    const k = f.t / f.life;
    c.save();
    if (f.k === 'ring') {
      const [x, y] = at(f.l, f.d), z = f.r * (0.3 + k * 0.7);
      c.globalAlpha = 1 - k; el(c, x, y, cw * z, ch * z); c.lineWidth = u * 0.16 * (1 - k) + 1; c.strokeStyle = '#5ff0ff'; c.stroke();
    } else if (f.k === 'wave') {
      c.translate(...at(f.l, k * N));
      if (tall) c.rotate(-Math.PI / 2);
      c.fillStyle = '#ffb02e66'; c.fillRect(-u * 3 * (1 - k) - u, -u * 0.85, u * 3 * (1 - k) + u, u * 1.7);
      c.fillStyle = '#fff3c4'; c.fillRect(-u * 0.12, -u * 0.92, u * 0.24, u * 1.84);
    } else {
      const drop = k < 0.22 ? 1 - k / 0.22 : 0, up = k > 0.5 ? (k - 0.5) * 2 : 0, L = N * (tall ? ch : cw), w = (tall ? cw : ch) * 0.86;
      c.globalAlpha = 1 - up;
      c.translate(...at(f.l, N / 2));
      if (!drop) {
        c.save();
        if (tall) c.rotate(-Math.PI / 2);
        c.beginPath(); c.roundRect(-L / 2, -w / 2, L, w, 14); c.fillStyle = '#35d3ea55'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#c8f7ff'; c.stroke();
        for (let i = -2; i < 3; i++) { c.save(); c.translate((i * L) / 5, 0); if (tall) c.rotate(Math.PI / 2); c.scale(u, u); pa(c, 'M-.4.05L-.1.35L.42-.3', '', '#fff', 0.2); c.restore(); }
        c.restore();
      }
      c.translate(0, calm.matches ? 0 : -u * (drop * 5 + up * 3)); c.scale(u * 1.7, u * 1.7);
      RAIL.sign(c, 0);
    }
    c.restore();
  }
  function paintCat(c: CanvasRenderingContext2D, t: number): void {
    if (!cat.naturalWidth) return;
    const b = catBox(), still = calm.matches, k = clamp(1 - S.cast / 0.2, 0, 1), breath = still ? 0 : Math.sin(t * 2.2) * 0.008;
    c.save();
    c.translate(b.x + b.w / 2, b.y + b.h);
    if (!still) c.rotate((tall ? -1 : 1) * k * 0.045);
    c.scale((tall ? 1 : -1) * (1 - breath), 1 + breath + k * 0.02);
    c.drawImage(pose('cat', b.w, b.h, (p) => { p.imageSmoothingQuality = 'high'; p.drawImage(cat, 0, 0, b.w, b.h); }), -b.w / 2, -b.h, b.w, b.h);
    if (!still && t % 4.3 < 0.13) for (const [px, py, r] of [[0.332, 0.461, 0.18], [0.606, 0.467, -0.1]] as const) { // a blink
      const x = px * b.w - b.w / 2, y = py * b.h - b.h, z = b.w / 813;
      el(c, x, y, 52 * z, 62 * z, r); c.fillStyle = '#2b2f33'; c.fill();
      c.beginPath(); c.arc(x, y - 4 * z, 42 * z, 0.35, 2.8); c.strokeStyle = '#000'; c.lineWidth = 9 * z; c.stroke();
    }
    c.restore();
    const [x, y] = staff();
    glow(c, x, y, b.w * (0.17 + k * 0.14), k ? '#e8fdffee' : '#5ff0ff77');
    if (k) star(c, x, y, b.w * 0.14 * k, '#fff');
  }

  // ---------- the tray and the top bar ----------
  function icon(e: HTMLCanvasElement, k: Rail): void {
    const c = e.getContext('2d')!, z = e.width * 0.46;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, e.width, e.height); c.translate(e.width / 2, e.height * 0.64); c.scale(z, z);
    RAIL[k](c, 1, 1, 0, 0.35);
  }
  let shown = '';
  function hud(): void {
    const n = unlocked(), now = [mode, S.wave, S.tokens, S.pips, S.sel, S.first].join();
    if (now === shown) return; // the page is only touched when something on it changes
    shown = now;
    cards.forEach((b, i) => {
      const k = RAILS[i]!, locked = i >= n;
      b.disabled = locked;
      b.dataset.state = locked ? 'locked' : S.sel === k ? 'picked' : S.tokens ? 'ready' : 'waiting';
      b.classList.toggle('is-hint', !locked && S.tokens > 0 && S.first && !S.sel);
      b.setAttribute('aria-pressed', String(S.sel === k));
    });
    const need = PIPS[S.wave]!;
    pips.forEach((e, i) => { e.hidden = i >= need; e.classList.toggle('is-on', i < S.pips); });
    $('.bvw__tokens').hidden = !S.tokens;
    num('tokens', S.tokens);
    const wave = mode === 'title' ? -1 : S.wave;
    [...waves.children].forEach((e, i) => { (e as HTMLElement).dataset.state = i < wave || mode === 'won' ? 'done' : i === wave ? 'now' : ''; });
    waves.setAttribute('aria-label', word('wave').replace('{n}', String(Math.max(1, wave + 1))));
    pauseBtn.hidden = mode !== 'play';
  }
  function pick(k: Rail): void {
    if (mode !== 'play' || paused || RAILS.indexOf(k) >= unlocked()) return;
    if (!S.tokens) { talk(word('more'), 2.5); return; }
    S.sel = S.sel === k ? null : k;
    if (S.sel) talk(railSay(k), 5);
    hud();
  }

  // ---------- mouse, touch and keyboard ----------
  let ptr: { x: number; y: number; mouse: boolean; on: boolean; drag: boolean } | null = null, over: Point | null = null, held = false, byKey = false;
  let drag: { x: number; y: number; was: boolean; on: boolean } | null = null;
  function move(e: PointerEvent): void {
    const s = stage.getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top;
    byKey = false; ptr = { x, y, mouse: e.pointerType === 'mouse', on: true, drag: !!drag?.on }; over = tileAt(x, y);
    cv.style.cursor = mode === 'play' && !paused && ptr.mouse ? 'none' : '';
  }
  cv.addEventListener('pointerdown', (e) => {
    if (e.button || mode !== 'play' || paused) return;
    move(e); wakeSound();
    cv.setPointerCapture(e.pointerId);
    if (S.sel) { if (!over) { S.sel = null; hud(); } else if (!place(...over)) talk(word('taken'), 2); return; }
    held = true;
    castAt(ptr!.x, ptr!.y);
  });
  cv.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(type, () => { held = false; });
  cv.addEventListener('pointerleave', () => { if (ptr) ptr.on = false; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  // A guardrail: drag it onto a lane, or press it and then a tile.
  tray.addEventListener('pointerdown', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.bvw__rail');
    if (!b || b.disabled || e.button) return;
    wakeSound();
    const k = b.dataset.k as Rail, was = S.sel === k;
    if (!was) pick(k);
    if (S.sel !== k) return;
    drag = { x: e.clientX, y: e.clientY, was, on: false };
    b.setPointerCapture(e.pointerId);
  });
  tray.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.on = true;
    if (drag.on) move(e);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) tray.addEventListener(type, (e) => {
    const d = drag;
    if (!d) return;
    if (d.on) move(e);
    drag = null;
    if (ptr) ptr.drag = false;
    if (d.on ? type !== 'pointerup' || !over || !place(...over) : d.was) { S.sel = null; hud(); }
  });
  tray.addEventListener('click', (e) => { // Enter or Space on a guardrail; a pointer was handled above
    const b = (e.target as Element).closest<HTMLButtonElement>('.bvw__rail');
    if (!b || e.detail) return;
    pick(b.dataset.k as Rail);
    if (S.sel) cv.focus({ preventScroll: true });
  });
  root.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || mode !== 'play') return;
    const k = e.key.toLowerCase();
    if (k === 'p' || (k === 'escape' && !S.sel)) { e.preventDefault(); pause(!paused); return; }
    if (paused) return;
    if (k === 'escape') { S.sel = null; hud(); return; }
    if (k >= '1' && k <= '5') { pick(RAILS[Number(k) - 1]!); cv.focus({ preventScroll: true }); return; }
    const way = ({ arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] } as Record<string, Point>)[k];
    if (way) {
      e.preventDefault();
      const from = over ?? [2, 3], by = tall ? [way[0], -way[1]] as const : [way[1], way[0]] as const;
      over = [clamp(from[0] + by[0], 0, LANES - 1), clamp(from[1] + by[1], 0, N - 1)];
      const [x, y] = at(over[0], over[1] + 0.5);
      ptr = { x, y, mouse: false, on: true, drag: false }; byKey = true;
      cv.focus({ preventScroll: true });
    } else if ((k === ' ' || k === 'enter') && e.target === cv) {
      e.preventDefault(); wakeSound();
      if (over && S.sel) { if (!place(...over)) talk(word('taken'), 2); } else if (over) castAt(...at(over[0], over[1] + 0.5));
    }
  });

  // ---------- title, pause and ending ----------
  function show(name: string, focus = true): void {
    screens.forEach((s) => { s.hidden = s.dataset.screen !== name; });
    if (focus) (name ? $<HTMLElement>(`[data-screen="${name}"] [data-do]`) : cv).focus({ preventScroll: true });
  }
  function title(): void {
    S = fresh();
    ([['test', 1, 1], ['wall', 3, 3], ['rule', 0, 2]] as const).forEach(([k, l, d]) => S.rails.set(key(l, d), { k, l, d, hp: RAIL_HP[k], cd: 0, born: 9, fired: 0, jolt: 0 }));
    ([['typo', 0, 5.6], ['leak', 4, 5.2], ['null', 2, 3.6], ['merge', 1, 6.3], ['typo', 3, 4.4], ['ghost', 4, 6.6]] as const).forEach(([k, l, d]) => spawn(k, l, d));
    S.next = 9;
    show('title', false);
    hud();
  }
  function play(): void {
    mode = 'play'; paused = false; S = fresh(); over = null;
    wakeSound(); startWave(0); show(''); wake();
    root.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); // a phone on its side: the header scrolls away
  }
  function pause(on: boolean): void {
    if (mode !== 'play' || on === paused) return;
    paused = on; held = false; cv.style.cursor = '';
    show(on ? 'pause' : '');
    draw(); wake();
  }
  function end(won: boolean): void {
    mode = won ? 'won' : 'lost'; S.sel = null; S.spells = []; S.darts = []; S.orbs = []; held = false; settle = 1.6;
    if (won) S.bugs = [];
    meetBox.hidden = true; cv.style.cursor = '';
    talk('', 0); hud();
    tune(won ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262, 196], won ? 0.13 : 0.17);
    const ended = mode;
    setTimeout(() => {
      if (mode !== ended) return;
      const safe = S.servers.filter((s) => s === 2).length;
      num('kills', S.kills); num('safe', safe); num('wave', S.wave + 1);
      $('[data-safe="all"]').hidden = safe < LANES; $('[data-safe="some"]').hidden = safe === LANES;
      if (won) {
        $$<HTMLCanvasElement>('.bvw__servers canvas').forEach((e, i) => { const c = e.getContext('2d')!; c.setTransform(55, 0, 0, 55, 52, 64); c.clearRect(-1, -2, 3, 4); server(c, 1, S.servers[i]!); });
        $$<HTMLCanvasElement>('.bvw__how canvas').forEach((e) => icon(e, e.dataset.k as Rail));
      }
      talk(word(won ? 'won' : 'lost'), 99);
      show(ended);
    }, 950);
  }
  root.addEventListener('click', (e) => {
    const act = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do;
    if (act === 'play') play();
    else if (act === 'resume') pause(false);
    else if (act === 'retry') { mode = 'play'; paused = false; wakeSound(); retry(); show(''); wake(); }
  });
  pauseBtn.addEventListener('click', () => pause(!paused));
  soundBtn.addEventListener('click', () => {
    loud = !loud; showSound(); wakeSound();
    if (!store) return;
    const { gameSound: _, ...rest } = saved();
    try { localStorage.setItem(store, JSON.stringify(loud ? rest : { ...rest, gameSound: 'off' })); } catch { /* private mode: kept until the page closes */ }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

  // ---------- the loop: runs only on screen, and only while something moves ----------
  let raf = 0, last = 0;
  const moving = () => seen && (mode === 'title' ? !calm.matches : mode === 'play' ? !paused : settle > 0);
  function wake(): void { if (!raf && moving()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now: number): void {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now; clock += dt;
    if (sayFor > 0 && (sayFor -= dt) <= 0) talk('', 0);
    if (mode === 'title') {
      if (S.bugs.length < 6 && (S.next -= dt * 4) < 0) { S.next = 4; spawn((['typo', 'null', 'leak', 'merge', 'ghost'] as const)[Math.floor(rnd() * 5)]!); }
      demo(dt, 0.55); step(dt); S.servers.fill(2);
    } else if (mode === 'play') {
      step(S.sel ? dt * 0.22 : dt); // slow motion while a guardrail is in hand
      if (held && !S.sel && mode === 'play' && ptr) castAt(ptr.x, ptr.y);
    } else { settle -= dt; S.cast += dt; S.shake = Math.max(0, S.shake - dt); drift(dt); }
    draw();
    raf = 0;
    if (moving()) raf = requestAnimationFrame(frame);
  }

  $$('[data-do]').forEach((b) => { b.hidden = false; });
  showSound(); title(); layout(); wake();
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1]!.isIntersecting;
    if (!seen) pause(true);
    wake();
  }).observe(root);
  return { get state() { return S; }, get mode() { return mode; }, set seen(v: boolean) { seen = v; }, step, demo, play, startWave, at };
}
