/**
 * The messages of dicranum take room in a page that is live, and nobody reads them there. The package has its files twice: whole, and in lib/short, which bundlers take
 * for production, with a number in place of each error (ERRORS.md says what it stands for) and without the warnings.
 *
 *   bun scripts/short.ts --write      gives new messages a number in ERRORS.md; a number is never used again for another. bun test fails until that is done
 */
import type { BunPlugin } from "bun";
import { join } from "node:path";

const root = join(import.meta.dir, ".."),
  src = join(root, "src"),
  list = join(root, "ERRORS.md");
const PAGE = "https://github.com/daiyanze/dicranum/blob/main/ERRORS.md";
const HEAD = `# Errors

In production dicranum's errors are a number: \`dicranum: error 12, ${PAGE}\`. In development, and on a server, they are said in words. \`…\` stands for what was there in the code; \` / \` is
between messages that share a number. Written by \`bun scripts/short.ts --write\`; a number keeps its meaning, also when newer versions no longer say it.

`;

interface Call {
  from: number;
  to: number;
  /** An error, or a warning, which is left out. */
  error: boolean;
  says: string;
}
/** Past the string, template, comment or bracket that starts at i. told: hears the text of each string. */
function past(t: string, i: number, told: (text: string, at: number) => void = () => {}): number {
  const c = t[i];
  if (c === "/" && t[i + 1] === "/") return t.indexOf("\n", i);
  if (c === "/" && t[i + 1] === "*") return t.indexOf("*/", i) + 2;
  if (c === '"' || c === "'" || c === "`") {
    const start = i;
    let text = "";
    for (i++; t[i] !== c; i++) {
      if (i >= t.length) throw new Error("a string is not closed");
      if (t[i] === "\\") text += t[++i];
      else if (c === "`" && t[i] === "$" && t[i + 1] === "{") {
        i = past(t, i + 1) - 1;
        text += "…";
      } else text += t[i];
    }
    told(text, start);
    return i + 1;
  }
  if (!"([{".includes(c)) return i + 1;
  for (i++; !")]}".includes(t[i]); ) {
    if (i >= t.length) throw new Error("a bracket is not closed");
    i = past(t, i, told);
  }
  return i + 1;
}
/** Where the code of a file says something is wrong. bad() is plot.ts's own name for it. */
export function calls(t: string): Call[] {
  const found: Call[] = [];
  for (const m of t.matchAll(/(?<![\w.$])(oops|warn|bad)\(/g)) {
    const i = m.index,
      line = t.slice(t.lastIndexOf("\n", i) + 1, i);
    if (/^\s*(\*|\/[/*])/.test(line)) continue;
    const open = i + m[1].length;
    let says = "",
      end = open;
    const to = past(t, open, (text, at) => {
      if (says) says += /[?:]/.test(t.slice(end, at)) ? " / " : "";
      says += text;
      end = at + text.length;
    });
    found.push({ from: i, to, error: m[1] !== "warn", says: says.replace(/\s+/g, " ").trim() });
  }
  return found;
}

/** What each message's number is. */
export async function numbers(): Promise<Map<string, number>> {
  const text = (await Bun.file(list).exists()) ? await Bun.file(list).text() : "";
  return new Map([...text.matchAll(/^(\d+)\. (.+)$/gm)].map((m) => [m[2], Number(m[1])]));
}
/** The messages of src that have no number yet. */
export async function unnumbered(): Promise<string[]> {
  const had = await numbers(),
    out = new Set<string>();
  for (const f of [...new Bun.Glob("**/*.{ts,tsx}").scanSync(src)].sort())
    if (f !== "dev.ts")
      for (const c of calls(await Bun.file(join(src, f)).text()))
        if (c.error && !had.has(c.says)) out.add(c.says);
  return [...out];
}

/** A file of src with numbers for its messages. */
export function short(file: string, t: string, of: Map<string, number>): string {
  if (file === join(src, "dev.ts")) {
    const out = t
      .replace(
        /export const oops = .*;/,
        `export const oops = (n: number) => new Error(\`\${NAME}: error \${n}, ${PAGE}\`);`,
      )
      .replace("export const DEV = true;", "export const DEV = false;")
      .replace(/export function warn[\s\S]*?\n}\n/, "export const warn = () => {};\n");
    if (out.includes("msg") || out.includes("true;"))
      throw new Error("scripts/short.ts does not know src/dev.ts any more");
    return out;
  }
  let out = "",
    i = 0;
  for (const c of calls(t)) {
    const n = of.get(c.says);
    if (c.error && !n)
      throw new Error(`${file}: a message has no number yet. Run bun scripts/short.ts --write.`);
    out += t.slice(i, c.from) + (c.error ? `oops(${n})` : "void 0");
    i = c.to;
  }
  // written out here: not every bundler carries a constant from one file into another
  return (out + t.slice(i)).replace("import { DEV, ", "import { ").replace(/\bDEV\b/g, "false");
}

/** For bundles that are measured as an app's production build has them. */
export async function shortPlugin(): Promise<BunPlugin> {
  const of = await numbers();
  return {
    name: "short",
    setup(b) {
      b.onLoad({ filter: /[\\/]src[\\/].*\.tsx?$/ }, async ({ path }) =>
        path.startsWith(src)
          ? {
              contents: short(path, await Bun.file(path).text(), of),
              loader: path.endsWith("x") ? "tsx" : "ts",
            }
          : undefined,
      );
    },
  };
}

/** For the sizes. Not counted: what only a page with a server's HTML asks for, by import(). */
export const takeover: BunPlugin = {
  name: "takeover",
  setup(b) {
    b.onResolve({ filter: /\/hydrate$/ }, (a) =>
      a.kind === "dynamic-import" ? { path: a.path, external: true } : undefined,
    );
  },
};

if (import.meta.main && process.argv.includes("--write")) {
  const had = await numbers(),
    lines = [...had].map(([says, n]) => `${n}. ${says}`);
  let n = Math.max(0, ...had.values());
  for (const says of await unnumbered()) lines.push(`${++n}. ${says}`);
  await Bun.write(list, `${HEAD}${lines.join("\n")}\n`);
  console.log(`ERRORS.md: ${lines.length} messages`);
}
