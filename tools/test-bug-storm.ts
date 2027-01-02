// Plays Bug storm: its rules, its controls and whole games, won and lost. The page is the game's own markup.
// Run with `npm test`.
import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { openPage, type Page, type PageOptions } from './testing/browser.ts';
import { render } from './testing/render.ts';
import { BUGS, CHARGE, HEARTS, SPELLS, WAVES, type Spell } from '../src/components/reusable/bug-storm/data.ts';

const STORE = 'site', FIELD = '.bugstorm__field';
let markup = '', page: Page;
before(async () => {
  [markup] = await render({ 'components/reusable/BugStorm.astro': { props: { store: STORE, back: { href: '/', label: 'Back' } }, slots: { wizard: '<img src="/cat.webp" alt="">' } } });
});
afterEach(() => page.close());

async function open(options: PageOptions = {}) {
  page = openPage(`<html><body><button id="elsewhere"></button>${markup}</body></html>`, options);
  const { games, startGame } = await import('../src/components/reusable/bug-storm/game.ts');
  const root = page.find('.bugstorm'), cat = page.find('.bugstorm__cat img');
  Object.defineProperties(cat, { complete: { value: true }, naturalWidth: { value: 640 }, width: { value: 640 } });
  startGame(root);
  page.resize(); page.see(true);
  return games.get(root)!;
}
type Game = Awaited<ReturnType<typeof open>>;
const shown = (): string | undefined => [...page.document.querySelectorAll<HTMLElement>('[data-for]')].find((s) => !s.hidden)?.dataset.for;
const spells = (): string[] => [...page.document.querySelectorAll<HTMLElement>('[data-spell]:not([hidden])')].map((b) => b.dataset.spell!);
/** Where a spot of the field is on the page, for the mouse. */
function mouse(game: Game, type: string, x: number, y: number, more: Record<string, unknown> = {}): void {
  const { center, S } = game.state;
  page.fire(page.find(FIELD), type, { clientX: center[0] + x * S, clientY: center[1] + y * S, pointerId: 1, pointerType: 'mouse', ...more });
}
/** Plays as somebody good would: aims at the closest bug, and uses the blast when it's ready. */
function playWell(game: Game): void {
  const { bugs, charge, hearts } = game.state;
  if (charge === CHARGE && (bugs.length > 5 || hearts < 3)) page.key(FIELD, 'Enter');
  const next = bugs.filter((b) => b.fade > 0.4).sort((a, b) => a.d / a.speed - b.d / b.speed)[0];
  if (next) mouse(game, 'pointermove', next.x, next.y);
}
/** Opens the page and presses Play. */
async function start(options: PageOptions = {}): Promise<Game> {
  const game = await open(options);
  page.click('[data-do="play"]');
  page.play(0.1);
  return game;
}
/** Every bug of the wave gone as soon as it comes, without a shot. */
function clearWave(game: Game): void {
  for (let t = 0; game.state.screen === 'play' && t < 60; t++) page.play(1, () => { for (const b of game.state.bugs) b.dead = true; });
}

test('the cat plays by himself until Play is pressed', async () => {
  const game = await open();
  page.play(12);
  assert.deepEqual([game.state.screen, game.state.hearts], ['start', HEARTS], 'the show costs no hearts');
  assert.ok(game.state.bugs.length > 0);
  page.click('[data-do="play"]');
  assert.deepEqual([game.state.screen, game.state.wave, game.state.score, game.state.bugs.length], ['play', 0, 0, 0]);
  assert.equal(page.find('.bugstorm__banner p').textContent, 'Typos');
  assert.equal(page.find('.bugstorm__hint').textContent, 'Hold the mouse to cast');
  assert.equal(page.focused, page.find(FIELD));
  page.play(1);
  assert.equal(page.pen(FIELD).open, 0, 'every save() of the picture has its restore()');
});

test('the mouse aims and casts, and a fixed bug scores', async () => {
  const game = await start();
  page.play(3);
  const bug = game.state.bugs[0]!;
  mouse(game, 'pointerdown', bug.x, bug.y);
  page.play(1.5, () => { if (!bug.dead) mouse(game, 'pointermove', bug.x, bug.y); });
  mouse(game, 'pointerup', 0, 0);
  assert.ok(bug.dead);
  assert.ok(game.state.score >= BUGS.typo.pts && game.state.charge >= 1);
  assert.equal(page.find('[data-n="score"]').textContent, String(game.state.score));
});

