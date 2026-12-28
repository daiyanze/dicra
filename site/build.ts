/**
 * The documentation as files any web host can serve: data.json, the page, and for every version a frame that draws its components with its
 * own code. Versions are the git tags v0.1.0, v0.2.0 ..., the first stage before them, and what is not released yet.
 */
import { mkdir, rm, symlink } from "node:fs/promises";
import { join } from "node:path";
import { diffApi, diffSizes, diffVars, pending, splitNotes } from "./diff";
import { FRAMEWORKS, type Change, type SiteData } from "./model";
import { readCheckout, type Checkout } from "./read";

const root = join(import.meta.dir, "..");
/** Where the count begins: the first stage as it was merged, before anything was released. */
const FIRST = { version: "0.0.0", ref: "ae78826baaf5159609ae741d38c20919fb248ed3" };
export const REPO = "https://github.com/daiyanze/dicra";

async function git(...args: string[]): Promise<string | null> {
  const p = Bun.spawn(["git", "-C", root, ...args], { stdout: "pipe", stderr: "ignore" }),
    out = await new Response(p.stdout).text();
  return (await p.exited) ? null : out.trim();
}
const need = (out: string | null, what: string) => {
  if (out === null) throw new Error(what);
  return out;
};

async function bundle(options: Parameters<typeof Bun.build>[0]) {
  const out = await Bun.build({ target: "browser", minify: true, ...options });
  if (!out.success) throw new Error(out.logs.map(String).join("\n"));
}

/** The gallery of a checkout, drawn by its own code: frame.ts with "dicra" and the parts taken from there. */
async function frame(tree: string, out: string) {
  await bundle({
    entrypoints: [join(import.meta.dir, "frame.html")],
    outdir: out,
    naming: { entry: "index.[ext]", chunk: "[name]-[hash].[ext]", asset: "[name]-[hash].[ext]" },
    tsconfig: join(tree, "tsconfig.json"),
    jsx: { runtime: "automatic", importSource: "dicra", development: false },
    plugins: [
      {
        name: "checkout",
        setup(b) {
          b.onResolve({ filter: /^(dicra$|\.\.\/examples\/|\.\.\/src\/)/ }, (a) =>
            a.importer.startsWith(import.meta.dir)
              ? {
                  path:
                    a.path === "dicra"
                      ? join(tree, "src/index.ts")
                      : join(tree, a.path.slice(3)) + (/\.\w+$/.test(a.path) ? "" : ".tsx"),
                }
              : undefined,
          );
          // a theme that this version does not have yet
          b.onLoad({ filter: /[\\/]themes[\\/]\w+\.css$/ }, async (a) =>
            (await Bun.file(a.path).exists()) ? undefined : { contents: "", loader: "css" },
          );
        },
      },
    ],
  });
}

/** Writes the site to out, which is made anew. since: a commit to count from in place of the first stage. */
/** AGENTS.md and the pages it sends to, one after another as one text, its links to them kept inside. */
async function rules(text: (f: string) => Promise<string>) {
  const index = await text("AGENTS.md"),
    names = [...new Set([...index.matchAll(/\]\(agents\/([a-z]+)\.md\)/g)].map((m) => m[1]))];
  const pages = await Promise.all(names.map((n) => text(`agents/${n}.md`)));
  // a heading goes one level down, but not a # in code
  const down = (md: string, id: string) =>
    md.replace(/^# (.+)$/m, `## $1 {#${id}}`).replace(/^## (?!.*\{#)/gm, "### ");
  return [index.replace(/\]\(agents\/([a-z]+)\.md\)/g, "](#agents-$1)")]
    .concat(pages.map((p, i) => down(p, `agents-${names[i]}`)))
    .join("\n\n");
}

