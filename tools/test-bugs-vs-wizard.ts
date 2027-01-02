// Plays Bugs vs. Wizard: its rules, its controls and whole games, won and lost. The page is the game's own markup.
// Run with `npm test`.
import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { openPage, type Page, type PageOptions } from './testing/browser.ts';
import { render } from './testing/render.ts';

const STORE = 'site', LANES = 5, TILES = 7;
const WIDE = { '.bvw__board': [250, 90, 740, 400], '.bvw__cat': [0, 90, 250, 400], '.bvw__meter': [10, 530, 200, 30] } as const;
const TALL = { '.bvw__board': [10, 60, 340, 480], '.bvw__cat': [0, 540, 360, 90], '.bvw__meter': [10, 650, 200, 30] } as const;

let markup = '', page: Page;
before(async () => {
  [markup] = await render({ 'components/reusable/BugsVsWizard.astro': { props: { cat: '/cat.webp', store: STORE, links: { wall: '/blog/a/', test: '/blog/b/' } } } });
});
afterEach(() => page.close());

async function open(options: PageOptions = {}) {
  page = openPage(`<html><body>${markup}</body></html>`, { boxes: WIDE, ...options });
  const { mount } = await import('../src/components/reusable/bugs-vs-wizard/game.ts');
  const game = mount(page.find('.bvw')), screen = (): string | undefined => [...page.document.querySelectorAll<HTMLElement>('.bvw__screen')].find((s) => !s.hidden)?.dataset.screen;
  return { game, screen, says: () => page.find('.bvw__say').textContent };
}
type Game = Awaited<ReturnType<typeof open>>['game'];
/** Starts a game and empties the board, so a test can put down just the bugs it's about. */
async function openEmpty(options: PageOptions = {}) {
  const opened = await open(options);
  page.click('[data-do="play"]');
  Object.assign(opened.game.state, { queue: [], meets: [], rest: -999 });
  return opened;
}
const KINDS = { typo: 2, null: 1, leak: 4, ghost: 3, merge: 4, half: 1, boss: 120 };
function put(game: Game, k: keyof typeof KINDS, l: number, d: number) {
  const bug = { k, l, d, hp: KINDS[k], max: KINDS[k], t: 0, flash: 0, see: 1, bite: 0, nib: 0, eta: 3, v: 0 };
  game.state.bugs.push(bug);
  return bug as typeof bug & { dead?: boolean };
}
/** Presses the board at a place on a lane, and lets go. */
function press(game: Game, l: number, d: number): void {
  const [clientX, clientY] = game.at(l, d), at = { clientX, clientY, pointerId: 1, pointerType: 'mouse', button: 0 };
  page.fire(page.find('.bvw__cv'), 'pointerdown', at);
  page.fire(page.find('.bvw__cv'), 'pointerup', at);
}
/** Puts a guardrail on a tile with the keyboard: its number, then the arrows, then Enter. */
function guard(game: Game, nth: number, l: number, d: number): void {
  Object.assign(game.state, { wave: 4, tokens: 1, first: false });
  page.key('.bvw__cv', String(nth));
  for (const [key, n] of [['ArrowUp', LANES], ['ArrowLeft', TILES], ['ArrowDown', l], ['ArrowRight', d]] as const) for (let i = 0; i < n; i++) page.key('.bvw__cv', key);
  page.key('.bvw__cv', 'Enter');
}

test('the title plays a little show, and Play starts the first wave', async () => {
  const { game, screen, says } = await open();
  assert.equal(screen(), 'title');
  assert.equal(page.find('[data-do="play"]').hidden, false);
  page.play(5);
  assert.equal(game.state.servers.join(), '2,2,2,2,2', 'the show never costs a server');
  page.click('[data-do="play"]');
  assert.deepEqual([screen(), game.mode, game.state.wave, says()], [undefined, 'play', 0, 'Tap the bugs!']);
  page.play(1);
  assert.match(page.find('.bvw__meet').textContent, /^\s*Typo/, 'a new kind of bug is introduced');
  assert.equal(page.pen('.bvw__cv').open, 0, 'every save() of the picture has its restore()');
});

test('a spell hits the bug you press, and bugs earn a guardrail', async () => {
  const { game } = await openEmpty();
  for (let i = 1; i <= 5; i++) {
    const bug = put(game, 'typo', 2, 5);
    for (let hits = 0; hits < 2; hits++) { press(game, bug.l, bug.d); page.play(0.5); }
    assert.ok(bug.dead, 'two spells fix a typo');
    page.play(0.6); // its light flies to the meter
    assert.equal(game.state.pips, i % 5);
  }
  assert.deepEqual([game.state.kills, game.state.tokens], [5, 1]);
  assert.equal(page.find('.bvw__tokens').hidden, false);
  assert.equal(page.document.querySelector<HTMLElement>('[data-k="wall"]')!.dataset.state, 'ready');
});