test('the keys aim and cast too', async () => {
  const game = await start(), aim = game.state.aim;
  page.key(FIELD, 'ArrowRight'); page.play(0.5); page.key(FIELD, 'ArrowRight', 'keyup');
  assert.ok(Math.abs(game.state.aim - aim - 1.8) < 0.1, 'half a second turns it 1.8 radians');
  const turned = game.state.aim;
  page.play(0.5);
  assert.equal(game.state.aim, turned);
  page.key(FIELD, 'a'); page.play(0.5); page.key(FIELD, 'a', 'keyup');
  assert.ok(Math.abs(game.state.aim - aim) < 0.1);
  page.play(4);
  page.key(FIELD, ' ');
  page.play(20, () => { // turns towards the first bug and keeps casting
    const bug = game.state.bugs[0];
    if (!bug) return;
    const right = Math.sin(Math.atan2(bug.y, bug.x) - game.state.aim) > 0;
    page.key(FIELD, right ? 'ArrowRight' : 'ArrowLeft'); page.key(FIELD, right ? 'ArrowLeft' : 'ArrowRight', 'keyup');
  });
  assert.ok(game.state.score > 0);
});

test('a bug that gets through costs a heart; without hearts the game is over, and the wave can be tried again', async () => {
  const game = await start();
  page.play(8);
  assert.ok(game.state.hearts < HEARTS, 'nobody casts, so a typo got in');
  page.play(60);
  assert.deepEqual([game.state.screen, shown()], ['end', 'end']);
  assert.equal(page.find('[data-end="lost"]').hidden, false);
  assert.equal(page.find('[data-end="won"]').hidden, true);
  page.click('[data-do="retry"]');
  assert.deepEqual([game.state.screen, game.state.wave, game.state.hearts, game.state.score], ['play', 0, HEARTS, 0]);
});

test('the big blast needs a full ring, then fixes what it reaches', async () => {
  const game = await start();
  page.play(3);
  page.key(FIELD, 'Enter'); page.play(0.3);
  const bugs = [...game.state.bugs];
  assert.ok(bugs.length > 0 && bugs.every((b) => !b.dead), 'not ready: nothing happens');
  while (game.state.charge < CHARGE && game.state.screen === 'play') page.play(0.1, () => { playWell(game); mouse(game, 'pointerdown', 200 * Math.cos(game.state.aim), 200 * Math.sin(game.state.aim)); });
  mouse(game, 'pointerup', 0, 0);
  for (let t = 0; t < 50 && !game.state.bugs.length; t++) page.play(0.1);
  const score = game.state.score, there = [...game.state.bugs];
  assert.ok(there.length > 0 && game.state.charge === CHARGE);
  mouse(game, 'pointerdown', 0, 0); // a press on the cat
  page.play(0.7);
  assert.ok(there.every((b) => b.dead) && game.state.score > score);
});

for (const [spell, most] of Object.entries(SPELLS) as [Spell, number][]) test(`the spell ${spell} is offered, grows to level ${most} and is played with`, async () => {
  const game = await start({ seed: 3 });
  // A game has four picks, too few to max a spell that isn't offered, so its level is given here.
  clearWave(game);
  assert.equal(game.state.screen, 'pick');
  page.play(0.5);
  const first = spells();
  assert.equal(new Set(first).size, 3);
  page.click(`[data-spell="${first[0]}"]`);
  assert.deepEqual([game.state.wave, game.state.own[first[0] as Spell]], [1, 1]);
  game.state.own[spell] = most;
  clearWave(game);
  page.play(0.5);
  assert.ok(!spells().includes(spell), 'at its highest level it is not offered again');
  page.click(`[data-spell="${spells()[0]}"]`);
  assert.equal(page.find(`[data-own="${spell}"]`).hidden, false);
  const from = game.state.score;
  mouse(game, 'pointerdown', 200, 0);
  page.play(16, () => { if (game.state.screen === 'play') playWell(game); });
  assert.ok(game.state.score > from);
  assert.equal(page.pen(FIELD).open, 0);
});

