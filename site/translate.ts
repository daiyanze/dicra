/**
 * The two languages of what the site reads from the source. The comments and most of the documents are written in English, CHANGES.md in
 * Chinese. What each says in the other language is in site/translations/, one file for each document, from a piece of the text (a heading, a
 * paragraph, a point of a list, a row of a table) to its translation. Code is never translated.
 *
 * A piece that changes is no longer found: the site shows it as it was written, and test/site.test.ts fails until bun run translate has put its
 * new text in the file and somebody has translated it.
 */
import { join } from "node:path";
import { slugify } from "../src/markdown";
import type { Api, SiteData } from "./model";
import { PART_PAGES } from "./parts";
import { blocks } from "./words";

/** What the site reads, by the language it is translated into; each has a file site/translations/<name>.json. */
const FILES = {
  zh: ["api", "rules", "themes", "frameworks", "kits"],
  en: ["changes"],
} as const;
export type Name = (typeof FILES)["zh" | "en"][number];
export type Words = Record<string, string>;
/** Gives the translation of a piece. */
export type Say = (piece: string) => string;

const ITEM = /^(\s*(?:[-*]|\d+\.) )(.*)$/;
/** Nothing but code, names and signs. */
const silent = (s: string) =>
  !/[a-z\u4e00-\u9fff]{2}/i.test(s.replace(/`[^`]*`|\]\([^)]*\)|(?<!\w)\.[a-z-]+|<\w+>/g, ""));

/** A Markdown text with each piece said by say. A heading keeps the address it has in the language it was written in. */
export function sayMarkdown(md: string, say: Say): string {
  const out: string[] = [],
    lines = md.split("\n"),
    put = (s: string) => (silent(s) ? s : say(s));
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i],
      heading = /^(#+) (.*?)(?:\s*\{#([\w-]+)\})?$/.exec(l),
      item = ITEM.exec(l);
    if (/^\s*```/.test(l)) {
      do out.push(lines[i++]);
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i]));
      out.push(lines[i] ?? "");
    } else if (!l.trim() || /^\|[\s:|-]+\|$/.test(l)) out.push(l);
    else if (heading) {
      const [, level, text, own] = heading;
      out.push(`${level} ${put(text)} {#${own ?? slugify(text.replace(/[`<>]/g, ""))}}`);
    } else if (l.startsWith("|"))
      out.push(
        l
          .split(/(?<!\\)\|/)
          .map((c) => (c.trim() ? ` ${put(c.trim())} ` : c))
          .join("|"),
      );
    else {
      const all = [item ? item[2] : l.trim()];
      while (
        lines[i + 1]?.trim() &&
        !/^(\s*```|#+ |\|)/.test(lines[i + 1]) &&
        !ITEM.test(lines[i + 1])
      )
        all.push(lines[++i].trim());
      out.push((item?.[1] ?? "") + put(all.join(" ")));
    }
  }
  return out.join("\n");
}

/** The comments at the top of the files that a page of a component shows, and what the exports and their members say. */
export function sayApi(d: { api: Api; heads: Record<string, string> }, say: Say) {
  const doc = <T extends { doc?: string }>(x: T): T =>
    x.doc && !silent(x.doc) ? { ...x, doc: say(x.doc) } : x;
  return {
    heads: Object.fromEntries(
      Object.entries(d.heads)
        .filter(([f]) => PART_PAGES.some((p) => p.files.includes(f)))
        .map(([f, text]) => [
          f,
          blocks(text)
            .map((b) =>
              b.code ? b.text.replace(/^(?=.)/gm, "  ") : silent(b.text) ? b.text : say(b.text),
            )
            .join("\n\n"),
        ]),
    ),
    api: Object.fromEntries(
      Object.entries(d.api).map(([name, e]) => [
        name,
        {
          ...doc(e),
          ...(e.members
            ? {
                members: Object.fromEntries(Object.entries(e.members).map(([k, m]) => [k, doc(m)])),
              }
            : {}),
        },
      ]),
    ) as Api,
  };
}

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

/** The documents of the repository that are pages of the site, as they are written. */
export async function documents(text: (f: string) => Promise<string>): Promise<SiteData["docs"]> {
  return {
    rules: await rules(text),
    themes: await text("THEMES.md"),
    frameworks: await text("FRAMEWORKS.md"),
    kits: await text("KITS.md"),
  };
}

const fileOf = (name: Name) => join(import.meta.dir, "translations", `${name}.json`);
const readFile = (name: Name): Promise<Words> => Bun.file(fileOf(name)).json();
/** The translations, by language and document. A piece without one is given back as it is. */
export async function readWords() {
  const say = async (name: Name) => {
    const words = await readFile(name);
    return (piece: string) => words[piece] || piece;
  };
  return {
    zh: {
      api: await say("api"),
      rules: await say("rules"),
      themes: await say("themes"),
      frameworks: await say("frameworks"),
      kits: await say("kits"),
    },
    en: { changes: await say("changes") },
  };
}

/**
 * The files of site/translations as they should be now: every piece the source has, in its order, with its translation, or "" where nobody has
 * written one. missing lists
 * those, gone the pieces of a file that the source no longer has.
 */
export async function checkWords(
  checkout: { api: Api; heads: Record<string, string> },
  text: (f: string) => Promise<string>,
) {
  const docs = await documents(text),
    changes = await text("CHANGES.md");
  const of = (name: Name, say: Say) =>
    name === "api"
      ? sayApi(checkout, say)
      : sayMarkdown(name === "changes" ? changes : docs[name], say);
  return Promise.all(
    Object.values(FILES)
      .flat()
      .map(async (name) => {
        const words = await readFile(name),
          now: Words = {};
        of(name, (piece) => {
          now[piece] = words[piece] ?? "";
          return piece;
        });
        return {
          name,
          file: fileOf(name),
          now,
          missing: Object.keys(now).filter((p) => !now[p]),
          gone: Object.keys(words).filter((p) => !(p in now)),
        };
      }),
  );
}
