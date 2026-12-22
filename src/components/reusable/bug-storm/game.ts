// The game of BugStorm (../BugStorm.astro, which has its markup, words and styles). It measures in units with the cat at
// 0,0, and S turns units into pixels, so it plays the same in every size. What can be tuned is in data.ts.
import { INK, LIGHT, RED, TAU, bugArt, type BugType } from './bugs.ts';
import { BOSS, BUGS, CHARGE, CORE, FIRE, HEARTS, RING, SPELLS, WAVES, type Spell } from './data.ts';

type Screen = 'start' | 'play' | 'pick' | 'paused' | 'end';
type Point = [number, number];
interface Bug {
  type: BugType; r: number; hp: number; max: number; speed: number;
  a: number; d: number; x: number; y: number;        // where it is: angle and distance from the cat, and the same as x, y
  dir: number; side: number; scale: number; t: number; seed: number; age: number;
  hit: number; push: number; drift: number;          // white flash, being thrown back, and sideways while it is
  fade: number; rest: number; dash: number;          // the Heisenbug's tricks
  stage: number; mode: 'in' | 'walk' | 'aim' | 'rush' | 'back'; modeT: number; spit: number; taken: number;  // the boss
  dead: boolean;
}
interface Bolt { x: number; y: number; vx: number; vy: number; r: number; dmg: number; through: number; mini: boolean; was: Bug[]; dead: boolean }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; t: number; size: number; color: string }
interface Ring { x: number; y: number; r: number; to: number; t: number; len: number; color: string; wide: number; blast?: Set<Bug> }
interface Drop { x: number; y: number; t: number; seed: number; heart: boolean; dead: boolean }
interface Stats { fixed: number; streak: number }
/** How a game is doing. Only play tests read it. */
export interface Game { readonly state: { screen: Screen; wave: number; score: number; hearts: number; charge: number; aim: number; S: number; center: Point; bugs: Bug[]; own: Record<Spell, number> }; step(frames: number): void }
export const games = new WeakMap<HTMLElement, Game>();

/** The longest step the rules take at once. Each frame moves everything by the time that passed, so it's as smooth on a 90 or
 *  120 Hz screen as on a 60 Hz one; only a late frame is cut into several steps. */
const LONGEST = 1 / 50;
const DT = 1 / 60, FRAMES = 8;
/** On a very big window the picture is drawn a little coarser, so that a graphics chip without much power keeps up. */
const MAX_PIXELS = 5e6;
const rnd = (a = 1, b = 0): number => b + Math.random() * (a - b);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** An angle between -PI and PI. */
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const live = (o: { dead: boolean }): boolean => !o.dead;
const none = (): Record<Spell, number> => ({ guard: 0, async: 0, review: 0, tests: 0, trace: 0, chain: 0, power: 0 });

/** The insides of the cat's eyes, in pixels of the full picture (813 x 957), so that they can follow the aim and blink. */
const CAT = { w: 813, h: 957, scale: 208 / 957, foot: [395, 940] as Point, gem: [60, 505] as Point };
const EYES: { at: Point; r: Point; lid: Point[] }[] = [
  { at: [284, 436], r: [35, 41], lid: [[227, 381], [245, 378], [266, 382], [292, 401], [310, 426], [319, 452], [318, 468], [306, 481], [291, 492], [277, 494], [261, 490], [243, 475], [230, 450], [223, 420], [222, 398]] },
  { at: [492, 440], r: [49, 51], lid: [[424, 463], [432, 445], [446, 428], [470, 407], [496, 393], [524, 387], [545, 386], [554, 391], [559, 412], [559, 432], [552, 456], [540, 476], [522, 492], [500, 502], [480, 506], [464, 506], [446, 495], [432, 481]] },
];