test('a hurt server is offered the hotfix, which gives two hearts back', async () => {
  const game = await start();
  for (let t = 0; t < 60 && game.state.hearts > HEARTS - 2; t++) page.play(0.5);
  clearWave(game);
  const hearts = game.state.hearts;
  assert.ok(hearts > 0 && spells().includes('hotfix'), `${hearts} hearts: ${spells()}`);
  page.click('[data-spell="hotfix"]');
  assert.equal(game.state.screen, 'pick', 'a press right away is a finger that was still casting');
  page.play(0.5);
  page.key('.bugstorm__cards', String(spells().indexOf('hotfix') + 1));
  assert.deepEqual([game.state.screen, game.state.wave, game.state.hearts], ['play', 1, Math.min(HEARTS, hearts + 2)]);
});

test('a good player wins: every bug comes by, the boss comes back twice, and the best score is kept', async () => {
  const game = await open({ seed: 5, saved: { [STORE]: '{"size":20,"bugStormBest":50}' } }), met = new Set<string>(), versions = new Set<string>();
  page.click('[data-do="play"]');
  for (let t = 0; t < 400 && game.state.screen !== 'end'; t++) {
    if (game.state.screen === 'pick') { page.play(0.5); page.click(`[data-spell="${spells()[0]}"]`); }
    mouse(game, 'pointerdown', 200 * Math.cos(game.state.aim), 200 * Math.sin(game.state.aim));
    page.play(1, () => { if (game.state.screen !== 'play') return; playWell(game); for (const b of game.state.bugs) { met.add(b.type); if (b.stage) versions.add(String(b.stage)); } });
  }
  assert.equal(page.find('[data-end="won"]').hidden, false, `it ended in wave ${game.state.wave + 1} with ${game.state.hearts} hearts`);
  assert.deepEqual([game.state.wave, [...met].sort().join(), [...versions].join()], [WAVES.length - 1, Object.keys(BUGS).sort().join(), '1,2,3']);
  assert.deepEqual(page.saved(STORE), { size: 20, bugStormBest: game.state.score });
  assert.equal(page.find('[data-best="new"]').hidden, false);
  assert.equal(page.find('[data-n="total"]').textContent, new Intl.NumberFormat('en').format(game.state.score));
  page.play(3); // the fireworks
  assert.equal(page.pen(FIELD).open, 0);
});

test('the game waits when it leaves the screen, when the focus goes elsewhere, and on P', async () => {
  const game = await start();
  page.play(3);
  page.see(false);
  assert.deepEqual([game.state.screen, shown(), page.busy], ['paused', 'paused', false]);
  page.see(true); page.play(1);
  assert.equal(game.state.screen, 'paused');
  page.key('.bugstorm', 'p');
  assert.equal(game.state.screen, 'play');
  page.fire(page.find(FIELD), 'focusout', { relatedTarget: page.find('#elsewhere') });
  assert.equal(game.state.screen, 'paused');
  page.click('[data-do="resume"]');
  page.click('[data-do="pause"]');
  assert.equal(game.state.screen, 'paused');
  page.key('.bugstorm', 'Escape');
  Object.assign(page.document, { hidden: true }); page.fire(page.document, 'visibilitychange');
  assert.equal(game.state.screen, 'paused');
});

test('the sound button is remembered', async () => {
  await start({ saved: { [STORE]: '{"gameSound":"off"}' } });
  assert.equal(page.find('[data-do="sound"]').getAttribute('aria-pressed'), 'false');
  page.play(8);
  assert.equal(page.tones.length, 0);
  page.click('[data-do="sound"]');
  assert.equal(page.saved(STORE).gameSound, 'on');
  page.play(8);
  assert.ok(page.tones.length > 0);
});

test('with reduced motion nothing moves before Play, and a phone gets its own hint', async () => {
  const game = await open({ media: ['(prefers-reduced-motion: reduce)', '(pointer: coarse)'], width: 360, height: 680 });
  assert.equal(page.busy, false);
  page.click('[data-do="play"]');
  assert.equal(page.find('.bugstorm__hint').textContent, 'Hold and drag to cast');
  page.play(20, () => { playWell(game); if (game.state.bugs.length) mouse(game, 'pointerdown', game.state.bugs[0]!.x, game.state.bugs[0]!.y, { pointerType: 'touch' }); });
  assert.ok(game.state.score > 0);
});
