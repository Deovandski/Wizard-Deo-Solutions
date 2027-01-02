---
title: "When Your App Only Understands a Finger: Adding a Keyboard Without a Rewrite"
subtitle: "One door for every press, and 40 games that never noticed."
description: "Teach a touch-only app the keyboard and a game controller by sending every press through one function. A seat map in JavaScript, tested with four kinds of input."
date: 2026-12-23
topics: [vibe-coding]
---

Your theater sells tickets on a website, and people pick their seat on a map. It works with a mouse, and it works on a phone. Then somebody writes that they can't use a mouse, and that the map ignores their keyboard.

You ask what it would take. The map's code is full of mouse positions, so the first answer is a second version of the map, for the keyboard. From then on, every change has to be made twice.

This article shows how to avoid the second version. The trick is that the map never learns what a keyboard is.

## The options

**Option A: Handle each device where it's needed.** The map has code for the mouse, and next to it code for the keyboard, and later code for touch. They slowly begin to behave differently.

**Option B: Build a separate version.** A plain list of seats, for example. For some people that is the better tool, and it's worth having. It doesn't help somebody who wants to see where the seat is.

**Option C: One door.** The app has a single function for "somebody pressed here". Each device gets a small translator that calls it.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), was made for fingers. It had 40 small games when I asked for controllers and keyboards too. That sounds like 40 pieces of work.

It wasn't, because [none of those games looks at the screen itself](https://github.com/Deovandski/Sinoi-the-fisherman/issues/520). They only know "a finger is down at this spot". The computer player that tests them had already been using the same door. So a controller became [two virtual fingers](https://github.com/Deovandski/Sinoi-the-fisherman/pull/524): each stick moves one, and a button puts it down. No minigame was changed for it.

Then the agent measured how well that works, with a test player that has to steer a cursor to where a finger would simply land:

| | Games out of 40 |
|---|---|
| Fine right away | 25 |
| Fine with a faster cursor | 9 |
| Need their own idea for a controller | 6 |

The six have targets that pop up anywhere. A finger is there at once, and a cursor has to travel. So one door gave me most of the work for free, and a short, honest list of the rest.

## Building it

### Step 1: The page

Save this as `index.html`:

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Pick your seat</title>
<canvas id="room" width="320" height="240" tabindex="0" role="application"
        aria-label="Seat map. Arrow keys move, space picks a seat."></canvas>
<p id="says" aria-live="polite">No seat yet</p>
<script type="module" src="seats.js"></script>
</html>
```

`tabindex="0"` lets people reach the map with the Tab key. The line under it is read aloud by screen readers whenever it changes.

### Step 2: The door, and three translators

Save this as `seats.js` next to it:

```js
// 1. The app. It knows points on the map, and nothing about devices.
const COLUMNS = 8, ROWS = 6, SIZE = 40;
let seat = null;

function press({ x, y }) {
  const column = Math.floor(x / SIZE), row = Math.floor(y / SIZE);
  if (column < 0 || row < 0 || column >= COLUMNS || row >= ROWS) return;
  seat = 'ABCDEF'[row] + (column + 1);
  document.getElementById('says').textContent = `Seat ${seat}`;
}

// 2. Mouse, touch and pen: the browser already has one event for all three.
const room = document.getElementById('room');
room.addEventListener('pointerdown', (e) => press({ x: e.offsetX, y: e.offsetY }));

// 3. Keyboard: a cursor on the map, which presses like a finger.
const cursor = { x: 20, y: 20, shown: false };
const MOVES = { ArrowLeft: [-SIZE, 0], ArrowRight: [SIZE, 0], ArrowUp: [0, -SIZE], ArrowDown: [0, SIZE] };
const clamp = (n, max) => Math.min(max, Math.max(0, n));

function move(dx, dy) {
  cursor.shown = true;
  cursor.x = clamp(cursor.x + dx, room.width - 1);
  cursor.y = clamp(cursor.y + dy, room.height - 1);
}

