// A small pretend browser for the tests of scripts that run on a page: linkedom's document, plus the parts it doesn't
// have (sizes, canvas, animation frames, sound, saved settings). Time only moves when a test says so, and chance is the
// same in every run, so a test can play a whole game in a second and always gets the same one.
// It is stricter than a real browser where that finds mistakes: a canvas refuses a number that isn't one, which a real
// one skips without a word. What needs real pixels or a real layout can't be tested here.
import { parseHTML } from 'linkedom';

type Box = readonly [x: number, y: number, width: number, height: number];
export interface PageOptions {
  /** Where things are on the page, by selector. The first one that fits counts; anything else fills the window. */
  boxes?: Record<string, Box>;
  width?: number;
  height?: number;
  url?: string;
  /** What the visitor saved before. */
  saved?: Record<string, string>;
  /** Media queries that are true, such as '(prefers-reduced-motion: reduce)'. */
  media?: string[];
  seed?: number;
  /** What else this page's browser has or says, by global name: { navigator: { onLine: false } }. */
  more?: Record<string, unknown>;
}

const RealEvent = globalThis.Event;
/** The open page's media queries that are true. */
let mediaNow: string[] = [];
const real = { setTimeout, clearTimeout, random: Math.random, now: performance.now.bind(performance) };
const give = (name: string, value: unknown): void => { Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); };

// ---------- canvas ----------
const METHODS = ('save restore translate rotate scale setTransform beginPath closePath moveTo lineTo arc ellipse rect roundRect quadraticCurveTo '
  + 'bezierCurveTo fill stroke clip fillRect clearRect fillText strokeText drawImage setLineDash').split(' ');
const SETTINGS = ('fillStyle strokeStyle lineWidth lineCap lineJoin lineDashOffset globalAlpha globalCompositeOperation font textAlign textBaseline '
  + 'imageSmoothingQuality').split(' ');
/** Which of a method's numbers are sizes: a real canvas throws when one is negative. */
const SIZES: Record<string, number[]> = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] };
export class Pen {
  /** Everything drawn, by method: pen.calls.fillText. */
  calls: Record<string, number> = {};
  words: string[] = [];
  /** save() without its restore(): has to be back at 0 once a picture is done. */
  open = 0;
  [name: string]: unknown;
  constructor() {
    for (const m of METHODS) this[m] = (...args: unknown[]) => this.did(m, args);
    this.measureText = (text: string) => ({ width: text.length * 10 });
    for (const m of ['createLinearGradient', 'createRadialGradient']) this[m] = (...args: number[]) => {
      this.did(m, args);
      return { addColorStop(at: number) { if (!(at >= 0 && at <= 1)) throw new RangeError(`A colour at ${at}`); } };
    };
    Object.assign(this, { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1 });
    return new Proxy(this, {
      get: (pen, name) => { if (!(name in pen)) throw new TypeError(`A canvas has no ${String(name)}`); return Reflect.get(pen, name); },
      set: (pen, name, value) => {
        if (SETTINGS.includes(String(name))) { if (value === undefined || Number.isNaN(value)) throw new TypeError(`${String(name)} = ${value}`); }
        else if (!['open', 'calls', 'words'].includes(String(name))) throw new TypeError(`A canvas has no ${String(name)}`);
        return Reflect.set(pen, name, value);
      },
    });
  }
  private did(name: string, args: unknown[]): void {
    for (const a of args) if (a === undefined || (typeof a === 'number' && !Number.isFinite(a))) throw new TypeError(`${name}(${args.join(', ')})`);
    for (const i of SIZES[name] ?? []) if ((args[i] as number) < 0) throw new RangeError(`${name} with a size of ${args[i]}`);
    if (name === 'drawImage' && !(args[0] as HTMLCanvasElement).width) throw new Error('drawImage of an empty picture');
    if (name === 'fillText') this.words.push(String(args[0]));
    if (name === 'save') this.open++;
    if (name === 'restore' && --this.open < 0) throw new Error('restore() without save()');
    this.calls[name] = (this.calls[name] ?? 0) + 1;
  }
}

// ---------- sound ----------
/** Like the real ones, the ramp refuses 0 and below. */
const dial = () => ({ value: 1, setValueAtTime() {}, exponentialRampToValueAtTime(v: number) { if (!(v > 0)) throw new RangeError(`A ramp to ${v}`); } });

