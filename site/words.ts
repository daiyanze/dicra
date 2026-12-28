export interface Bit {
  text: string;
  in: "both" | "was" | "now";
}
/** Where two texts differ, by whole words: what is in both of them, in one, in the other. */
export function between(was: string, now: string): Bit[] {
  const x = was.split(/(?<=\W)|(?=\W)/),
    y = now.split(/(?<=\W)|(?=\W)/),
    bits: Bit[] = [];
  // most[i][j]: how many words x from i and y from j have in common, in order
  const most = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      most[i][j] =
        x[i] === y[j] ? most[i + 1][j + 1] + 1 : Math.max(most[i + 1][j], most[i][j + 1]);
  const add = (text: string, at: Bit["in"]) => {
    const last = bits.at(-1);
    if (last?.in === at) last.text += text;
    else bits.push({ text, in: at });
  };
  let i = 0,
    j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      add(x[i++], "both");
      j++;
    } else if (j === y.length || (i < x.length && most[i + 1][j] >= most[i][j + 1]))
      add(x[i++], "was");
    else add(y[j++], "now");
  }
  return bits;
}

/** The comment at the top of a file in its blocks: lines set in are code, the others text. */
export function blocks(text: string): { code: boolean; text: string }[] {
  const out: { code: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const last = out.at(-1),
      code = /^\s{2,}/.test(line);
    if (!line.trim()) {
      if (last?.code) last.lines.push("");
      else if (last?.lines.length) out.push({ code: false, lines: [] });
    } else if (last && (last.code === code || !last.lines.length)) {
      last.code = code;
      last.lines.push(line);
    } else out.push({ code, lines: [line] });
  }
  return out
    .filter((b) => b.lines.length)
    .map((b) => ({
      code: b.code,
      text: b.code
        ? b.lines
            .map((l) => l.replace(/^ {2}/, ""))
            .join("\n")
            .trimEnd()
        : b.lines.join(" "),
    }));
}

/**
 * The example code in a file's comment for a page of one of its components: the statements that use one of names, and what they are given.
 * Those that only show others are left out.
 */
export function codeFor(code: string, names: string[], others: string[]): string {
  const has = (s: string, all: string[]) =>
    all.some((n) => new RegExp(`(?<![\\w-])${n}(?![\\w-])`).test(s));
  const parts: string[] = [];
  // a statement begins at the left edge, unless the line only closes the one before; two tags far apart on a line are two
  for (const line of code.replace(/> {4,}(?=<[A-Z])/g, ">\n").split("\n"))
    if (parts.length && (!line || /^(\s|<\/|[)\]}])/.test(line)))
      parts[parts.length - 1] += `\n${line}`;
    else parts.push(line);
  const mine = parts.filter((s) => has(s, names)).join("\n");
  return parts
    .filter((s) => {
      if (has(s, names)) return true;
      const made = /^(?:const|let) (\w+)/.exec(s)?.[1];
      return !has(s, others) && !!made && has(mine, [made]);
    })
    .join("\n")
    .trimEnd();
}
/** A file's comment as the page of a component shows it. */
export const usage = (text: string, names: string[], others: string[]) =>
  blocks(text).flatMap((b) => {
    if (!b.code || !others.length) return [b];
    const code = codeFor(b.text, names, others);
    return code ? [{ code: true, text: code }] : [];
  });
