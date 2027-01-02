/**
 * The documentation as files any web host can serve: a folder for each language with the page and its data.json, a first page that leads to
 * one of them, and for every version a frame that draws its components with its own code. Versions are the git tags v0.1.0, v0.2.0 ..., the
 * first stage before them, and what is not released yet.
 */
import { cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diffApi, diffSizes, diffVars, lookAt, pending, splitNotes } from "./diff";
import { LANGS } from "./lang";
import { FRAMEWORKS, type Change, type SiteData } from "./model";
import { readCheckout, type Checkout } from "./read";
import { documents, readWords, sayApi, sayMarkdown } from "./translate";

const root = join(import.meta.dir, "..");
/** The files of each set that are there to be copied; app.tsx and data.ts stand in for the game. */
const SETS: Record<string, string[]> = {
  game: [...new Bun.Glob("*.{ts,tsx}").scanSync(join(root, "examples/sets/game"))]
    .filter((f) => f !== "app.tsx" && f !== "data.ts")
    .sort(),
};
/** The files of examples/blocks that are a page to copy. app.tsx only shows them. */
const BLOCKS = [...new Bun.Glob("*.tsx").scanSync(join(root, "examples/blocks"))]
  .map((f) => f.replace(".tsx", ""))
  .filter((id) => id !== "app")
  .sort();
/** Where the count begins: the first stage as it was merged, before anything was released. */
const FIRST = { version: "0.0.0", ref: "ae78826baaf5159609ae741d38c20919fb248ed3" };
export const REPO = "https://github.com/daiyanze/dicranum";

async function git(...args: string[]): Promise<string | null> {
  const p = Bun.spawn(["git", "-C", root, ...args], { stdout: "pipe", stderr: "ignore" }),
    out = await new Response(p.stdout).text();
  return (await p.exited) ? null : out.trim();
}
const need = (out: string | null, what: string) => {
  if (out === null) throw new Error(what);
  return out;
};

/** Which rotalacss a package.json asks for: none before the styles moved there. */
const stylesOf = (json: string) =>
  (JSON.parse(json) as { devDependencies?: Record<string, string> }).devDependencies?.rotalacss;