export function startGame(root: HTMLElement): void {
  if (games.has(root)) return;
  const $ = <T extends Element = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const all = (s: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(s)];
  const field = $<HTMLCanvasElement>('.bugstorm__field'), sky = $<HTMLCanvasElement>('.bugstorm__sky'), c = field.getContext('2d')!;
  const picture = root.querySelector<HTMLImageElement>('.bugstorm__cat img');
  const pips = $('.bugstorm__pips'), bossBox = $('.bugstorm__boss'), bannerBox = $('.bugstorm__banner'), hintBox = $('.bugstorm__hint');
  const word = (k: string): string => $(`[data-w="${k}"]`).textContent!.trim();
  const digits = new Intl.NumberFormat(document.documentElement.lang || 'en');
  const num = (k: string, v: number | string): void => all(`[data-n="${k}"]`).forEach((el) => { el.textContent = typeof v === 'number' ? digits.format(v) : v; });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const font = getComputedStyle($('.bugstorm__score')).fontFamily;

  // ---------- State ----------
  let W = 0, H = 0, S = 1, dpr = 1, cx = 0, cy = 0, HW = 1, HH = 1;
  let screen: Screen = 'start', demo = true, visible = false, raf = 0, last = 0;
  let time = 0, slow = 1, wave = 0, waveT = 0, clearT = 0, total = 1, tries = 0;
  let queue: { at: number; type: BugType; a: number }[] = [];
  let score = 0, hearts = HEARTS, charge = 0, combo = 0, comboT = 0, bossStage = 0, won = false;
  let own = none(), stats: Stats = { fixed: 0, streak: 0 };
  let bugs: Bug[] = [], bolts: Bolt[] = [], bits: Bit[] = [], rings: Ring[] = [], drops: Drop[] = [];
  let pops: { x: number; y: number; text: string; color: string; size: number; t: number }[] = [];
  let zaps: { x: number; y: number; X: number; Y: number; t: number }[] = [];
  let warns: { a: number; type: BugType; t: number; dead: boolean }[] = [];
  let shields: { a: number; d: number; half: number; off: number }[] = [];
  let aim = -Math.PI / 2, casting = false, castT = 0, testT = 0, testN = 0, rapid = 0;
  let safe = 0, ouch = 0, glint = 0, blink = 2, face = 1, shake = 0, flash = 0;
  let touch = matchMedia('(pointer: coarse)').matches, knowsAim = false, knowsBlast = false;
  /** The start of the wave being played, to try it again. */
  let check = { score, charge, own: { ...own }, stats: { ...stats } };
  const keys = { left: false, right: false, cast: false };
  /** Losing a wave makes the next try a bit easier. */
  const mercy = (): number => Math.max(0.5, 0.86 ** tries);
  const mult = (): number => Math.min(5, 1 + Math.floor(combo / 6));

  // ---------- What's remembered ----------
  const load = (): Record<string, unknown> => { try { return JSON.parse(localStorage.getItem(root.dataset.store ?? '') || '{}') as Record<string, unknown>; } catch { return {}; } };
  const save = (patch: Record<string, unknown>): void => { const key = root.dataset.store; try { if (key) localStorage.setItem(key, JSON.stringify({ ...load(), ...patch })); } catch { /* private mode: lasts for this page only */ } };
  let best = Number(load().bugStormBest) || 0, sound = load().gameSound !== 'off';

  // ---------- Sound: small synths, no files ----------
  let audio: AudioContext | undefined, out: GainNode;
  function wakeSound(): void { // browsers allow sound only from a press
    if (!sound) return;
    if (!audio) { audio = new AudioContext(); out = audio.createGain(); out.gain.value = 0.22; out.connect(audio.destination); }
    if (audio.state === 'suspended') audio.resume().catch(() => { /* stays silent */ });
  }
  function tone(from: number, to: number, len: number, type: OscillatorType = 'square', vol = 0.5, wait = 0): void {
    if (!audio || !sound || demo) return;
    const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len);
  }
  const tune = (notes: number[], step: number): void => notes.forEach((n, i) => tone(n, n, step * 2.2, 'triangle', 0.6, i * step));

  // ---------- Pictures made once per size ----------
  let catCopy: HTMLCanvasElement | null = null, frames: Record<string, HTMLCanvasElement> = {};
  const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const p = document.createElement('canvas'); p.width = Math.ceil(w); p.height = Math.ceil(h); return [p, p.getContext('2d')!]; };
  function sprite(type: BugType, t: number, hurt: boolean): HTMLCanvasElement {
    const f = Math.floor(t * FRAMES) % FRAMES, id = `${type}${f}${hurt}`, had = frames[id];
    if (had) return had;
    const d = BUGS[type].size, k = S * dpr, [p, x] = canvas(d * 2 * k, d * 2 * k);
    x.scale(k, k); x.translate(d, d); bugArt[type](x, f / FRAMES, hurt);
    return (frames[id] = p);
  }
  /** Bugs about to come on for the first time. One of their pictures is drawn each frame, so no frame has to draw many. */
  let soon: [BugType, number, boolean][] = [];
  const expect = (types: BugType[]): void => { soon = types.flatMap((type) => Array.from({ length: type === 'beetle' ? FRAMES * 2 : FRAMES }, (_, i): [BugType, number, boolean] => [type, (i % FRAMES + 0.5) / FRAMES, i >= FRAMES])); };
  function warm(): void {
    for (let next = soon.shift(); next; next = soon.shift()) {
      const f = Math.floor(next[1] * FRAMES), had = frames[`${next[0]}${f}${next[2]}`];
      if (!had) { c.drawImage(sprite(...next), -9999, -9999, 1, 1); return; } // copied off screen: that is what makes the browser really draw it
    }
  }
  /** Any other picture that is shown again and again. Drawn once, in the game's units, x and y from the middle. */
  let stamps = new Map<string, HTMLCanvasElement>();
  function stamp(id: string, x: number, y: number, w: number, h: number, paint: (x: CanvasRenderingContext2D) => void): void {
    let p = stamps.get(id);
    if (!p) {
      const k = S * dpr, [n, q] = canvas(w * k, h * k);
      q.scale(n.width / w, n.height / h); q.translate(-x, -y); paint(q);
      if (stamps.size > 300) stamps.clear();
      stamps.set(id, (p = n));
    }
    c.drawImage(p, x, y, w, h);
  }
  const glows: Record<string, HTMLCanvasElement> = {};
  function glow(x: number, y: number, r: number, color: string, alpha = 1, on = c): void {
    let g = glows[color];
    if (!g) {
      const [p, q] = canvas(128, 128), m = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      m.addColorStop(0, color); m.addColorStop(0.35, `${color}88`); m.addColorStop(1, `${color}00`);
      q.fillStyle = m; q.fillRect(0, 0, 128, 128); g = glows[color] = p;
    }
    on.globalAlpha = clamp(alpha, 0, 1); on.drawImage(g, x - r, y - r, r * 2, r * 2); on.globalAlpha = 1;
  }

  // ---------- The circuit board behind it all: traces run from the server to the edges ----------
  let traces: Point[][] = [];
  /** How far the edge of the field is from the cat, in a direction. */
  const edge = (a: number): number => Math.min(HW / Math.max(1e-6, Math.abs(Math.cos(a))), (Math.sin(a) < 0 ? cy : H - cy) / S / Math.max(1e-6, Math.abs(Math.sin(a))));
  function drawSky(): void {
    sky.width = W * dpr; sky.height = H * dpr;
    const x = sky.getContext('2d')!, g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.55);
    x.scale(dpr, dpr);
    g.addColorStop(0, '#1560ad'); g.addColorStop(0.36, '#0b3274'); g.addColorStop(1, '#030a1c');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // The same "random" numbers every time, so the board doesn't jump when the window changes size.
    let seed = 11;
    const r = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (W * H) / 3600; i++) {
      x.globalAlpha = 0.2 + r() * 0.6; x.fillStyle = r() < 0.3 ? '#4fd4e4' : '#cfe2ff';
      x.beginPath(); x.arc(r() * W, r() * H, r() ** 3 * 1.7 + 0.4, 0, TAU); x.fill();
    }
    x.translate(cx, cy); x.scale(S, S); x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#4fd4e4';
    const n = 28, eighth = TAU / 8;
    traces = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU, d1 = Math.round(a / eighth) * eighth, d2 = d1 + (turn(a - d1) < 0 ? -1 : 1) * eighth;
      const pts: Point[] = [[Math.cos(a) * RING, Math.sin(a) * RING]];
      const go = (d: number, l: number): void => { const p = pts[pts.length - 1]!; pts.push([p[0] + Math.cos(d) * l, p[1] + Math.sin(d) * l]); };
      go(d1, 24 + r() * 90); go(d2, 20 + Math.abs(turn(a - d1)) * 190 + r() * 40); go(d1, r() < 0.45 ? 50 + r() * 190 : Math.hypot(HW, HH) * 1.1);
      x.globalAlpha = 0.3; x.lineWidth = i % 4 ? 2 : 4; x.beginPath(); pts.forEach((p, j) => (j ? x.lineTo(...p) : x.moveTo(...p))); x.stroke();
      x.globalAlpha = 0.6; x.beginPath(); x.arc(...pts[3]!, 5, 0, TAU); x.fill();
      traces.push(pts);
    }
    // It fades out at the top and the bottom, into whatever is around the game. Done here and not with a CSS mask, which the browser would work out again every frame.
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in';
    const fade = x.createLinearGradient(0, 0, 0, H), edgeAt = Math.min(0.5, 56 / H);
    fade.addColorStop(0, '#0000'); fade.addColorStop(edgeAt, '#000'); fade.addColorStop(1 - edgeAt, '#000'); fade.addColorStop(1, '#0000');
    x.fillStyle = fade; x.fillRect(0, 0, W, H);
  }
  function resize(): void {
    W = root.clientWidth; H = root.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (W * H)));
    S = clamp(0.35 + Math.sqrt(W * H) / 1400, 0.55, 1.45) * clamp(H / 560, 0.6, 1);
    cx = W / 2; cy = H * (H > W ? 0.46 : 0.5); HW = W / 2 / S; HH = H / 2 / S;
    field.width = W * dpr; field.height = H * dpr; frames = {}; catCopy = null; stamps.clear();
    drawSky(); draw();
  }

  // ---------- Bugs, sparks and points ----------
  function add(type: BugType, a: number, more: Partial<Bug> = {}): Bug {
    const k = BUGS[type], d = more.d ?? edge(a) + k.size * 0.8;
    const b: Bug = {
      type, a, d, x: Math.cos(a) * d, y: Math.sin(a) * d, r: k.r, hp: k.hp, max: k.hp,
      speed: k.v * clamp(d / 430, 0.66, 1.3) * (1 + wave * 0.07) * (0.5 + mercy() / 2),
      dir: a + Math.PI, side: pick([-1, 1]), scale: 1, t: rnd(), seed: rnd(TAU), age: 0, hit: 0, push: 0, drift: 0,
      fade: 1, rest: 0, dash: 0, stage: 0, mode: 'in', modeT: 0, spit: 0, taken: 0, dead: false, ...more,
    };
    bugs.push(b);
    return b;
  }
  function burst(x: number, y: number, n: number, colors: string[], speed = 220, size = 5): void {
    for (let i = calm.matches ? n * 0.67 : 0; i < n && bits.length < 420; i++) {
      const a = rnd(TAU), v = rnd(speed, speed * 0.2);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.7, 0.3), t: 0, size: rnd(size, size * 0.4), color: pick(colors) });
    }
  }
  const say = (x: number, y: number, text: string, color = '#fff', size = 24): void => { pops.push({ x, y, text, color, size, t: 0 }); };
  const ring = (x: number, y: number, r: number, to: number, len: number, color: string, wide = 7): Ring => { const o = { x, y, r, to, t: 0, len, color, wide }; rings.push(o); return o; };
  const bump = (n: number): void => { if (!calm.matches && !demo) shake = Math.max(shake, n); };

  function kill(b: Bug, why: 'cast' | 'blast' | 'crash'): void {
    if (b.dead || b.type === 'boss') return;
    b.dead = true; combo++; comboT = 2.2; stats.fixed++; stats.streak = Math.max(stats.streak, combo);
    const pts = BUGS[b.type].pts * mult();
    score += pts;
    if (why !== 'blast') charged(1);
    say(b.x, b.y, `+${pts}`, mult() > 1 ? '#7be7f6' : '#fff', 20 + Math.min(combo, 16) * 0.6);
    burst(b.x, b.y, 10 + b.r * 0.5, [RED, LIGHT, '#ff4257', '#7be7f6'], 240, 7); ring(b.x, b.y, b.r * 0.5, b.r * 2.2, 0.28, '#7be7f6');
    tone(330 + Math.min(combo, 20) * 28, 90, 0.13, 'square', 0.38);
    if (b.type === 'beetle') for (const s of [-1, 1]) add('typo', b.a + s * 0.1, { d: b.d + 6, push: 150, drift: s * 0.9 });
    if (drops.length < 2 && (b.type === 'leak' || (b.type !== 'typo' && Math.random() < 0.1))) drops.push({ x: b.x, y: b.y, t: 0, seed: rnd(TAU), heart: hearts < HEARTS && Math.random() < 0.4, dead: false });
    if (own.chain && why === 'cast') { // Automation: lightning to the next one
      let to: Bug | null = null, near = own.chain === 1 ? 170 : 300;
      for (const o of bugs) { const d = Math.hypot(o.x - b.x, o.y - b.y) - o.r; if (!o.dead && d < near) { near = d; to = o; } }
      if (to) { zaps.push({ x: b.x, y: b.y, X: to.x, Y: to.y, t: 0 }); hurt(to, own.chain, 'cast'); }
    }
    hud();
  }
  function hurt(b: Bug, dmg: number, why: 'cast' | 'blast'): void {
    if (b.dead) return;
    b.hp -= dmg; b.hit = 0.1;
    if (b.type === 'boss') return hurtBoss(b, dmg);
    if (b.hp <= 0) return kill(b, why);
    tone(260, 130, 0.06, 'square', 0.2); burst(b.x, b.y, 3, [LIGHT, '#fff'], 120, 4);
  }
  function charged(n: number): void {
    const was = charge;
    charge = Math.min(CHARGE, charge + n);
    if (charge < CHARGE || was === CHARGE) return;
    tune([523, 784, 1047], 0.07);
    if (!knowsBlast && !demo) hint(touch ? 'tap' : 'click');
  }
  /** The big blast, once enough bugs are fixed. */
  function blast(): boolean {
    if (charge < CHARGE || (screen !== 'play' && !demo)) return false;
    charge = 0; if (!demo) knowsBlast = true; hint('');
    ring(0, 0, 60, Math.hypot(HW, HH) * 1.1, 0.65, '#35d3ea', 34).blast = new Set();
    flash = 0.5; glint = 0.5; bump(14); hud();
    tone(90, 900, 0.3, 'sawtooth', 0.5); tone(1200, 60, 0.7, 'triangle', 0.8, 0.2);
    return true;
  }
  /** A bug got through. */
  function crash(b: Bug): void {
    if (demo) return kill(b, 'crash');
    if (safe > 0 || screen !== 'play') return;
    hearts = Math.max(0, hearts - (b.type === 'boss' ? 2 : 1)); safe = 1.3; ouch = 0.7; combo = 0; flash = -0.6; bump(18);
    tone(220, 45, 0.4, 'sawtooth', 0.8); burst(Math.cos(b.a) * CORE, Math.sin(b.a) * CORE, 24, [RED, '#fff', '#35d3ea'], 300, 8);
    for (const o of bugs) if (o !== b && o.type !== 'boss' && o.d < 270) o.push = 260;
    hud();
    if (!hearts) finish(false);
  }

  // ---------- The boss: walks around, spits bugs, then rushes in. Hit it enough on the way and it turns back. ----------
  function bossIn(): void {
    const k = BOSS[bossStage]!, scale = k.scale * clamp(Math.min(HW, HH) / 380, 0.62, 1), hp = Math.round(k.hp * mercy());
    bossStage++;
    const b = add('boss', rnd(TAU), { stage: bossStage, scale, hp, max: hp, r: BUGS.boss.r * scale });
    bossBox.hidden = false; bannerBox.classList.remove('is-on'); bossBar(b); bump(10); growl();
  }
  const growl = (): void => { tone(70, 45, 0.9, 'sawtooth', 1); tone(74, 40, 0.9, 'square', 0.4); };
  const bossBar = (b: Bug): void => bossBox.querySelectorAll('span').forEach((s, i) => s.style.setProperty('--p', `${i + 1 < b.stage ? 0 : i + 1 > b.stage ? 100 : clamp(b.hp / b.max, 0, 1) * 100}%`));
  const orbit = (b: Bug): number => 1 / Math.hypot(Math.cos(b.a) / Math.max(200, HW - 70 * b.scale), Math.sin(b.a) / Math.max(190, HH - 105 * b.scale));
  function mode(b: Bug, m: Bug['mode']): void { b.mode = m; b.modeT = 0; }
  function hurtBoss(b: Bug, dmg: number): void {
    tone(260, 130, 0.06, 'square', 0.2); bossBar(b);
    if (b.mode === 'aim' || b.mode === 'rush') b.taken += dmg;
    if (b.mode === 'rush' && b.taken > 9) { mode(b, 'back'); say(b.x, b.y, word('blocked'), '#7be7f6', 34); tone(700, 1200, 0.1, 'sine'); }
    if (b.hp > 0) return;
    b.dead = true; stats.fixed++; combo += 3; comboT = 3; stats.streak = Math.max(stats.streak, combo);
    const pts = BUGS.boss.pts * mult();
    score += pts; say(b.x, b.y, `+${pts}`, '#7be7f6', 44); bump(20); flash = 0.4; charged(5);
    if (!calm.matches) slow = 0.25;
    for (let i = 0; i < 4; i++) burst(b.x + rnd(50, -50), b.y + rnd(50, -50), 22, [RED, LIGHT, '#fff', '#35d3ea'], 420, 12);
    ring(b.x, b.y, 30, 330, 0.5, '#ff8087', 20); tone(120, 30, 0.8, 'sawtooth', 1);
    for (const o of [...bugs]) kill(o, 'blast');
    if (bossStage < BOSS.length) { queue.push({ at: waveT + 2.3, type: 'boss', a: 0 }); banner(word('again'), [], 1.1); } else bossBox.hidden = true;
    hud();
  }
  function moveBoss(b: Bug, dt: number): void {
    const quick = 1 + (b.stage - 1) * 0.28, home = orbit(b), toHome = (to: number, speed: number): void => { b.d += (to - b.d) * Math.min(1, dt * speed); };
    b.modeT += dt; b.t = (b.t + dt) % 1;
    if (b.mode === 'in') { toHome(home, 2.6); if (b.modeT > 1.3) { mode(b, 'walk'); b.spit = 0.6; } }
    else if (b.mode === 'walk') {
      b.a += b.side * dt * 0.5 * quick; toHome(home, 4); b.spit -= dt;
      if (b.spit <= 0) {
        b.spit = 1.5 / quick; tone(180, 320, 0.12, 'square', 0.3);
        const type = b.stage > 1 && Math.random() < 0.4 ? 'wasp' : 'typo';
        for (let i = 0; i < (b.stage > 2 ? 3 : 2); i++) add(type, b.a + (i - 0.5) * 0.16, { d: b.d - 40 * b.scale });
      }
      if (b.modeT > 4.6 / quick) { mode(b, 'aim'); b.taken = 0; tone(60, 240, 0.9, 'sawtooth', 0.6); }
    } else if (b.mode === 'aim') { toHome(home + 16, 5); if (b.modeT > 1) mode(b, 'rush'); }
    else if (b.mode === 'rush') { b.d -= dt * 300 * quick * clamp(home / 320, 0.6, 1.2); if (b.d < CORE + b.r * 0.75) { crash(b); mode(b, 'back'); } }
    else { toHome(home, 3.2); if (b.modeT > 1.1) { mode(b, 'walk'); b.side *= -1; b.spit = 0.8; } }
    b.x = Math.cos(b.a) * b.d; b.y = Math.sin(b.a) * b.d; b.dir = b.a + Math.PI + (b.mode === 'walk' ? b.side * 0.5 : 0);
  }

  // ---------- One step of the game ----------
  function moveBug(b: Bug, dt: number): void {
    b.age += dt; b.hit -= dt; b.rest -= dt;
    if (b.type === 'boss') return moveBoss(b, dt);
    b.t = (b.t + dt * (b.type === 'wasp' ? 6 : b.type === 'moth' ? 2.4 : (2.2 * b.speed) / 80 + 0.4)) % 1;
    const traced = own.trace > 0 && b.d < 290;
    let speed = b.speed * (traced ? (own.trace > 1 ? 0.4 : 0.62) : 1), sway = 0;
    if (b.push > 0) { b.d += b.push * dt; b.push -= dt * 420; b.a += b.drift * dt; speed = 0; }
    b.d -= speed * dt;
    if (b.type === 'typo') sway = Math.sin(b.age * 5 + b.seed) * 7;
    if (b.type === 'wasp') sway = Math.sin(b.age * 3.4) * b.side * 86 * clamp((b.d - 90) / 200, 0, 1);
    if (b.type === 'leak') { // grows, and gets harder to stop
      const g = clamp(b.age / 9, 0, 1), max = 3 + Math.floor(g * 7);
      b.r = BUGS.leak.r + (BUGS.leak.big! - BUGS.leak.r) * g; b.hp += max - b.max; b.max = max;
      if (Math.random() < dt * 5) bits.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.9, t: 0, size: rnd(9, 4), color: '#c81c38' });
    }
    if (b.type === 'moth') { // aim at it and it slips away, unless Trace logging sees it
      if (!traced && b.rest <= 0 && b.d > 150 && b.d < edge(b.a) - 10 && Math.abs(turn(aim - b.a)) < 0.13) { b.rest = 1.7; b.dash = b.side * rnd(0.75, 0.5); b.side *= -1; }
      const go = Math.sign(b.dash) * Math.min(Math.abs(b.dash), dt * 3);
      b.a += go; b.dash -= go; b.fade += ((b.rest > 0.75 && !traced ? 0.13 : 1) - b.fade) * Math.min(1, dt * 10);
    }
    const x = Math.cos(b.a) * b.d - Math.sin(b.a) * sway, y = Math.sin(b.a) * b.d + Math.cos(b.a) * sway;
    if (b.push <= 0 && Math.hypot(x - b.x, y - b.y) > 0.01) b.dir += turn(Math.atan2(y - b.y, x - b.x) - b.dir) * Math.min(1, dt * 10);
    b.x = x; b.y = y;
    const s = shields.find((o) => o.off <= 0 && Math.abs(b.d - o.d) < b.r + 9 && Math.abs(turn(Math.atan2(y, x) - o.a)) < o.half + (b.r / o.d) * 0.6);
    if (s) { s.off = 2.6; b.push = 230; tone(700, 1200, 0.1, 'sine'); burst(x, y, 8, ['#35d3ea', '#fff'], 180, 5); hurt(b, 2, 'cast'); }
    if (!b.dead && b.d < CORE + b.r * 0.45) { crash(b); if (safe > 1.2) { b.dead = true; burst(x, y, 10, [RED, LIGHT], 200, 6); } }
  }
  function moveBolt(o: Bolt, dt: number): void {
    const px = o.x, py = o.y, lx = o.vx * dt, ly = o.vy * dt;
    o.x += lx; o.y += ly;
    if (Math.abs(o.x) > HW + 40 || Math.abs(o.y) > HH * 1.1 + 60) { o.dead = true; return; }
    for (const b of bugs) {
      if (b.dead || o.was.includes(b)) continue;
      const u = clamp(((b.x - px) * lx + (b.y - py) * ly) / (lx * lx + ly * ly), 0, 1); // the closest it came in this step
      if (Math.hypot(px + lx * u - b.x, py + ly * u - b.y) > b.r + o.r) continue;
      hurt(b, o.dmg, 'cast'); burst(o.x, o.y, 4, ['#fff', '#7be7f6'], 150, 5);
      if (o.through-- <= 0 || b.type === 'boss') { o.dead = true; return; }
      o.was.push(b);
    }
  }
  const crystal = (i: number): Point => { const a = time * 0.8 + (i / own.tests) * TAU; return [Math.cos(a) * (RING + 34), Math.sin(a) * (RING + 34)]; };
  const bolt = (x: number, y: number, a: number, speed: number, more: Partial<Bolt> = {}): void => { bolts.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 7, dmg: 1, through: 0, mini: false, was: [], dead: false, ...more }); };
  function shoot(): void {
    castT = Math.max(castT, -LONGEST) + (rapid > 0 ? FIRE * 0.55 : FIRE); glint = 0.12; // counts what's left over, so it's as fast on every screen
    // A small pull towards the closest bug in the line of fire: more for a finger than for a mouse.
    let a = aim, near = touch ? 0.13 : 0.06;
    for (const b of bugs) { const to = Math.atan2(b.y, b.x), d = Math.abs(turn(to - aim)); if (b.fade > 0.4 && d < near) { near = d; a = to; } }
    const n = 1 + own.async;
    for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.13; bolt(Math.cos(q) * 62, Math.sin(q) * 62, q, 940, { r: 8 + own.power * 4, dmg: 1 + own.power, through: [0, 1, 99][own.review]! }); }
    tone(920 + rnd(80), 300, 0.09, 'triangle', 0.28);
  }
  /** Before the first game the cat plays by himself. */
  function playDemo(dt: number): boolean {
    if (bugs.length + warns.length < 9 && Math.random() < dt * 2.4) warns.push({ a: rnd(TAU), type: pick(['typo', 'typo', 'beetle', 'wasp', 'leak', 'moth']), t: 0, dead: false });
    if (bugs.length > 7) blast();
    let to: Bug | null = null, near = 1e9;
    for (const b of bugs) { const w = b.d + Math.abs(turn(b.a - aim)) * 60; if (b.fade > 0.4 && w < near) { near = w; to = b; } }
    if (!to) return false;
    const d = turn(to.a - aim);
    aim += clamp(d, -dt * 7, dt * 7);
    return Math.abs(d) < 0.12 && to.d < 460;
  }
  function step(dt: number): void {
    time += dt; waveT += dt; safe -= dt; ouch -= dt; glint -= dt; rapid -= dt; castT -= dt;
    if ((blink -= dt) < -0.13) blink = rnd(4.5, 1.6);
    if (comboT > 0 && (comboT -= dt) <= 0) { combo = 0; hud(); }
    while (queue.length && queue[0]!.at <= waveT) { const q = queue.shift()!; if (q.type === 'boss') bossIn(); else warns.push({ a: q.a, type: q.type, t: 0, dead: false }); }
    for (const w of warns) if ((w.t += dt) > 0.55) { add(w.type, w.a); w.dead = true; }

    aim += (Number(keys.right) - Number(keys.left)) * 3.6 * dt;
    const cast = demo ? playDemo(dt) : casting || keys.cast;
    if (cast && castT <= 0) shoot();
    const side = Math.cos(aim); // the cat turns so that his staff is on the side he aims at
    face += clamp((side > 0.12 ? -1 : side < -0.12 ? 1 : Math.sign(face) || 1) - face, -dt * 14, dt * 14);

    if (own.tests && (testT -= dt) <= 0) { // Unit tests: crystals that cast by themselves
      testT = 0.85 / own.tests; testN = (testN + 1) % own.tests;
      const [x, y] = crystal(testN);
      let to: Bug | null = null, near = 420;
      for (const b of bugs) { const d = Math.hypot(b.x - x, b.y - y); if (b.fade > 0.4 && d < near) { near = d; to = b; } }
      if (to) bolt(x, y, Math.atan2(to.y - y, to.x - x), 760, { mini: true });
    }
    for (const b of [...bugs]) if (!b.dead) moveBug(b, dt);
    for (const s of shields) { s.off -= dt; s.a = turn(s.a + dt * 1.15); }
    for (const o of bolts) moveBolt(o, dt);
    for (const d of drops) { // they float to the cat by themselves
      const l = Math.hypot(d.x, d.y), v = Math.min(l, dt * 95 * Math.min(1, (d.t += dt) * 1.5));
      d.x -= (d.x / l) * v; d.y -= (d.y / l) * v;
      if (l > CORE) continue;
      d.dead = true; tune([784, 1175], 0.08);
      if (d.heart) { hearts = Math.min(HEARTS, hearts + 1); say(0, -110, word('heart'), '#ff8087', 28); } else { rapid = 5; if (!demo) say(0, -110, word('fast'), '#ffe08a', 28); }
    }
    for (const r of rings) {
      r.t += dt;
      if (r.blast) for (const b of [...bugs]) if (!b.dead && !r.blast.has(b) && Math.hypot(b.x, b.y) < reach(r)) { r.blast.add(b); hurt(b, b.type === 'boss' ? 14 : 20, 'blast'); }
    }
    drift(dt);
    bugs = bugs.filter(live); bolts = bolts.filter(live); drops = drops.filter(live); warns = warns.filter(live);
    rings = rings.filter((r) => r.t < r.len); zaps = zaps.filter((z) => (z.t += dt) < 0.2);
    if (demo) return;
    progress();
    if (screen !== 'play' || queue.length || bugs.length || warns.length) clearT = 0;
    else if ((clearT += dt) > 1) { if (wave === WAVES.length - 1) finish(true); else choose(); }
  }
  function drift(dt: number): void {
    for (const p of bits) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.4 * dt; p.vy *= 1 - 2.4 * dt; }
    for (const p of pops) { p.t += dt; p.y -= 46 * dt; }
    bits = bits.filter((p) => p.t < p.life); pops = pops.filter((p) => p.t < 0.85);
  }
  const reach = (r: Ring): number => r.r + (r.to - r.r) * (1 - (1 - Math.min(1, r.t / r.len)) ** 2.4);

  // ---------- Drawing ----------
  function blob(pts: Point[], c: CanvasRenderingContext2D): void { // a smooth closed line around the points
    const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.beginPath(); c.moveTo(...mid(pts[pts.length - 1]!, pts[0]!));
    pts.forEach((p, i) => c.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % pts.length]!)));
    c.closePath();
  }
  const shape = (pts: Point[], x = c): void => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); };
  const outline = (w: number, color = INK, x = c): void => { x.lineWidth = w; x.strokeStyle = color; x.lineJoin = 'round'; x.stroke(); };
  function heart(x: number, y: number, s: number, on: boolean, c: CanvasRenderingContext2D): void {
    c.beginPath(); c.moveTo(x, y + s);
    c.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.9, y - s * 1.3, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.9, y - s * 1.3, x + s * 1.7, y - s * 0.2, x, y + s);
    c.closePath(); c.fillStyle = on ? '#ff4257' : '#16305f'; c.fill(); outline(3, INK, c);
  }
  function gem(x: number, y: number, a: number, s: number, bright: boolean): void {
    const body: Point[] = [[0, -20], [11, -3], [7, 13], [-7, 13], [-11, -3]];
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.scale(s / 1.25, s / 1.25); // kept at the biggest size it's shown
    stamp(`gem${bright}`, -20, -32, 40, 55, (c) => {
      c.scale(1.25, 1.25);
      for (const [pts, color] of [[body, '#3b36b4'], [[[0, -20], [-11, -3], [-2, -1]], '#8fb4ff'], [[[-2, -1], [11, -3], [7, 13], [1, 13]], bright ? '#7be7f6' : '#5b57e0']] as [Point[], string][]) { shape(pts, c); c.fillStyle = color; c.fill(); }
      shape(body, c); outline(3, INK, c);
    });
    c.restore();
  }
  /** His eyes look one of 48 ways. Each is drawn once, because cutting the pupils to the shape of the eye is slow. */
  function drawEyes(shut: boolean): void {
    const way = shut ? 0 : Math.round(((turn(aim) + Math.PI) / TAU) * 48) % 48, side = face < 0 ? -1 : 1, k = CAT.scale;
    const dx = Math.cos((way / 48) * TAU - Math.PI) * side * 16, dy = Math.sin((way / 48) * TAU - Math.PI) * 13;
    c.save(); c.scale(1 / k, 1 / k);
    stamp(shut ? 'shut' : `eyes${way}/${side}`, 205 * k, 365 * k, 370 * k, 155 * k, (c) => { c.scale(k, k); paintEyes(c, shut, dx, dy); });
    c.restore();
  }
  function paintEyes(c: CanvasRenderingContext2D, shut: boolean, dx: number, dy: number): void {
    for (const e of EYES) {
      blob(e.lid, c); c.save(); c.clip(); c.fillStyle = shut ? '#22282b' : '#bde56b'; c.fillRect(200, 370, 380, 150);
      if (!shut) {
        const x = e.at[0] + dx, y = e.at[1] + dy;
        c.beginPath(); c.ellipse(x, y, ...e.r, 0, 0, TAU); c.fillStyle = '#101010'; c.fill(); outline(5, '#000', c);
        c.beginPath(); c.ellipse(x + 4, y - 26, 12, 14, 0, 0, TAU); c.fillStyle = '#fff'; c.fill();
      }
      c.restore(); blob(e.lid, c); outline(9, '#000', c);
      if (shut) { c.beginPath(); c.arc(e.at[0], e.at[1] - 8, e.r[0], 0.2, Math.PI - 0.2); c.lineCap = 'round'; outline(11, '#fff', c); }
    }
  }
  function drawCat(): void {
    const full = charge === CHARGE, beat = calm.matches ? 0 : Math.sin(time * 3) * 1.6, sad = ouch > 0 || (screen === 'end' && !won);
    glow(0, 0, 175, full ? '#35d3ea' : '#2f86d8', full ? 0.75 + (calm.matches ? 0 : Math.sin(time * 7) * 0.2) : 0.5);
    // The ring fills up with every fixed bug, and the crystal on it shows the aim.
    c.beginPath(); c.arc(0, 0, RING, 0, TAU); outline(5, '#ffffff30'); c.lineCap = 'round';
    if (charge) { c.beginPath(); c.arc(0, 0, RING, -Math.PI / 2, -Math.PI / 2 + (charge / CHARGE) * TAU); outline(full ? 8 : 6, full ? '#fff' : '#35d3ea'); }
    if (picture?.complete && picture.naturalWidth) {
      if (!catCopy) { const k = CAT.scale * S * dpr, [p, x] = canvas(CAT.w * k, CAT.h * k); x.imageSmoothingQuality = 'high'; x.drawImage(picture, 0, 0, p.width, p.height); catCopy = p; }
      c.save(); c.translate(0, beat + 86); c.rotate(ouch > 0 && !calm.matches ? Math.sin(time * 40) * 0.05 : Math.cos(aim) * 0.035); c.scale(face || 0.01, 1);
      if (sad) c.scale(1.05, 0.93);
      c.scale(CAT.scale, CAT.scale); c.translate(-CAT.foot[0], -CAT.foot[1]);
      c.drawImage(catCopy, 0, 0, CAT.w, CAT.h); drawEyes(sad || blink < 0);
      if (glint > 0 || full) glow(...CAT.gem, 190, '#7be7f6', full ? 0.55 : 0.95);
      c.restore();
    }
    // The server he stands behind. Its lights are his hearts.
    stamp(`server${sad}${hearts}`, -88, 50, 176, 56, (c) => {
      c.beginPath(); c.roundRect(-84, 54, 168, 48, 11); c.fillStyle = sad ? '#8f1026' : '#1b4a93'; c.fill(); outline(4, INK, c);
      c.beginPath(); c.roundRect(-84, 54, 168, 11, [11, 11, 0, 0]); c.fillStyle = '#5fb4ee'; c.fill(); outline(4, INK, c);
      c.beginPath(); c.roundRect(-74, 71, 148, 24, 6); c.fillStyle = '#071a40'; c.fill();
      for (let i = 0; i < HEARTS; i++) if (i || hearts !== 1) heart(-56 + i * 28, 82, 9.5, i < hearts, c);
    });
    if (hearts === 1) heart(-56, 82, 9.5 + (calm.matches ? 0 : Math.sin(time * 9) * 1.8), true, c); // the last one beats
    const x = Math.cos(aim), y = Math.sin(aim), d = RING - (glint > 0 ? 7 : 0);
    glow(x * RING, y * RING, 42, '#7be7f6', rapid > 0 ? 1 : 0.7); gem(x * d, y * d, aim, 1.25, glint > 0);
  }
  function drawBug(b: Bug): void {
    const k = BUGS[b.type], z = k.big ? b.r / k.big : b.scale, d = k.size, pic = sprite(b.type, b.t, b.type === 'beetle' && b.hp < 3);
    glow(b.x, b.y, b.r * 2.1, '#ff4257', 0.34 * b.fade);
    c.save(); c.translate(b.x, b.y);
    if (b.type === 'boss' && b.mode === 'aim') { // it shows where it will rush
      if (!calm.matches) c.translate(rnd(4, -4), rnd(4, -4));
      c.save(); c.rotate(b.a + Math.PI); c.globalAlpha = 0.25 + (calm.matches ? 0 : Math.sin(time * 24) * 0.12); c.fillStyle = '#ff4257';
      shape([[b.r * 0.8, -b.r * 0.7], [b.d - CORE, -34], [b.d - CORE, 34], [b.r * 0.8, b.r * 0.7]]); c.fill(); c.restore();
    }
    c.rotate(b.dir); c.scale(z, z); if (b.push > 0) c.scale(0.9, 1.1);
    c.globalAlpha = b.fade; c.drawImage(pic, -d, -d, d * 2, d * 2);
    if (b.hit > 0 && !calm.matches) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75 * b.fade; c.drawImage(pic, -d, -d, d * 2, d * 2); }
    c.restore();
    if (b.type === 'boss') write(BOSS[b.stage - 1]!.version, b.x - Math.cos(b.dir) * 24 * b.scale, b.y - Math.sin(b.dir) * 24 * b.scale, 30 * b.scale, '#ffe3dc', INK);
  }
  /** Letters with an edge are slow to draw, so each word is drawn once. */
  function write(text: string, x: number, y: number, size: number, color: string, edgeColor: string): void {
    const id = `${text}|${size}|${color}`, set = (c: CanvasRenderingContext2D): void => { c.font = `700 ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; };
    let w = widths.get(id);
    if (!w) { set(c); if (widths.size > 300) widths.clear(); widths.set(id, (w = c.measureText(text).width / 2 + size * 0.2 + 5)); }
    const h = size * 0.75 + 5;
    c.save(); c.translate(x, y);
    stamp(id, -w, -h, w * 2, h * 2, (c) => { set(c); c.lineWidth = 6; c.strokeStyle = edgeColor; c.strokeText(text, 0, 0); c.fillStyle = color; c.fillText(text, 0, 0); });
    c.restore();
  }
  const widths = new Map<string, number>();
  function draw(): void {
    const jolt = (): number => (shake > 0.3 ? rnd(shake, -shake) * 0.5 : 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.translate(cx + jolt(), cy + jolt()); c.scale(S, S);
    if (!calm.matches) traces.forEach((t, i) => { // light runs along the traces to the server
      const k = (time * 0.22 + i * 0.37) % 1.7, at = (1 - k) * 3, j = Math.min(2, Math.floor(at)), f = at - j;
      if (k < 1) glow(t[j]![0] + (t[j + 1]![0] - t[j]![0]) * f, t[j]![1] + (t[j + 1]![1] - t[j]![1]) * f, 13, '#7be7f6', 0.7);
    });
    const busy = screen !== 'pick' && screen !== 'end'; // the spells' things leave room for the words there
    if (own.trace && busy) { c.beginPath(); c.arc(0, 0, 290, 0, TAU); c.fillStyle = '#8fb4ff12'; c.fill(); c.setLineDash([16, 13]); c.lineDashOffset = -time * 26; outline(3, '#8fb4ff99'); c.setLineDash([]); } // a picture of it would be big, and slower to turn than this
    for (const w of warns) { const d = edge(w.a) - 6; glow(Math.cos(w.a) * d, Math.sin(w.a) * d, 70 + w.t * 60, '#ff4257', 0.9 * Math.sin(Math.min(1, w.t / 0.55) * Math.PI * 0.8)); }
    for (const r of rings) {
      const k = 1 - r.t / r.len;
      c.globalAlpha = k; c.beginPath(); c.arc(r.x, r.y, reach(r), 0, TAU); outline(r.wide * k + 1, r.color); if (r.blast) outline(5, '#fff'); c.globalAlpha = 1;
    }
    for (const b of [...bugs].sort((a, z) => z.r - a.r)) drawBug(b);
    if (busy) for (const s of shields) {
      const arc = (d: number, half: number): void => { c.beginPath(); c.arc(0, 0, d, s.a - half, s.a + half); };
      c.globalAlpha = s.off <= 0 ? 1 : clamp(1 - s.off / 2.6, 0, 1) * 0.4; c.lineCap = 'round';
      arc(s.d, s.half); outline(15); outline(9, '#35d3ea'); arc(s.d + 1, s.half * 0.8); outline(3, '#fff'); c.globalAlpha = 1;
    }
    drawCat();
    if (busy) for (let i = 0; i < own.tests; i++) { const p = crystal(i); glow(...p, 30, '#8fb4ff', 0.6); gem(...p, -Math.PI / 2, 0.82, true); }
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const o of bolts) {
      if (!o.mini && Math.hypot(o.x, o.y) < RING - 6) continue;
      const q = o.r * 3.4; // the glow; the tail is a bit longer
      c.save(); c.translate(o.x, o.y); c.rotate(Math.atan2(o.vy, o.vx));
      stamp(`bolt${o.r}${o.mini}`, -o.r * 4.6, -q, q + o.r * 4.6, q * 2, (c) => {
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        glow(0, 0, o.r * 3.4, o.mini ? '#8fb4ff' : '#35d3ea', 0.95, c);
        c.beginPath(); c.moveTo(-o.r * 4, 0); c.lineTo(0, 0); outline(o.r * 1.1, '#7be7f6aa', c);
        c.beginPath(); c.arc(0, 0, o.r * 0.62, 0, TAU); c.fillStyle = '#fff'; c.fill();
      });
      c.restore();
    }
    for (const z of zaps) {
      c.globalAlpha = Math.max(0, 1 - z.t / 0.2); c.beginPath(); c.moveTo(z.x, z.y);
      for (let i = 1; i < 5; i++) c.lineTo(z.x + ((z.X - z.x) * i) / 5 + rnd(14, -14), z.y + ((z.Y - z.y) * i) / 5 + rnd(14, -14));
      c.lineTo(z.X, z.Y); outline(9, '#35d3ea'); outline(3, '#fff');
    }
    c.globalCompositeOperation = 'source-over';
    for (const p of bits) { c.globalAlpha = 1 - (p.t / p.life) ** 2; c.fillStyle = p.color; c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
    c.globalAlpha = 1;
    for (const d of drops) {
      const y = d.y + Math.sin(d.t * 4 + d.seed) * 4;
      glow(d.x, y, 40, d.heart ? '#ff8087' : '#ffe08a', 0.8);
      if (d.heart) heart(d.x, y, 13, true, c); else { shape(([[3, -18], [-11, 3], [-2, 3], [-5, 18], [11, -5], [2, -5]] as Point[]).map(([a, b]) => [d.x + a, y + b])); c.fillStyle = '#ffd84d'; c.fill(); outline(3); }
    }
    for (const p of pops) { c.globalAlpha = clamp((0.85 - p.t) * 4, 0, 1); write(p.text, p.x, p.y, p.size / clamp(S, 0.8, 1), p.color, '#04102b'); }
    c.globalAlpha = 1; c.restore();
    if (flash && !calm.matches) { c.globalAlpha = Math.abs(flash) * 0.55; c.fillStyle = flash > 0 ? '#bff4ff' : '#ff1f3d'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    warm(); writeHud();
  }

  // ---------- Words and screens ----------
  let bannerT = 0;
  function hint(k: 'hold' | 'mouse' | 'tap' | 'click' | ''): void { if (k) hintBox.textContent = word(k); hintBox.classList.toggle('is-on', !!k); }
  function banner(text: string, types: BugType[], secs: number): void {
    bannerBox.querySelector('div')!.replaceChildren(...types.map((type) => { const [p, x] = canvas(192, 192), d = BUGS[type].size; x.scale(96 / d, 96 / d); x.translate(d, d); x.rotate(-Math.PI / 2); bugArt[type](x, 0.1); return p; }));
    bannerBox.querySelector('p')!.textContent = text; bannerBox.classList.add('is-on');
    clearTimeout(bannerT); bannerT = window.setTimeout(() => bannerBox.classList.remove('is-on'), secs * 1000);
  }
  /** The score on the page. A blast fixes many bugs at once, so it's written once a frame, by draw(). */
  let hudDue = true;
  function hud(): void { hudDue = true; }
  function writeHud(): void { if (!hudDue) return; hudDue = false; num('score', score); num('mult', mult() > 1 ? `x${mult()}` : ''); }
  const parts: string[] = [];
  function progress(): void {
    const boss = bugs.find((b) => b.type === 'boss'), todo = queue.length + warns.length + bugs.length;
    const part = wave === WAVES.length - 1 ? (bossStage - (boss ? boss.hp / boss.max : 0)) / BOSS.length : 1 - todo / Math.max(total, todo, 1);
    for (let i = 0; i < WAVES.length; i++) {
      const p = `${(i < wave ? 1 : i > wave ? 0 : clamp(part, 0, 1)) * 100}%`;
      if (parts[i] !== p) (pips.children[i] as HTMLElement).style.setProperty('--p', (parts[i] = p));
    }
  }
  function show(name: Screen): void {
    screen = root.dataset.screen = name;
    all('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== name; });
    if (name === 'play') { // a finger on the field casts and doesn't scroll, so bring all of it on screen first
      const b = root.getBoundingClientRect();
      if (b.top < 0 || b.bottom > innerHeight) root.scrollIntoView({ block: b.height > innerHeight ? 'center' : 'nearest', behavior: 'instant' });
      field.focus({ preventScroll: true });
    }
    else { letGo(); hint(''); $(`[data-for="${name}"]`).focus({ preventScroll: true }); } // the screen, not a button: the space bar may still be down
    run();
  }
  function letGo(): void { casting = false; keys.left = keys.right = keys.cast = false; }

  function begin(n: number): void {
    demo = false; won = false; wave = n; expect([...new Set([...WAVES[n]!.meet, ...WAVES[n]!.groups.map((g) => g[1])])]); waveT = clearT = ouch = combo = comboT = bossStage = 0; safe = 1; slow = 1;
    bugs = []; bolts = []; warns = []; drops = []; zaps = []; rings = []; bossBox.hidden = true;
    check = { score, charge, own: { ...own }, stats: { ...stats } };
    const w = WAVES[n]!;
    queue = w.groups.flatMap(([at, type, count, gap, from]) => {
      const a = rnd(TAU);
      return Array.from({ length: count }, (_, i) => ({ at: at + 1.1 + i * gap, type, a: from === 'arc' ? a + (i - count / 2) * 0.16 : from === 'both' ? a + (i % 2) * Math.PI + i * 0.22 : rnd(TAU) }));
    }).sort((a, b) => a.at - b.at);
    total = queue.reduce((sum, q) => sum + (q.type === 'beetle' ? 3 : 1), 0); // a beetle leaves two typos
    shields = own.guard ? Array.from({ length: own.guard + 1 }, (_, i) => ({ a: turn((i / (own.guard + 1)) * TAU), d: RING + 62, half: 0.36, off: 0 })) : [];
    all('[data-own]').forEach((el) => { const l = own[el.dataset.own as Spell]; el.hidden = !l; el.querySelector('b')!.textContent = l > 1 ? String(l) : ''; });
    hud(); progress(); show('play');
    const boss = w.meet.includes('boss');
    banner(word(`wave${n}`), w.meet, boss ? 1.5 : 1.4 + w.meet.length * 0.6); if (boss) growl();
    if (!n && !knowsAim) hint(touch ? 'hold' : 'mouse');
  }
  function fresh(): void { score = charge = tries = 0; hearts = HEARTS; own = none(); stats = { fixed: 0, streak: 0 }; bits = []; pops = []; begin(0); }
  let pickAt = 0;
  function choose(): void {
    score += 100 * (wave + 1); hud(); tune([523, 659, 784, 1047], 0.1);
    const list: string[] = (Object.keys(SPELLS) as Spell[]).filter((k) => own[k] < SPELLS[k]).map((k) => [Math.random(), k] as const).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, k]) => k);
    if (hearts <= HEARTS - 2) list[2] = 'hotfix';
    all('[data-clear]').forEach((el) => { el.hidden = el.dataset.clear !== String(wave); });
    const box = $('.bugstorm__cards');
    for (const el of all('[data-spell]')) {
      const k = el.dataset.spell!, level = k === 'hotfix' ? 1 : own[k as Spell] + 1, tag = el.querySelector('em')!;
      el.hidden = !list.includes(k); tag.hidden = level < 2; tag.querySelector('span')!.textContent = String(level);
      el.querySelectorAll<HTMLElement>('[data-level]').forEach((t) => { t.hidden = t.dataset.level !== String(level); });
    }
    list.forEach((k) => box.append($(`[data-spell="${k}"]`)));
    pickAt = performance.now(); show('pick');
  }
  function take(k: string): void {
    if (screen !== 'pick' || performance.now() - pickAt < 350) return; // a finger still casting doesn't pick by accident
    if (k === 'hotfix') hearts = Math.min(HEARTS, hearts + 2); else own[k as Spell]++;
    tries = 0; tune([659, 988], 0.08); begin(wave + 1);
  }
  function finish(win: boolean): void {
    won = win;
    if (win) { score += hearts * 200; charge = CHARGE; tune([523, 659, 784, 1047, 784, 1047, 1319], 0.13); } else tune([392, 330, 262, 196], 0.17);
    const record = score > best;
    if (record) { best = score; save({ bugStormBest: best }); }
    hud(); num('total', score); num('fixed', stats.fixed); num('streak', stats.streak); num('wave', wave + 1); bossBox.hidden = true;
    all('[data-end]').forEach((el) => { el.hidden = (el.dataset.end === 'won') !== win; });
    all('[data-best]').forEach((el) => { el.hidden = (el.dataset.best === 'new') !== record; });
    show('end');
  }
  const pause = (): void => { if (screen === 'play') show('paused'); };

  // ---------- Buttons, touch, mouse, keyboard ----------
  const soundButton = $('[data-do="sound"]');
  const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sound));
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-do], [data-spell]');
    if (!b) return;
    if (b.dataset.spell) { wakeSound(); take(b.dataset.spell); return; }
    if (b.dataset.do === 'pause') { pause(); return; }
    if (b.dataset.do === 'sound') { sound = !sound; showSound(); save({ gameSound: sound ? 'on' : 'off' }); wakeSound(); return; }
    const type = (e as PointerEvent).pointerType;
    if (type) touch = type !== 'mouse';
    wakeSound();
    if (b.dataset.do === 'play') fresh();
    if (b.dataset.do === 'resume') show('play');
    if (b.dataset.do === 'retry') { tries++; score = check.score; charge = check.charge; hearts = HEARTS; own = { ...check.own }; stats = { ...check.stats }; begin(wave); }
  });
  const spot = (e: PointerEvent): Point => { const b = field.getBoundingClientRect(); return [(e.clientX - b.left - cx) / S, (e.clientY - b.top - cy) / S]; };
  const point = (e: PointerEvent): void => { const [x, y] = spot(e); if (Math.hypot(x, y) > 24) aim = Math.atan2(y, x); };
  let finger: number | null = null;
  field.addEventListener('pointerdown', (e) => {
    if (screen !== 'play') return;
    e.preventDefault(); wakeSound(); field.focus({ preventScroll: true }); touch = e.pointerType !== 'mouse';
    if (Math.hypot(...spot(e)) < RING - 6 && blast()) return; // a second finger can press the cat while the first one casts
    finger = e.pointerId; field.setPointerCapture(e.pointerId); point(e); casting = true;
  });
  field.addEventListener('pointermove', (e) => { if (screen === 'play' && (finger === e.pointerId || (finger === null && e.pointerType === 'mouse'))) point(e); });
  for (const type of ['pointerup', 'pointercancel'] as const) field.addEventListener(type, (e) => { if (e.pointerId === finger) { finger = null; casting = false; learned(); } });
  field.addEventListener('contextmenu', (e) => e.preventDefault());
  function learned(): void { if (!knowsAim) { knowsAim = true; hint(''); } }
  const KEYS: Record<string, keyof typeof keys> = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'cast' };
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const stop = e.key === 'Escape' || e.key.toLowerCase() === 'p', k = KEYS[e.key];
    if (screen === 'play' && e.target === field) {
      if (k) { keys[k] = true; e.preventDefault(); if (k === 'cast') learned(); } else if (e.key === 'Enter') blast(); else if (stop) pause();
    } else if (screen === 'paused' && stop) show('play');
    else if (screen === 'pick' && /^[123]$/.test(e.key)) all('[data-spell]:not([hidden])')[Number(e.key) - 1]?.click();
  });
  root.addEventListener('keyup', (e) => { const k = KEYS[e.key]; if (k) keys[k] = false; });
  // Settings, a link or another window: the game waits.
  root.addEventListener('focusout', (e) => { if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) pause(); });
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---------- The loop: only on screen, and not while the game is paused ----------
  const still = (): boolean => screen === 'paused' || (screen === 'start' && calm.matches);
  function run(): void {
    if (still()) draw();
    if (!raf && visible && !still()) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now: number): void {
    raf = 0;
    const el = clamp((now - last) / 1000, 0, 0.1);
    last = now; slow += (1 - slow) * Math.min(1, el * 1.6);
    if (screen === 'start' || screen === 'play') {
      const n = Math.ceil((el * slow) / LONGEST), dt = (el * slow) / n;
      for (let i = 0; i < n; i++) step(dt);
    } else {
      time += el; ouch -= el; blink = (blink - el) < -0.13 ? rnd(4.5, 1.6) : blink - el; drift(el);
      if (screen === 'end' && won && !calm.matches && Math.random() < el * 5) burst(rnd(HW, -HW), rnd(HH, -HH), 22, ['#35d3ea', '#fff', '#ffd84d', '#8fb4ff'], 320, 9);
    }
    shake *= 1 - Math.min(1, el * 7); flash = Math.abs(flash) < 0.02 ? 0 : flash * (1 - Math.min(1, el * 5));
    draw();
    if (visible && !still() && !raf) raf = requestAnimationFrame(tick);
  }

  games.set(root, {
    get state() { return { screen, wave, score, hearts, charge, aim, S, center: [cx, cy] as Point, bugs, own }; },
    step(n) { for (let i = 0; i < n && (screen === 'play' || demo); i++) step(DT); },
  });
  num('score', 0); showSound(); soundButton.hidden = false; $('.bugstorm__go--play').hidden = false;
  root.classList.add('is-live');
  new ResizeObserver(resize).observe(root);
  picture?.addEventListener('load', () => { catCopy = null; draw(); });
  document.fonts.ready.then(() => { stamps.clear(); widths.clear(); draw(); }, () => { /* the fallback font is fine */ });
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1]!.isIntersecting; if (visible) run(); else { cancelAnimationFrame(raf); raf = 0; pause(); } }).observe(root);
}