room.addEventListener('keydown', (e) => {
  if (MOVES[e.key]) move(...MOVES[e.key]);
  else if (e.key === ' ' || e.key === 'Enter') press(cursor);
  else return;
  e.preventDefault();                       // the page must not scroll
});

// 4. Game controller: the same cursor, moved by the stick.
let wasDown = false;
function readPad() {
  const pad = navigator.getGamepads().find((p) => p);
  if (!pad) return;
  const [x, y] = pad.axes;
  if (Math.hypot(x, y) > 0.2) move(x * 6, y * 6);   // a resting stick is never exactly 0
  const down = pad.buttons[0].pressed;
  if (down && !wasDown) press(cursor);
  wasDown = down;
}

// 5. Drawing
const pen = room.getContext('2d');
function draw() {
  readPad();
  pen.clearRect(0, 0, room.width, room.height);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLUMNS; c++) {
    pen.fillStyle = seat === 'ABCDEF'[r] + (c + 1) ? '#2a7' : '#456';
    pen.fillRect(c * SIZE + 4, r * SIZE + 4, SIZE - 8, SIZE - 8);
  }
  if (cursor.shown) {
    pen.strokeStyle = '#fa0'; pen.lineWidth = 3;
    pen.beginPath(); pen.arc(cursor.x, cursor.y, 12, 0, 7); pen.stroke();
  }
  requestAnimationFrame(draw);
}
draw();
```

Look at part 1. `press` gets a point and finds the seat. It doesn't know who called.

The browser helps with part 2. A `pointerdown` event comes from a mouse, a finger or a pen, so one line covers all three.

Parts 3 and 4 share a cursor. The arrow keys move it by one seat, and the stick moves it smoothly. Both end in the same `press`:

![A map of 48 seats in 6 rows. Seat B3 is green, and an orange ring, the cursor, is on the seat below and to the right of it. Under the map it says "Seat B3"](./seat-map.png)

A module needs a small web server, so run `python -m http.server` in the folder, and open the address that it shows.

### Step 3: Test that all of them end up at the same seat

This is the promise, so test exactly that. Here, [Playwright](https://playwright.dev/) picks the same seat in four ways, with a pretend controller for the last one:

```text
mouse       Seat B3
touch       Seat B3
keyboard    Seat B3
controller  Seat B3
```

The keyboard's part is short: press Tab, then right, right, down and space. Ask your agent for the other three.

### Step 4: Protect the door

The next feature will want to go around it. Somebody adds a double click directly to the map, and the keyboard is left out again. One rule prevents it:

```markdown
- The seat map only gets presses through press(). No mouse, touch or key events
  inside the app's own code.
- A new gesture works with the mouse, touch and the keyboard, in the same change.
- The test that picks one seat in every way must pass.
```

## What went wrong in the game

One door doesn't make you perfect. Two things are worth knowing:

- **A game had looked through the keyhole.** Two of the minigames [only listened to finger number 0](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1052). A real finger usually has that number, and the controller's didn't, so those two couldn't be won. A new test now plays every game with another number.
- **The first idea for the mouse was wrong.** A mouse is one finger, and some games need two. First, the computer got one half of the screen and the player got the other. Then came a game with two targets side by side in the middle. Now the computer plays whichever finger is farther away from the mouse.

## What this can't do

- **It doesn't make everything pleasant.** Forty seats with arrow keys are fine. Four thousand are not, and there you want a search box or a list.
- **It doesn't replace the browser's own buttons.** A normal button already works with every device. Use this only for things that you draw yourself, such as maps, boards and charts.
- **Ask somebody who uses it.** The tests press keys. They don't know what it's like to depend on them.
- **It doesn't put the buttons in a good order.** Once the keyboard works, ask [what the first press does](../let-the-first-press-do-the-main-thing/).

## Final Thoughts

Supporting another device sounds like building the app again. It's much less if the app never knew about devices in the first place. Before you add the keyboard, ask your agent where the presses come in, and make that one place.

If a part of your website only works for some of your customers, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you open it for the others.
