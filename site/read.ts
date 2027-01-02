/**
 * What a checkout of dicranum says about itself: every export of src/index.ts with its members, the code of every state in the gallery, the
 * variables, the sizes. The types are read by TypeScript itself, so nothing here is written twice.
 */
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { SyntaxKind, type Node } from "typescript/ast";
import { API, type Checker, type Project, type Symbol as Sym } from "typescript/async";
import type { Api, Code, Export, Member } from "./model";

const OPTIONAL = 1 << 24,
  ALIAS = 1 << 21,
  FUNCTION = 16,
  CLASS = 32,
  INTERFACE = 64,
  TYPE_ALIAS = 1 << 19,
  FULL_TEXT = 1;
export interface Checkout {
  api: Api;
  code: Record<string, Record<string, Code>>;
  heads: Record<string, string>;
  vars: Record<string, string[]>;
  /** The names of its themes. */ looks: string[];
  values: Record<string, string>;
  sizes: Record<string, number>;
}

const one = (s: string) => s.replace(/\s+/g, " ").trim();
/** A type on one line, without what the formatter adds when it breaks one: a "|" in front, a comma or a semicolon at the end. */
const oneType = (s: string) =>
  one(s)
    .replace(/(^|[=:(<] ?)\| /g, "$1")
    .replace(/([(<\[]) /g, "$1")
    .replace(/,? ([)\]>])/g, "$1")
    .replace(/;? }/g, " }");
/** A piece of a file as if it stood at the left edge: without the indent of the line it begins in, or of that many places. */
const flush = (file: string, n: Node, indent?: number) => {
  const text = n.getText(),
    start = n.end - text.length,
    by = indent ?? /^ */.exec(file.slice(file.lastIndexOf("\n", start - 1) + 1))![0].length;
  return by ? text.replace(new RegExp(`\\n {1,${by}}`, "g"), "\n") : text;
};
/** The text of a comment without its stars. */
const plain = (s: string) =>
  s
    .replace(/^\/\*\*?|\*\/$/g, "")
    .split("\n")
    .map((l) => l.replace(/^\s*\* ?/, ""))
    .join("\n")
    .trim();
const text = async (path: string) => {
  const f = Bun.file(path);
  return (await f.exists()) ? f.text() : "";
};
const kids = (n: Node) => {
  const out: Node[] = [];
  n.forEachChild((c) => {
    out.push(c);
  });
  return out;
};

/** From a path as TypeScript keys it, all lower case on a Mac or Windows, to the file under src/ as it is written; null for one that is elsewhere. */
export function filesOf(src: string, files: Iterable<string>) {
  const known = new Map([...files].map((f) => [`${src}/${f}`.toLowerCase(), f]));
  return (path: string) => known.get(path.toLowerCase()) ?? null;
}

/** What a component's first parameter falls back on: { id = "x", filters: where = "head" }. */
function defaults(fn: Node | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  const find = (n: Node): Node | undefined => {
    for (const c of kids(n)) {
      if (c.kind === SyntaxKind.Parameter) return c;
      if (c.kind === SyntaxKind.ArrowFunction) return find(c);
    }
  };
  const pattern =
    fn && kids(find(fn) ?? fn).find((c) => c.kind === SyntaxKind.ObjectBindingPattern);
  for (const el of pattern ? kids(pattern) : []) {
    const m = /^(\w+)(?:\s*:\s*\w+)?\s*=\s*([\s\S]+)$/.exec(el.getText());
    // one that is counted up is no value to tell
    if (m && !m[2].includes("++")) out[m[1]] = one(m[2]);
  }
  return out;
}