/** Opens a page in the pretend browser. One is open at a time: the next one replaces it. */
export function openPage(html: string, options: PageOptions = {}) {
  const { boxes = {}, width = 1000, height = 600, url = 'https://example.com/', saved = {}, media = [], seed = 1, more = {} } = options;
  const dom = parseHTML(html), { document } = dom;
  let clock = 0, chance = seed, id = 0;
  mediaNow = media;
  const frames = new Map<number, (now: number) => void>(), timers = new Map<number, { at: number; run: () => void; every?: number }>();
  const watching: { look: (entries: unknown[]) => void; el: Element; kind: 'size' | 'seen' }[] = [];
  const tones: number[] = [], went: string[] = [];
  const store = new Map(Object.entries(saved));
  const storage = {
    full: false, // true: the browser refuses to save, as in private mode
    get length() { return store.size; },
    key: (i: number) => [...store.keys()][i] ?? null,
    getItem: (k: string) => store.get(k) ?? null,
    setItem(k: string, v: string) { if (storage.full) throw new Error('QuotaExceededError'); store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
  };

  // What linkedom's elements lack.
  const boxOf = (el: Element): Box => Object.entries(boxes).find(([s]) => el.matches(s))?.[1] ?? [0, 0, width, height];
  const extend = (proto: object, parts: PropertyDescriptorMap): void => { Object.defineProperties(proto, Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { ...v, configurable: true }]))); };
  const pens = new WeakMap<Element, Pen>();
  const number = (name: string, or: number): PropertyDescriptor => ({
    get(this: Element) { return Number(this.getAttribute(name) ?? or); },
    set(this: Element, v: number) { this.setAttribute(name, String(Math.trunc(v))); },
  });
  let focused: Element | null = null;
  extend(dom.HTMLElement.prototype, {
    clientWidth: { get(this: Element) { return boxOf(this)[2]; } },
    clientHeight: { get(this: Element) { return boxOf(this)[3]; } },
    getBoundingClientRect: { value(this: Element) { const [x, y, w, h] = boxOf(this); return { left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }; } },
    focus: { value(this: Element) { focused = this; } },
    scrollIntoView: { value() {} }, setPointerCapture: { value() {} }, animate: { value() {} },
  });
  const address = new URL(url);
  Object.defineProperty(address, 'href', { get: () => address.toString(), set: (to: string) => { went.push(to); } }); // going elsewhere ends the page: only noted
  extend(dom.HTMLElement.prototype, { showModal: { value(this: Element) { this.setAttribute('open', ''); } } });
  extend(dom.HTMLCanvasElement.prototype, {
    width: number('width', 300), height: number('height', 150),
    getContext: { value(this: Element, kind: string) { if (kind !== '2d') return null; if (!pens.has(this)) pens.set(this, new Pen()); return pens.get(this); } },
  });
  extend(dom.HTMLInputElement.prototype, {
    checked: { get(this: Element) { return this.hasAttribute('checked'); }, set(this: Element, on: boolean) { this.toggleAttribute('checked', on); } },
  });
  extend(dom.HTMLSelectElement.prototype, {
    value: { get(this: Element) { return this.getAttribute('data-value') ?? this.querySelector('option')?.getAttribute('value'); }, set(this: Element, v: string) { this.setAttribute('data-value', v); } },
  });

  class Observer {
    look: (entries: unknown[]) => void;
    kind: 'size' | 'seen';
    constructor(look: (entries: unknown[]) => void, kind: 'size' | 'seen') { this.look = look; this.kind = kind; }
    observe(el: Element): void { watching.push({ look: this.look, el, kind: this.kind }); }
    disconnect(): void {}
  }
  const loose = new EventTarget();
  const fakes: Record<string, unknown> = {
    document, window: globalThis, Event: dom.Event, CustomEvent: dom.CustomEvent,
    addEventListener: loose.addEventListener.bind(loose), removeEventListener: loose.removeEventListener.bind(loose),
    location: address, localStorage: storage, innerWidth: width, innerHeight: height, devicePixelRatio: 2,
    matchMedia: (q: string) => ({ get matches() { return mediaNow.includes(q); } }), // asked once, it keeps up, like the real one
    getComputedStyle: () => ({ fontFamily: 'serif' }),
    CSS: { escape: (s: string) => s.replace(/[^\w-]/g, '\\$&') },
    Path2D: class { constructor(d: string) { if (/NaN|undefined/.test(d)) throw new TypeError(d); } },
    Image: class { // arrives a moment after it's asked for
      naturalWidth = 0; naturalHeight = 0; width = 0; onload?: () => void;
      set src(_: string) { timers.set(++id, { at: clock + 50, run: () => { this.naturalWidth = this.width = 640; this.naturalHeight = 753; this.onload?.(); } }); }
    },
    ResizeObserver: class extends Observer { constructor(look: (e: unknown[]) => void) { super(look, 'size'); } },
    IntersectionObserver: class extends Observer { constructor(look: (e: unknown[]) => void) { super(look, 'seen'); } },
    AudioContext: class {
      currentTime = 0; state = 'running'; destination = {};
      async resume(): Promise<void> {}
      createGain() { return { gain: dial(), connect: (to: unknown) => to }; }
      createOscillator() { return { type: 'sine', frequency: { ...dial(), setValueAtTime: (hz: number) => { tones.push(hz); } }, connect: (to: unknown) => to, start() {}, stop() {} }; }
    },
    requestAnimationFrame: (run: (now: number) => void) => { frames.set(++id, run); return id; },
    cancelAnimationFrame: (n: number) => { frames.delete(n); },
    setTimeout: (run: () => void, wait = 0) => { timers.set(++id, { at: clock + wait, run }); return id; },
    setInterval: (run: () => void, every: number) => { timers.set(++id, { at: clock + every, run, every }); return id; },
    clearTimeout: (n: number) => { timers.delete(n); },
  };
  for (const [name, value] of Object.entries({ ...fakes, ...more })) give(name, value);
  Object.defineProperty(document, 'hidden', { value: false, writable: true, configurable: true });
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true });
  Math.random = () => { // the same "random" numbers every time (mulberry32)
    let t = (chance += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  performance.now = () => clock;

  const find = (s: string): HTMLElement => { const el = document.querySelector<HTMLElement>(s); if (!el) throw new Error(`Nothing on the page fits ${s}`); return el; };
  const fire = (to: EventTarget, type: string, details: Record<string, unknown> = {}): Event => {
    const e = new dom.Event(type, { bubbles: true, cancelable: true });
    for (const [k, v] of Object.entries(details)) Object.defineProperty(e, k, { value: v });
    to.dispatchEvent(e);
    return e;
  };
  return {
    document, storage, tones, find, fire,
    /** The addresses a script sent the visitor to. */
    went,
    get focused() { return focused; },
    /** What the scripts saved under a name, read back. */
    saved: (key: string): Record<string, unknown> => JSON.parse(store.get(key) ?? '{}') as Record<string, unknown>,
    pen: (s: string): Pen => (find(s) as HTMLCanvasElement).getContext('2d') as unknown as Pen,
    click: (s: string, details = {}): Event => fire(find(s), 'click', details),
    key: (to: string, key: string, type = 'keydown'): Event => fire(find(to), type, { key }),
    /** An event on the window itself. */
    fireWindow: (type: string, details: Record<string, unknown> = {}): void => { loose.dispatchEvent(Object.assign(new RealEvent(type), details)); },
    /** The part comes on screen or leaves it. */
    see: (on: boolean): void => { for (const w of watching) if (w.kind === 'seen') w.look([{ isIntersecting: on, target: w.el }]); },
    resize: (): void => { for (const w of watching) if (w.kind === 'size') w.look([{ target: w.el }]); },
    /** Lets time pass, one screen refresh after another. */
    play(seconds: number, each?: () => void): void {
      for (const end = clock + seconds * 1000; clock < end - 1e-6; ) {
        clock += 1000 / 60;
        for (const [n, t] of [...timers]) if (t.at <= clock && timers.has(n)) { if (t.every) t.at += t.every; else timers.delete(n); t.run(); }
        each?.();
        const now = [...frames.values()];
        frames.clear();
        for (const run of now) run(clock);
      }
    },
    /** Is anything still waiting for the next screen refresh? */
    get busy() { return frames.size > 0; },
    /** Gives Node its own clock and chance back. */
    close(): void { give('setTimeout', real.setTimeout); give('clearTimeout', real.clearTimeout); Math.random = real.random; performance.now = real.now; },
  };
}
export type Page = ReturnType<typeof openPage>;