export async function buildSite(out: string, since?: string): Promise<SiteData> {
  const work = join(root, "dist/checkouts");
  await rm(out, { recursive: true, force: true });
  await rm(work, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const first = since ? { version: "0.0.0", ref: since } : FIRST;
  need(
    await git("rev-parse", "--verify", `${first.ref}^{commit}`),
    `The commit ${first.ref} is not in this clone, so there is nothing to compare with. Run git fetch --unshallow (in CI: fetch-depth: 0).`,
  );
  const tags = need(
    await git("tag", "--list", "v[0-9]*", "--sort=version:refname"),
    "git tag failed",
  )
    .split("\n")
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t));
  const released = [first, ...tags.map((t) => ({ version: t.slice(1), ref: t }))],
    frames: string[] = [],
    seen: { version: string; ref: string; is: Checkout }[] = [];
  try {
    for (const { version, ref } of released) {
      const tree = join(work, version);
      await mkdir(tree, { recursive: true });
      const tar = Bun.spawn(["git", "-C", root, "archive", ref], { stdout: "pipe" }),
        untar = Bun.spawn(["tar", "-x", "-C", tree], { stdin: tar.stdout });
      if ((await untar.exited) || (await tar.exited)) throw new Error(`git archive ${ref} failed`);
      await symlink(join(root, "node_modules"), join(tree, "node_modules"));
      seen.push({ version, ref, is: await readCheckout(tree) });
      await frame(tree, join(out, "v", version));
      frames.push(version);
    }
    const now = await readCheckout(root),
      last = released.at(-1)!,
      text = (name: string) => Bun.file(join(root, name)).text(),
      notes = splitNotes(await text("CHANGES.md"));
    const open = pending(
      notes,
      (JSON.parse(await text("package.json")) as { version: string }).version,
      released.map((v) => v.version),
    );
    // on the commit of a release there is nothing that is not released
    if (
      (await git("diff", "--quiet", last.ref, "--", "src", "examples/gallery")) === null ||
      !tags.length
    ) {
      seen.push({ version: open.version, ref: "HEAD", is: now });
      await frame(root, join(out, "v", open.version));
      frames.push(open.version);
    }
    const changes: Change[] = [],
      states = (c: Checkout) =>
        Object.entries(c.code).flatMap(([part, all]) =>
          Object.keys(all).map((s) => `${part}/${s}`),
        );
    for (const [i, b] of seen.entries()) {
      if (!i) continue;
      const a = seen[i - 1],
        late = b.ref === "HEAD",
        said = late ? open.notes : (notes[b.version] ?? ""),
        had = new Set(states(a.is));
      const log =
        (await git(
          "log",
          "--first-parent",
          "--merges",
          "--format=%s%x1f%b%x1e",
          `${a.ref}..${b.ref}`,
        )) ?? "";
      changes.unshift({
        version: b.version,
        from: a.version,
        day: need(await git("log", "-1", "--format=%cs", b.ref), "git log failed"),
        notes: said,
        ...(late && open.pending ? { pending: true as const } : {}),
        states: states(b.is).filter((s) => !had.has(s)),
        looks: a.is.looks.filter((l) => b.is.looks.includes(l)),
        api: diffApi(a.is.api, b.is.api, said),
        vars: diffVars(a.is.values, b.is.values),
        sizes: diffSizes(a.is.sizes, b.is.sizes),
        pulls: log.split("\x1e").flatMap((l) => {
          const m = /Merge pull request #(\d+)[^\x1f]*\x1f([^\n]*)/.exec(l);
          return m ? [{ number: Number(m[1]), title: m[2] || `#${m[1]}` }] : [];
        }),
      });
    }
    const uses = Object.fromEntries(
      await Promise.all(
        ["table", "filters", "charts"].map(async (part) => [
          part,
          Object.fromEntries(
            await Promise.all(
              FRAMEWORKS.map(async (f) => [
                f.id,
                (await text(`test/install/${f.id}/src/uses/${part}.${f.end}`)).trimEnd(),
              ]),
            ),
          ),
        ]),
      ),
    ) as SiteData["uses"];
    const data: SiteData = {
      version: seen.at(-1)!.version,
      day: need(await git("log", "-1", "--format=%cs"), "git log failed"),
      repo: REPO,
      api: now.api,
      code: now.code,
      heads: now.heads,
      vars: now.vars,
      sizes: now.sizes,
      docs: {
        agents: await rules(text),
        themes: await text("THEMES.md"),
        changes: await text("CHANGES.md"),
        frameworks: await text("FRAMEWORKS.md"),
        kits: await text("KITS.md"),
      },
      uses,
      changes,
      frames,
    };
    await Bun.write(join(out, "data.json"), JSON.stringify(data));
    await bundle({ entrypoints: [join(import.meta.dir, "index.html")], outdir: out });
    return data;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