test('holding the mouse keeps casting; a right click does nothing', async () => {
  const { game } = await openEmpty(), cv = page.find('.bvw__cv');
  const boss = put(game, 'boss', 2, 5), [clientX, clientY] = game.at(2, 5), at = { clientX, clientY, pointerId: 1, pointerType: 'mouse' };
  page.fire(cv, 'pointerdown', { ...at, button: 2 }); page.play(1);
  assert.equal(boss.hp, 120);
  page.fire(cv, 'pointerdown', { ...at, button: 0 }); page.play(1.5);
  const held = 120 - boss.hp;
  assert.ok(held >= 4, `${held} hits`);
  page.fire(cv, 'pointerup', at); page.play(0.4);
  const after = boss.hp; page.play(1);
  assert.equal(boss.hp, after);
});

test('a build check blocks a walking bug until it is bitten through; a null pointer flies over', async () => {
  const { game } = await openEmpty();
  guard(game, 1, 2, 3);
  assert.deepEqual([...game.state.rails.values()].map((r) => [r.k, r.l, r.d]), [['wall', 2, 3]]);
  const typo = put(game, 'typo', 2, 5), fly = put(game, 'null', 2, 5);
  page.play(4);
  assert.ok(typo.d > 3.5 && fly.d < 3, `typo at ${typo.d}, null pointer at ${fly.d}`);
  game.state.bugs = [typo]; typo.hp = 99; page.play(9);
  assert.equal(game.state.rails.size, 0, 'ten bites break it');
});

test('tests shoot down their lane, AI rules zap what is near, and the trace log slows bugs down', async () => {
  const { game } = await openEmpty();
  guard(game, 2, 0, 0); guard(game, 3, 4, 2);
  const shot = put(game, 'leak', 0, 6), zapped = put(game, 'leak', 4, 4), free = put(game, 'typo', 2, 6);
  page.play(4);
  assert.ok(shot.hp < shot.max - 1 && zapped.hp < zapped.max - 0.5, `${shot.hp} and ${zapped.hp} left`);
  assert.equal(free.hp, 2, 'the lane in between is not covered');
  game.state.bugs = [];
  const fast = put(game, 'typo', 2, 6);
  page.play(2);
  const far = 6 - fast.d;
  game.state.bugs = [];
  guard(game, 4, 1, 1);
  const slow = put(game, 'typo', 2, 6);
  page.play(2);
  assert.ok(Math.abs((6 - slow.d) / far - 0.5) < 0.05, 'half as fast, also one lane over');
});

test('a human sign-off clears one lane, and only that one', async () => {
  const { game } = await openEmpty();
  const here = [put(game, 'typo', 3, 2), put(game, 'merge', 3, 5)], there = put(game, 'typo', 1, 5);
  guard(game, 5, 3, 0);
  page.play(0.5);
  assert.ok(here.every((b) => b.dead) && !there.dead);
  assert.equal(game.state.tokens, 0);
  assert.equal(game.state.rails.size, 0, 'it is used up');
});

test('a merge conflict splits in two', async () => {
  const { game } = await openEmpty(), merge = put(game, 'merge', 2, 5);
  merge.hp = 1; press(game, 2, 5); page.play(1);
  assert.ok(merge.dead);
  assert.deepEqual(game.state.bugs.map((b) => [b.k, Math.round(b.l)]), [['half', 1], ['half', 3]]);
});

test('a guardrail is only placed where it can go', async () => {
  const { game, says } = await openEmpty();
  page.key('.bvw__cv', '1');
  assert.deepEqual([game.state.sel, says()], [null, 'Zap more bugs first!']);
  game.state.tokens = 2;
  page.key('.bvw__cv', '2');
  assert.equal(game.state.sel, null, 'not unlocked in the first wave');
  // Dragged from the tray onto a lane.
  const card = page.find('.bvw__rail[data-k="wall"]'), [clientX, clientY] = game.at(1, 2.5), from = { clientX: 300, clientY: 560, pointerId: 1, pointerType: 'touch', button: 0 };
  page.fire(card, 'pointerdown', from);
  page.fire(card, 'pointermove', { ...from, clientX, clientY }); page.play(0.2);
  page.fire(card, 'pointerup', { ...from, clientX, clientY });
  assert.ok(game.state.rails.has(12));
  // Dropped next to the board: kept for later.
  page.fire(card, 'pointerdown', from);
  page.fire(card, 'pointermove', { ...from, clientX: 5, clientY: 5 });
  page.fire(card, 'pointerup', { ...from, clientX: 5, clientY: 5 });
  assert.deepEqual([game.state.tokens, game.state.sel, game.state.rails.size], [1, null, 1]);
  // Pressed, then a tile that is taken.
  page.click('.bvw__rail[data-k="wall"]');
  assert.equal(game.state.sel, 'wall');
  press(game, 1, 2.5);
  assert.deepEqual([game.state.tokens, says()], [1, 'That tile is taken.']);
  page.key('.bvw__cv', 'Escape');
  assert.equal(game.state.sel, null);
});

