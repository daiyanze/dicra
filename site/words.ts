export interface Bit { text: string; in: "both" | "was" | "now" }
/** Where two texts differ, by whole words: what is in both of them, in one, in the other. */
export function between(was: string, now: string): Bit[] {
  const x = was.split(/(?<=\W)|(?=\W)/), y = now.split(/(?<=\W)|(?=\W)/), bits: Bit[] = [];
  // most[i][j]: how many words x from i and y from j have in common, in order
  const most = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) most[i][j] = x[i] === y[j] ? most[i + 1][j + 1] + 1 : Math.max(most[i + 1][j], most[i][j + 1]);
  const add = (text: string, at: Bit["in"]) => { const last = bits.at(-1); if (last?.in === at) last.text += text; else bits.push({ text, in: at }); };
  let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { add(x[i++], "both"); j++; }
    else if (j === y.length || (i < x.length && most[i + 1][j] >= most[i][j + 1])) add(x[i++], "was");
    else add(y[j++], "now");
  }
  return bits;
}