/** The styles a version was released with, where they are not the ones installed here: src/shapes and src/themes are links to rotalacss in it. */
async function ownStyles(tree: string) {
  const asked = stylesOf(await Bun.file(join(tree, "package.json")).text()),
    here = stylesOf(await Bun.file(join(root, "package.json")).text());
  if (!asked || asked === here) return;
  const tmp = await mkdtemp(join(tmpdir(), "rotalacss-"));
  try {
    await Bun.write(join(tmp, "package.json"), "{}");
    const add = Bun.spawn([process.execPath, "add", "--ignore-scripts", `rotalacss@${asked}`], {
      cwd: tmp,
      stdout: "ignore",
      stderr: "inherit",
    });
    if (await add.exited) throw new Error(`rotalacss@${asked} does not install`);
    for (const dir of ["shapes", "themes"]) {
      await rm(join(tree, "src", dir));
      await cp(join(tmp, "node_modules/rotalacss", dir), join(tree, "src", dir), {
        recursive: true,
      });
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

async function bundle(options: Parameters<typeof Bun.build>[0]) {
  const out = await Bun.build({ target: "browser", minify: true, ...options });
  if (!out.success) throw new Error(out.logs.map(String).join("\n"));
}

/** The gallery of a checkout, drawn by its own code: frame.ts with "dicranum" and the parts taken from there. */
async function frame(tree: string, out: string) {
  // the name it had then: it was "dicra" before 0.1.0, and its own files import it and its JSX by that
  const { name } = (await Bun.file(join(tree, "package.json")).json()) as { name: string };
  await bundle({
    entrypoints: [join(import.meta.dir, "frame.html")],
    outdir: out,
    naming: { entry: "index.[ext]", chunk: "[name]-[hash].[ext]", asset: "[name]-[hash].[ext]" },
    tsconfig: join(tree, "tsconfig.json"),
    jsx: { runtime: "automatic", importSource: name, development: false },
    plugins: [
      {
        name: "checkout",
        setup(b) {
          b.onResolve({ filter: /^(dicranum$|\.\.\/examples\/|\.\.\/src\/)/ }, (a) =>
            a.importer.startsWith(import.meta.dir)
              ? {
                  path:
                    a.path === "dicranum"
                      ? join(tree, "src/index.ts")
                      : join(tree, a.path.slice(3)) + (/\.\w+$/.test(a.path) ? "" : ".tsx"),
                }
              : undefined,
          );
          // a theme or a shape that this version does not have
          b.onLoad({ filter: /[\\/](themes|shapes)[\\/]\w+\.css$/ }, async (a) =>
            (await Bun.file(a.path).exists()) ? undefined : { contents: "", loader: "css" },
          );
        },
      },
    ],
  });
}

const TOP = { zh: '<html lang="zh-CN">', en: '<html lang="en">' },
  TITLE = { zh: "<title>dicranum 文档</title>", en: "<title>dicranum docs</title>" };

/** Writes the site to out, which is made anew. since: a commit to count from in place of the first stage. Gives what both languages share. */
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
      await ownStyles(tree);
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
      stylesOf(need(await git("show", `${last.ref}:package.json`), "git show failed")) !==
        stylesOf(await text("package.json")) ||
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
        asks: lookAt(said),
        ...(late && open.pending ? { pending: true as const } : {}),
        states: states(b.is).filter((s) => !had.has(s)),
        looks: a.is.looks.filter((l) => b.is.looks.includes(l)),
        api: diffApi(a.is.api, b.is.api, said),
        vars: diffVars(a.is.values, b.is.values),
        sizes: diffSizes(a.is.sizes, b.is.sizes),
        pulls: log.split("\x1e").flatMap((l) => {
          const m = /Merge pull request #(\d+)[^\x1f]*\x1f([^\n]*)/.exec(l);
          // titles from before the name changed
          const title = m?.[2].replace(/\bdicra\b/g, "dicranum");
          return m ? [{ number: Number(m[1]), title: title || `#${m[1]}` }] : [];
        }),
      });
    }
    const uses = Object.fromEntries(
      await Promise.all(
        ["table", "extras", "filters", "charts", "chat", "agent"].map(async (part) => [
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
    const blocks = Object.fromEntries(
      await Promise.all(
        BLOCKS.map(async (id) => [id, (await text(`examples/blocks/${id}.tsx`)).trimEnd()]),
      ),
    ) as SiteData["blocks"];
    const sets = Object.fromEntries(
      await Promise.all(
        Object.entries(SETS).map(async ([set, files]) => [
          set,
          Object.fromEntries(
            await Promise.all(
              files.map(async (f) => [
                f.replace(/\.tsx?$/, ""),
                (await text(`examples/sets/${set}/${f}`)).trimEnd(),
              ]),
            ),
          ),
        ]),
      ),
    ) as SiteData["sets"];
    const docs = await documents(text),
      data: SiteData = {
        version: seen.at(-1)!.version,
        day: need(await git("log", "-1", "--format=%cs"), "git log failed"),
        repo: REPO,
        api: now.api,
        code: now.code,
        heads: now.heads,
        vars: now.vars,
        sizes: now.sizes,
        docs,
        uses,
        blocks,
        sets,
        changes,
        frames,
      };
    // comments and documents are written in English, CHANGES.md in Chinese: each language has the other one's translated
    const { zh, en } = await readWords();
    const said = {
      zh: {
        ...data,
        ...sayApi(data, zh.api),
        docs: Object.fromEntries(
          Object.entries(docs).map(([name, md]) => [
            name,
            sayMarkdown(md, zh[name as keyof typeof docs]),
          ]),
        ),
      },
      en: {
        ...data,
        changes: changes.map((c) => ({ ...c, notes: sayMarkdown(c.notes, en.changes) })),
      },
    };
    await bundle({
      entrypoints: [join(root, "examples/blocks/index.html")],
      outdir: join(out, "blocks"),
    });
    for (const set of Object.keys(SETS))
      await bundle({
        entrypoints: [join(root, `examples/sets/${set}/index.html`)],
        outdir: join(out, "sets", set),
      });
    await bundle({ entrypoints: [join(import.meta.dir, "index.html")], outdir: join(out, "zh") });
    await cp(join(out, "zh"), join(out, "en"), { recursive: true });
    for (const { id, lang } of LANGS) {
      const page = Bun.file(join(out, id, "index.html")),
        html = await page.text();
      if (!html.includes(TOP.zh)) throw new Error(`site/index.html does not begin with ${TOP.zh}`);
      await Bun.write(
        page,
        html
          .replace(TOP.zh, TOP[id])
          .replace(TITLE.zh, TITLE[id])
          .replace(
            "</head>",
            `${LANGS.map((l) => `<link rel="alternate" hreflang="${l.lang}" href="../${l.id}/">`).join("")}</head>`,
          ),
      );
      await Bun.write(join(out, id, "data.json"), JSON.stringify(said[id]));
    }
    await cp(join(import.meta.dir, "first.html"), join(out, "index.html"));
    await cp(join(import.meta.dir, "_headers"), join(out, "_headers"));
    return data;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