async function readApi(root: string, project: Project): Promise<Api> {
  const c: Checker = project.checker,
    src = join(root, "src"),
    fileOf = filesOf(src, new Bun.Glob("**/*.{ts,tsx}").scanSync(src)),
    api: Api = {};
  // what is not for every page has an entry of its own; versions from before it do not have that file
  const entries: [
    from: string | undefined,
    file: Awaited<ReturnType<typeof project.program.getSourceFile>>,
  ][] = [
    [undefined, await project.program.getSourceFile(join(src, "index.ts"))],
    ["dicranum/game", await project.program.getSourceFile(join(src, "game.ts"))],
  ];
  const members = async (props: readonly Sym[], first: Record<string, string>) => {
    const out: Record<string, Member> = {};
    let html = false;
    for (const p of props) {
      const d = p.declarations[0],
        file = d && fileOf(String(d.path));
      if (!d || !file || file === "jsx-runtime.ts") {
        html ||= file === "jsx-runtime.ts";
        continue;
      }
      const node = await d.resolve(project),
        written =
          node && /^(?:readonly\s+)?[\w$"'-]+\??\s*:\s*([\s\S]+?);?$/.exec(node.getText().trim());
      const doc = one(await p.getDocumentationComment(c));
      out[p.name] = {
        type: written
          ? oneType(written[1])
          : node && /[;)}]$/.test(node.getText()) && node.kind === SyntaxKind.MethodSignature
            ? oneType(node.getText()).replace(/;$/, "")
            : oneType(await c.typeToString(await c.getTypeOfSymbol(p), undefined, FULL_TEXT)),
        ...(p.flags & OPTIONAL ? { optional: true as const } : {}),
        ...(first[p.name] ? { first: first[p.name] } : {}),
        ...(doc ? { doc } : {}),
      };
    }
    return { members: out, ...(html ? { html: true as const } : {}) };
  };
  const all = [];
  for (const [from, file] of entries)
    if (file)
      for (const e of await c.getExportsOfModule((await c.getSymbolAtLocation(file))!))
        all.push([from, e] as const);
  for (const [from, e] of all) {
    const s = e.flags & ALIAS ? await c.getAliasedSymbol(e) : e,
      d = s.declarations[0],
      node = await d.resolve(project);
    const doc = one(await s.getDocumentationComment(c)),
      base = {
        file: fileOf(String(d.path))!.replace(/\.tsx?$/, ""),
        ...(from ? { from } : {}),
        ...(doc ? { doc } : {}),
      };
    let x: Export;
    if (s.flags & INTERFACE || s.flags & CLASS) {
      const m = await members(await c.getPropertiesOfType(await c.getDeclaredTypeOfSymbol(s)), {});
      x = {
        ...base,
        kind: s.flags & CLASS ? "value" : "type",
        sig: oneType(
          node!
            .getText()
            .replace(/^(export|declare)\s+/g, "")
            .split("{")[0],
        ),
        ...m,
      };
    } else if (s.flags & TYPE_ALIAS)
      x = {
        ...base,
        kind: "type",
        sig: oneType(
          node!
            .getText()
            .replace(/^export\s+/, "")
            .replace(/;$/, ""),
        ),
      };
    else {
      const type = await c.getTypeOfSymbol(s),
        sigs = await c.getSignaturesOfType(type, 0),
        params = sigs[0] ? await sigs[0].getParameters() : [];
      const sig = oneType(await c.typeToString(type, undefined, FULL_TEXT));
      if (
        /^[A-Z][a-z]/.test(e.name) &&
        sigs.length &&
        /(^components\/|^jsx-runtime$|^list$|^parts$)/.test(base.file) &&
        params.length === 1
      )
        x = {
          ...base,
          kind: "component",
          sig: `<${e.name}>`,
          ...(await members(
            await c.getPropertiesOfType(await c.getTypeOfSymbol(params[0])),
            defaults(node),
          )),
        };
      else x = { ...base, kind: sigs.length || s.flags & FUNCTION ? "function" : "value", sig };
    }
    api[e.name] = x;
  }
  return api;
}