test('the first bug that gets in costs the backup, the second one the game; then the wave can be tried again', async () => {
  const { game, screen, says } = await openEmpty();
  const first = put(game, 'typo', 2, 0), behind = put(game, 'typo', 2, 4), other = put(game, 'typo', 0, 5);
  page.play(1.5);
  assert.ok(first.dead && behind.dead && !other.dead, 'the backup clears its own lane');
  assert.deepEqual([game.state.servers.join(), says()], ['2,2,1,2,2', 'Backup used!']);
  put(game, 'typo', 2, 0);
  page.play(2.5);
  assert.deepEqual([game.mode, screen(), game.state.servers[2]], ['lost', 'lost', 0]);
  assert.match(page.find('[data-screen="lost"]').textContent, /Wave 1 of 5/);
  page.play(2);
  assert.equal(page.busy, false, 'nothing keeps running once the game is over');
  page.click('[data-do="retry"]');
  assert.deepEqual([game.mode, screen(), game.state.servers.join(), game.state.tokens, game.state.bugs.length], ['play', undefined, '2,2,2,2,2', 1, 0]);
});

test('left alone, a game is lost', async () => {
  const { game } = await open();
  page.click('[data-do="play"]');
  page.play(60);
  assert.equal(game.mode, 'lost');
});

test('a good player wins all five waves, boss included', async () => {
  const { game, screen } = await open({ seed: 7 });
  page.click('[data-do="play"]');
  const met = new Set<string>();
  page.play(400, () => {
    if (game.mode !== 'play') return;
    game.demo(1 / 60, 3);
    for (const b of game.state.bugs) met.add(b.k);
  });
  assert.deepEqual([game.mode, screen(), game.state.wave], ['won', 'won', 4]);
  assert.deepEqual([...met].sort(), Object.keys(KINDS).sort(), 'every kind of bug came by');
  const safe = game.state.servers.filter((s) => s === 2).length;
  assert.equal(page.find('[data-safe="all"]').hidden, safe < LANES);
  assert.equal(page.find('[data-screen="won"] [data-n="kills"]').textContent, String(game.state.kills));
  assert.equal(page.pen('.bvw__cv').open, 0);
});

test('the game pauses by itself when it leaves the screen, and waits', async () => {
  const { game, screen } = await openEmpty(), bug = put(game, 'typo', 2, 6);
  page.see(false);
  assert.equal(screen(), 'pause');
  page.play(0.1);
  const at = bug.d; page.play(2);
  assert.equal(bug.d, at);
  page.see(true); page.play(1);
  assert.equal(bug.d, at, 'it only goes on when asked');
  page.click('[data-do="resume"]'); page.play(1);
  assert.ok(bug.d < at);
  page.key('.bvw__cv', 'p');
  assert.equal(screen(), 'pause');
  page.key('.bvw__cv', 'p');
  assert.equal(screen(), undefined);
  page.click('.bvw__pause');
  assert.equal(screen(), 'pause');
});

test('the sound button is remembered, next to what else the site saved', async () => {
  const { game } = await open({ saved: { [STORE]: '{"size":20}' } }), button = page.find('.bvw__sound');
  page.click('[data-do="play"]');
  put(game, 'typo', 2, 5); press(game, 2, 5); page.play(0.5);
  assert.ok(page.tones.length > 0);
  page.click('.bvw__sound');
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.deepEqual(page.saved(STORE), { size: 20, gameSound: 'off' });
  const before = page.tones.length;
  press(game, 2, 5); page.play(0.5);
  assert.equal(page.tones.length, before);
  page.click('.bvw__sound');
  assert.deepEqual(page.saved(STORE), { size: 20 });
});

test('a private window that saves nothing still plays', async () => {
  const { game } = await open();
  page.storage.full = true;
  page.click('.bvw__sound'); page.click('[data-do="play"]'); page.play(1);
  assert.equal(game.mode, 'play');
});

test('on a phone the lanes run down, and the arrows follow', async () => {
  const { game } = await openEmpty({ boxes: TALL, width: 360, height: 680 });
  const [x0, far] = game.at(0, 6), [x4, near] = game.at(4, 0);
  assert.ok(far < near && x0 < x4);
  guard(game, 1, 2, 3); // up and down now change the tile, not the lane: this ends elsewhere, but on the board
  assert.equal(game.state.rails.size, 1);
  const [rail] = game.state.rails.values();
  assert.ok(rail!.l >= 0 && rail!.l < LANES && rail!.d >= 0 && rail!.d < TILES);
  game.state.fx.push({ k: 'wave', l: 1, d: 0, r: 1, t: 0, life: 0.6 }, { k: 'stamp', l: 1, d: 0, r: 1, t: 0, life: 1 });
  page.play(1.2);
  assert.equal(page.pen('.bvw__cv').open, 0);
});

test('with reduced motion the title stands still', async () => {
  const { game } = await open({ media: ['(prefers-reduced-motion: reduce)'] });
  assert.equal(page.busy, false);
  page.click('[data-do="play"]'); page.play(1);
  assert.ok(page.busy && game.mode === 'play');
});
