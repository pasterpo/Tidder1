// Original low-resolution landscape. Each coordinate is one pixel.
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
const W = 570,
  H = 126,
  canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
let seed = 374;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const box = (x, y, w, h, color) => {
  c.fillStyle = color;
  c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
};
const dot = (x, y, color) => box(x, y, 1, 1, color);
const sky = c.createLinearGradient(0, 0, 0, 112);
['#201748', '#392269', '#7041ab', '#c26dd4', '#ff9fa6', '#ffcc99'].forEach((v, i) =>
  sky.addColorStop(i / 5, v),
);
box(0, 0, W, H, sky);
const glow = c.createRadialGradient(429, 67, 8, 429, 67, 105);
glow.addColorStop(0, '#ffb887ad');
glow.addColorStop(1, '#f379b000');
box(300, 0, 270, H, glow);
for (let i = 0; i < 210; i++) {
  const x = rand() * W,
    y = rand() * 70;
  dot(x, y, rand() < 0.5 ? '#fff0e7' : '#cda3ff99');
  if (rand() < 0.06) {
    box(x - 1, y, 3, 1, '#ffd8f5');
    box(x, y - 2, 1, 5, '#ffd8f5');
  }
}
for (let dy = -24; dy <= 24; dy++) {
  const radius = Math.round(Math.sqrt(24 * 24 - dy * dy));
  box(
    430 - radius,
    60 + dy,
    radius * 2,
    1,
    dy > 2 && dy % 5 === 0 ? '#ff9c9b' : dy < 0 ? '#fff5c7' : '#ffdb9f',
  );
}
for (let i = 0; i < 53; i++) {
  const x = rand() * 568,
    y = 24 + rand() * 56;
  const col = y < 43 ? '#bb7edd66' : y < 60 ? '#fba3c477' : '#ffd6ad99';
  for (let j = 0; j < 5; j++) box(x + rand() * 24, y + Math.round(rand() * 3), rand() * 22, rand() * 2, col);
}
for (let i = 0; i < 15; i++) box(356 + i, 25 - Math.floor(i / 2), 2, 1, 'rgba(255,225,239,' + i / 15 + ')');
function hills(base, amp, col, edge, phase) {
  let drift = 0;
  for (let x = 0; x < W; x++) {
    drift = drift * 0.91 + rand() * 2 - 1;
    let y = base + Math.sin(x / 24 + phase) * amp + Math.sin(x / 7 + phase) * amp * 0.34 + drift;
    box(x, y, 1, H, col);
    if (rand() < 0.74) box(x, y, 1, rand() * 3, edge);
  }
}
hills(79, 8, '#9950a3', '#ef97ba', 2);
hills(86, 9, '#653789', '#ab62b6', 4);
for (let i = 0; i < 68; i++) {
  let x = 295 + rand() * 272,
    y = 79 + rand() * 22;
  if (x > 401 && x < 464) y += 7;
  box(x, y, 4 + rand() * 7, 32, '#442670');
  if (rand() < 0.3) box(x + 2, y - 5, 1, 6, '#442670');
  for (let j = 0; j < 9; j++)
    if (rand() < 0.5) dot(x + 2 + (j % 3) * 2, y + 2 + Math.floor(j / 3) * 3, '#ffc699');
}
hills(99, 6, '#392162', '#773b95', 0);
function pine(x, y, h, col) {
  box(x, y - h, 1, h, col);
  for (let j = 2; j < h - 1; j++) {
    const w = Math.floor(j * 0.24 * (1 - ((h - j) % 5) / 9) + rand());
    box(x - w, y - h + j, 2 * w + 1, 1, col);
  }
}
for (let i = 0; i < 140; i++) {
  const x = rand() * W;
  pine(x, 113, 8 + rand() * 20 + Math.max(0, x - 510) * 0.73, '#24184c');
}
for (const [x, h] of [
  [558, 84],
  [542, 49],
  [332, 58],
  [349, 40],
  [316, 75],
  [569, 63],
])
  pine(x, 119, h, '#160f32');
hills(113, 4, '#120e29', '#442064', 1);
for (let i = 0; i < 250; i++) {
  let x = rand() * W,
    y = 110 + rand() * 15;
  box(x, y, rand() * 4, 1, rand() < 0.5 ? '#291544' : '#432158');
  if (rand() < 0.13) dot(x, y - 2, '#ffb88a');
}
// Two little robots perched on the ridge
function bot(x, y, p, q, eyes, ears) {
  const ink = '#140d29',
    lite = '#fff0db';
  const b = (a, d, w, h, k) => box(x + a, y + d, w, h, k);
  b(-2, -10, 3, 10, ink);
  b(-1, -10, 1, 10, p);
  b(-3, -12, 5, 5, ink);
  b(-2, -11, 3, 3, eyes);
  b(-12, 17, 24, 16, ink);
  b(-8, 19, 16, 12, q);
  b(-8, 20, 13, 8, p);
  b(-6, 23, 6, 2, ink);
  for (const i of [-1, 1]) {
    b(i * 13 - 3, 21, 7, 11, ink);
    b(i * 13 - 1, 23, 3, 6, q);
    b(i * 7 - 4, 29, 9, 9, ink);
    b(i * 7 - 2, 30, 5, 5, q);
    b(i * 17 - 3, 6, 7, 10, ink);
    b(i * 17 - 1, 8, 3, 6, q);
    if (ears) {
      b(i * 12 - 3, -5, 6, 8, ink);
      b(i * 12 - 1, -3, 2, 5, p);
    }
  }
  b(-16, 1, 33, 18, ink);
  b(-13, -2, 27, 23, ink);
  b(-14, 2, 29, 15, q);
  b(-12, 0, 25, 19, q);
  b(-14, 2, 26, 12, p);
  b(-12, 0, 22, 16, p);
  b(-11, 0, 18, 1, lite);
  b(-14, 2, 2, 7, lite);
  b(-12, 5, 22, 10, ink);
  b(-10, 4, 18, 12, ink);
  for (const i of [-7, 3]) {
    b(i, 7, 3, 6, eyes);
    b(i, 7, 2, 2, lite);
  }
  b(-10, 13, 3, 1, '#ff839d');
  b(6, 13, 3, 1, '#ff839d');
}
bot(469, 77, '#c7a9ff', '#7151b4', '#aefcf8', false);
bot(510, 82, '#ffba80', '#ce6273', '#ffde88', true);
for (let i = 0; i < 42; i++) {
  let x = 310 + rand() * 260,
    y = 71 + rand() * 54;
  if (x < 448 || x > 530) dot(x, y, '#ffcc86');
}
fs.writeFileSync('public/dusk.png', canvas.toBuffer('image/png'));