/** The states in examples/gallery/parts.tsx as they are written there, by part and name. */
async function readCode(
  root: string,
  project: Project,
): Promise<Record<string, Record<string, Code>>> {
  const file = await project.program.getSourceFile(join(root, "examples/gallery/parts.tsx")),
    out: Record<string, Record<string, Code>> = {};
  if (!file) return out;
  const top = new Map<string, { text: string; at: number }>();
  let parts: Node | undefined;
  for (const s of kids(file as unknown as Node)) {
    const m = /^(?:export\s+)?(?:const|function)\s+(\w+)/.exec(s.getText());
    if (!m) continue;
    if (m[1] === "PARTS") {
      const list = (n: Node): Node | undefined =>
        n.kind === SyntaxKind.ArrayLiteralExpression ? n : kids(n).map(list).find(Boolean);
      parts = list(s);
    }
    // "const a = 1, b = 2" gives two names to the same text. Of several each stands two places in, the first too, though its line does not
    else if (s.kind === SyntaxKind.VariableStatement) {
      const all = kids(kids(s).find((n) => n.kind === SyntaxKind.VariableDeclarationList)!);
      for (const decl of all)
        top.set(/^\w+/.exec(decl.getText())![0], {
          text: `const ${flush(file.text, decl, all.length > 1 ? 2 : undefined)};`,
          at: decl.pos,
        });
    } else top.set(m[1], { text: s.getText(), at: s.pos });
  }
  const uses = (code: string, seen = new Set<string>()) => {
    for (const w of code.replace(/"[^"\n]*"/g, "").match(/[A-Za-z_$][\w$]*/g) ?? [])
      if (top.has(w) && !seen.has(w)) {
        seen.add(w);
        uses(top.get(w)!.text, seen);
      }
    return seen;
  };
  const prop = (o: Node, name: string) => {
    const p = kids(o).find(
      (n) => n.kind === SyntaxKind.PropertyAssignment && kids(n)[0].getText() === name,
    );
    return p && kids(p)[1];
  };
  const str = (n: Node | undefined) => (n ? String(JSON.parse(n.getText())) : "");
  for (const p of parts ? kids(parts) : []) {
    const states = (out[str(prop(p, "id"))] = {} as Record<string, Code>);
    for (const s of kids(prop(p, "states")!)) {
      const drawn = kids(prop(s, "draw")!).at(-1)!,
        code = flush(
          file.text,
          drawn.kind === SyntaxKind.ParenthesizedExpression ? kids(drawn)[0] : drawn,
        );
      states[str(prop(s, "name"))] = {
        code,
        uses: [...uses(code)]
          .map((n) => top.get(n)!)
          .sort((a, b) => a.at - b.at)
          .map((x) => x.text)
          .join("\n"),
      };
    }
  }
  return out;
}

const values = (css: string) =>
  Object.fromEntries(
    [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)/g)].map(
      (m) => [m[1], one(m[2]).replace(/,(?! )/g, ", ")],
    ),
  );

export async function readCheckout(root: string): Promise<Checkout> {
  const src = join(root, "src"),
    heads: Record<string, string> = {},
    vars: Record<string, string[]> = {},
    set: Record<string, string> = {};
  for (const f of [...new Bun.Glob("**/*.{ts,tsx}").scanSync(src)].sort()) {
    const m = /^\/\*\*[\s\S]*?\*\//.exec(await text(join(src, f)));
    if (m) heads[f.replace(/\.tsx?$/, "")] = plain(m[0]);
  }
  for (const f of (await readdir(join(src, "shapes")))
    .filter((f) => f !== "all.css" && f !== "data.css")
    .sort()) {
    // each shape lists its own variables in one rule: THEMES.md
    vars[f.replace(".css", "")] = Object.keys(
      values(
        /:where\(\[data-ui\]\)\s*\{([^}]*)\}/.exec(await text(join(src, "shapes", f)))?.[1] ?? "",
      ),
    );
  }
  for (const v of Object.values(vars).flat()) set[v] = "a component's own";
  const looks = (await readdir(join(src, "themes"))).map((f) => f.replace(".css", "")).sort();
  for (const f of looks)
    for (const [k, v] of Object.entries(values(await text(join(src, "themes", `${f}.css`)))))
      set[`${k} · ${f}`] = v;
  const ts = new API({ cwd: root });
  try {
    const index = join(src, "index.ts"),
      parts = join(root, "examples/gallery/parts.tsx");
    const shot = await ts.createSnapshot({
      openFiles: (await Bun.file(parts).exists()) ? [index, parts] : [index],
    });
    const project = shot
      .getProjects()
      .find((p) => p.configFileName === join(root, "tsconfig.json"));
    if (!project) throw new Error(`${root}: TypeScript found no project for src/index.ts`);
    return {
      api: await readApi(root, project),
      code: await readCode(root, project),
      heads,
      vars,
      looks,
      values: set,
      sizes: JSON.parse((await text(join(root, "size.json"))) || "{}") as Record<string, number>,
    };
  } finally {
    await ts.close();
  }
}
