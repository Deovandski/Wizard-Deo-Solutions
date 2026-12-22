// The bugs of BugStorm, drawn in code, no image files. Each one faces right (+x) with its middle at 0,0, in the game's
// units; `t` moves the legs and wings (0 to 1, then it starts over).
export type BugType = 'typo' | 'beetle' | 'wasp' | 'leak' | 'moth' | 'boss';
type Pen = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

export const INK = '#14040a', RED = '#ee2e42', DARK = '#9c1230', LIGHT = '#ff8087', TAU = Math.PI * 2;
const SIDES = [-1, 1] as const;

const oval = (x: Pen, cx: number, cy: number, rx: number, ry: number, a = 0): void => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); };
const paint = (x: Pen, fill: Fill, w = 3): void => { x.fillStyle = fill; x.fill(); x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
// Six legs: hip, knee, foot. Neighbours swing in opposite directions, as real ones do.
const legs = (x: Pen, t: number, { hips, from, reach, w, color = DARK }: { hips: number[]; from: number; reach: number; w: number; color?: string }): void => {
  x.lineCap = x.lineJoin = 'round';
  for (const pass of [w + 3, w]) {
    x.lineWidth = pass; x.strokeStyle = pass > w ? INK : color;
    for (const s of SIDES) hips.forEach((h, i) => {
      const swing = Math.sin((t + (i + (s > 0 ? 1 : 0)) * .5) * TAU) * reach * .22, lean = (1 - i) * reach * .45;
      x.beginPath(); x.moveTo(h, s * from * .6); x.lineTo(h + lean * .6 + swing * .5, s * (from + reach * .55)); x.lineTo(h + lean * 1.4 + swing, s * (from + reach)); x.stroke();
    });
  }
};
// Angry eyes: white with a slanted lid.
const eyes = (x: Pen, cx: number, gap: number, r: number): void => {
  for (const s of SIDES) {
    oval(x, cx, s * gap, r, r); paint(x, '#fff6d8', r * .38);
    oval(x, cx + r * .35, s * gap * .82, r * .48, r * .48); x.fillStyle = INK; x.fill();
    x.beginPath(); x.moveTo(cx + r * 1.1, s * (gap - r * 1.15)); x.lineTo(cx - r * .5, s * (gap + r * 1.1)); x.lineWidth = r * .62; x.stroke();
  }
};
const feelers = (x: Pen, cx: number, len: number, t: number): void => {
  x.lineWidth = 2.6; x.strokeStyle = INK;
  for (const s of SIDES) { x.beginPath(); x.moveTo(cx, s * 3); x.quadraticCurveTo(cx + len * .6, s * 3, cx + len, s * (len * .75 + Math.sin(t * TAU) * 2)); x.stroke(); }
};

export const bugArt: Record<BugType, (x: Pen, t: number, hurt?: boolean) => void> = {
  typo(x, t) {
    legs(x, t, { hips: [6, 0, -7], from: 9, reach: 11, w: 2.6 });
    feelers(x, 14, 10, t);
    oval(x, -3, 0, 14, 11.5); paint(x, RED);
    oval(x, -7, -4, 6, 3, -.2); x.fillStyle = LIGHT; x.fill();
    oval(x, 11, 0, 7.5, 8); paint(x, DARK);
    eyes(x, 13.5, 4.6, 3.6);
  },
  beetle(x, t, hurt) {
    legs(x, t, { hips: [14, 0, -14], from: 19, reach: 17, w: 5 });
    x.lineWidth = 7; x.strokeStyle = INK; // jaws
    for (const s of SIDES) { x.beginPath(); x.moveTo(27, s * 6); x.quadraticCurveTo(41, s * (10 + Math.sin(t * TAU) * 2), 42, s * 2); x.stroke(); }
    oval(x, 21, 0, 12, 14); paint(x, DARK, 3.5);
    oval(x, -6, 0, 28, 24); paint(x, RED, 4);
    x.save(); oval(x, -6, 0, 26, 22); x.clip();
    x.fillStyle = '#c81c38'; x.fillRect(-40, 0, 80, 40);
    oval(x, -12, -13, 13, 5, -.15); x.fillStyle = LIGHT; x.fill(); x.restore();
    x.lineWidth = 3; x.strokeStyle = INK; x.beginPath(); x.moveTo(22, 0); x.lineTo(-34, 0); x.stroke();
    // The null sign on its shell.
    x.lineWidth = 4.5; x.strokeStyle = '#ffe3dc'; oval(x, -7, 0, 9.5, 9.5); x.stroke(); x.beginPath(); x.moveTo(-16, 11); x.lineTo(2, -11); x.stroke();
    if (hurt) { x.lineWidth = 3; x.strokeStyle = INK; x.beginPath(); x.moveTo(-28, -10); x.lineTo(-20, -15); x.lineTo(-19, -7); x.lineTo(-10, -20); x.moveTo(-26, 12); x.lineTo(-18, 10); x.lineTo(-14, 19); x.stroke(); }
    eyes(x, 26, 6.5, 4.4);
  },
  wasp(x, t) {
    const flap = Math.sin(t * TAU) * .28;
    for (const s of SIDES) for (const [a, l] of [[2.25, 25], [1.75, 29]] as const) {
      x.save(); x.rotate(s * (a + flap)); oval(x, l * .55, 0, l * .56, 7); x.fillStyle = '#ffd5dccc'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); x.restore();
    }
    x.beginPath(); x.moveTo(-26, -4); x.lineTo(-38, 0); x.lineTo(-26, 4); paint(x, INK, 1);
    oval(x, -14, 0, 16, 9.5); paint(x, RED);
    x.save(); oval(x, -14, 0, 15, 8.5); x.clip(); x.fillStyle = INK; for (const p of [-25, -17, -9]) x.fillRect(p, -12, 4.4, 24); x.restore();
    oval(x, 3, 0, 8, 8.5); paint(x, DARK);
    oval(x, 13, 0, 7.5, 8); paint(x, RED); feelers(x, 18, 9, t);
    eyes(x, 15.5, 4.4, 3.5);
  },
  leak(x, t) { // drawn at its biggest
    legs(x, t, { hips: [30, 20, 10], from: 24, reach: 22, w: 5 });
    const wob = Math.sin(t * TAU) * 1.6, g = x.createRadialGradient(-14, -12, 4, -10, 0, 44);
    g.addColorStop(0, '#ff9aa0'); g.addColorStop(.45, '#f0364a'); g.addColorStop(1, '#8f0f2c');
    oval(x, -8, 0, 40 + wob, 38 - wob); paint(x, g, 4.5);
    x.fillStyle = '#ffc9c6aa'; for (const [a, b, r] of [[-22, 14, 6], [-4, 20, 4], [-30, -4, 4.5], [6, 10, 5], [-12, 2, 3.5]] as const) { oval(x, a, b, r, r); x.fill(); }
    oval(x, -18, -21, 14, 6, -.35); x.fillStyle = '#ffd9d6'; x.fill();
    oval(x, 33, 0, 11, 13); paint(x, DARK, 4); eyes(x, 38, 6.2, 4.6);
  },
  moth(x, t) {
    const flap = .86 + Math.sin(t * TAU) * .14;
    for (const s of SIDES) {
      x.save(); x.scale(1, s * flap);
      x.beginPath(); x.moveTo(-2, 3); x.bezierCurveTo(-34, 8, -34, 34, -16, 31); x.bezierCurveTo(-6, 30, -2, 16, 2, 6); paint(x, DARK);
      x.beginPath(); x.moveTo(2, 4); x.bezierCurveTo(12, 40, 30, 40, 24, 24); x.bezierCurveTo(20, 14, 12, 8, 6, 3); paint(x, '#d2264a');
      oval(x, 15, 23, 5.5, 6); paint(x, '#ffe3dc', 2); oval(x, 15, 23, 2.2, 2.6); x.fillStyle = INK; x.fill(); x.restore();
    }
    oval(x, -5, 0, 14, 5.5); paint(x, RED); oval(x, 10, 0, 7.5, 7.5); paint(x, RED); feelers(x, 15, 12, t); eyes(x, 12.5, 4.2, 3.5);
  },
  boss(x, t) {
    legs(x, t, { hips: [34, 0, -34], from: 50, reach: 44, w: 11, color: '#6d0b24' });
    for (const s of SIDES) { // horns
      const o = Math.sin(t * TAU) * 3;
      x.beginPath(); x.moveTo(62, s * 14); x.bezierCurveTo(84, s * (46 + o), 116, s * (40 + o), 124, s * (8 + o)); x.bezierCurveTo(112, s * (24 + o), 104, s * (22 + o), 100, s * (20 + o)); x.lineTo(98, s * (8 + o)); x.lineTo(90, s * (20 + o)); x.bezierCurveTo(84, s * 18, 80, s * 10, 78, s * 4); x.closePath(); paint(x, '#6d0b24', 5);
    }
    oval(x, 54, 0, 28, 34); paint(x, DARK, 6);
    oval(x, -16, 0, 70, 58); paint(x, RED, 7);
    x.save(); oval(x, -16, 0, 67, 55); x.clip();
    x.fillStyle = '#bd1836'; x.fillRect(-100, 0, 200, 80);
    oval(x, -30, -36, 34, 10, -.12); x.fillStyle = LIGHT; x.fill();
    x.fillStyle = '#6d0b24'; for (const s of SIDES) for (const [a, b, r] of [[-62, 26, 9], [10, 38, 10], [-28, 44, 7], [32, 20, 7]] as const) { oval(x, a, s * b, r, r * .85); x.fill(); }
    x.restore();
    x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.moveTo(52, 0); x.lineTo(-86, 0); x.stroke();
    eyes(x, 68, 16, 9.5);
  },
};
