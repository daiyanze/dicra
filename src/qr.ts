/**
 * The dark and light squares of a QR code (ISO/IEC 18004), for text of any kind as UTF-8, with room for 15% of it to be dirty (level M).
 * components/time.tsx draws it: <QrCode>. Up to 2,331 bytes; longer text throws.
 */
import { oops } from "./dev";

/** Level M, version 1 to 40: bytes of correction in each block, and how many blocks. */
const FIX = [
  10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
  28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
];
const BLOCKS = [
  1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26,
  28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
];

/** Where the small squares stand, for finding the way in a large code. */
const marks = (version: number) => {
  if (version === 1) return [];
  const n = Math.floor(version / 7) + 2,
    size = version * 4 + 17,
    step = Math.floor((version * 8 + n * 3 + 5) / (n * 4 - 4)) * 2,
    at = [6];
  for (let p = size - 7; at.length < n; p -= step) at.splice(1, 0, p);
  return at;
};
/** How many bits a version holds, correction and all. */
const room = (v: number) => {
  let bits = (16 * v + 128) * v + 64;
  if (v > 1) {
    const n = Math.floor(v / 7) + 2;
    bits -= (25 * n - 10) * n - 55;
    if (v > 6) bits -= 36;
  }
  return bits;
};
/** a × b in the field of 256 that the correction counts in. */
const times = (a: number, b: number) => {
  let r = 0;
  for (let i = 7; i >= 0; i--) r = (r << 1) ^ ((r >>> 7) * 0x11d) ^ (((b >>> i) & 1) * a);
  return r;
};
const correction = (data: number[], n: number) => {
  const by = Array<number>(n).fill(0);
  by[n - 1] = 1;
  let root = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) by[j] = times(by[j], root) ^ (by[j + 1] ?? 0);
    root = times(root, 2);
  }
  const rest = Array<number>(n).fill(0);
  for (const b of data) {
    const f = b ^ rest.shift()!;
    rest.push(0);
    by.forEach((c, i) => {
      rest[i] ^= times(c, f);
    });
  }
  return rest;
};
const MASKS: ((x: number, y: number) => number)[] = [
  (x, y) => (x + y) % 2,
  (_, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];
/** How hard it is to read: long runs, blocks of one colour, what looks like a corner, more of one colour. */
const trouble = (m: boolean[][]) => {
  const n = m.length;
  let bad = 0,
    dark = 0;
  for (const turned of [false, true])
    for (let y = 0; y < n; y++) {
      let line = "",
        run = 0;
      for (let x = 0; x < n; x++) {
        const on = turned ? m[x][y] : m[y][x];
        run = x && line.endsWith(on ? "1" : "0") ? run + 1 : 1;
        if (run === 5) bad += 3;
        else if (run > 5) bad++;
        line += on ? "1" : "0";
        if (!turned && on) dark++;
      }
      for (const like of ["10111010000", "00001011101"])
        for (let i = line.indexOf(like); i >= 0; i = line.indexOf(like, i + 1)) bad += 40;
    }
  for (let y = 1; y < n; y++)
    for (let x = 1; x < n; x++)
      if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1])
        bad += 3;
  return bad + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
};

/** Rows of squares, true for dark; the four light ones round it are not in it. */
export function qrCode(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let v = 1,
    space = 0;
  for (; v <= 40; v++) {
    space = (room(v) >> 3) - FIX[v - 1] * BLOCKS[v - 1];
    if (bytes.length + (v < 10 ? 2 : 3) <= space) break;
  }
  if (v > 40)
    throw oops(`<QrCode> holds 2331 bytes and was given ${bytes.length}. Give it a short address.`);

  // 4: bytes follow; how many; the bytes; an end; then two signs in turn until it is full
  let bits = `0100${bytes.length.toString(2).padStart(v < 10 ? 8 : 16, "0")}`;
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  bits += "0000";
  const data = (bits.match(/.{1,8}/g) ?? [])
    .slice(0, space)
    .map((b) => Number.parseInt(b.padEnd(8, "0"), 2));
  for (let pad = 0xec; data.length < space; pad ^= 0xfd) data.push(pad);

  // in blocks, the last ones a byte longer, each with its correction; and then all first bytes, all second ones ...
  const n = BLOCKS[v - 1],
    short = Math.floor(space / n),
    long = space % n,
    blocks: number[][] = [],
    fixes: number[][] = [];
  for (let i = 0, at = 0; i < n; i++) {
    const to = at + short + (i < n - long ? 0 : 1);
    blocks.push(data.slice(at, to));
    fixes.push(correction(blocks[i], FIX[v - 1]));
    at = to;
  }
  const all: number[] = [];
  for (const [set, len] of [
    [blocks, short + 1],
    [fixes, FIX[v - 1]],
  ] as const)
    for (let i = 0; i < len; i++) for (const b of set) if (i < b.length) all.push(b[i]);

  const size = v * 4 + 17,
    m = Array.from({ length: size }, () => Array<boolean>(size).fill(false)),
    kept = m.map((r) => [...r]);
  const put = (x: number, y: number, on: boolean) => {
    if (!m[y] || x < 0 || x >= size) return;
    m[y][x] = on;
    kept[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    for (let dy = -4; dy < 5; dy++)
      for (let dx = -4; dx < 5; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        put(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
  const at = marks(v),
    end = at.length - 1;
  at.forEach((cx, i) => {
    at.forEach((cy, j) => {
      // not where the three corners are
      if ((!i && !j) || (!i && j === end) || (i === end && !j)) return;
      for (let dy = -2; dy < 3; dy++)
        for (let dx = -2; dx < 3; dx++)
          put(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    });
  });
  const format = (mask: number) => {
    // level M is 00
    let rest = mask;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const f = ((mask << 10) | rest) ^ 0x5412,
      bit = (i: number) => ((f >>> i) & 1) === 1;
    for (let i = 0; i < 6; i++) put(8, i, bit(i));
    put(8, 7, bit(6));
    put(8, 8, bit(7));
    put(7, 8, bit(8));
    for (let i = 9; i < 15; i++) put(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) put(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) put(8, size - 15 + i, bit(i));
    put(8, size - 8, true);
  };
  format(0);
  if (v > 6) {
    let rest = v;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const f = (v << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3),
        b = Math.floor(i / 3),
        on = ((f >>> i) & 1) === 1;
      put(a, b, on);
      put(b, a, on);
    }
  }
  // up and down in pairs of columns, from the right
  let i = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++)
      for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? k : size - 1 - k;
        if (kept[y][x]) continue;
        m[y][x] = ((all[i >> 3] >>> (7 - (i & 7))) & 1) === 1;
        i++;
      }
  }
  // the pattern over it that is easiest to read
  let best: boolean[][] = [],
    least = Infinity;
  MASKS.forEach((mask, k) => {
    format(k);
    const with_ = m.map((r, y) => r.map((on, x) => on !== (!kept[y][x] && mask(x, y) === 0))),
      bad = trouble(with_);
    if (bad < least) {
      least = bad;
      best = with_;
    }
  });
  return best;
}
