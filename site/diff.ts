/** What changed from one version to the next: names, members, variables, sizes. Plain data in and out. */
import type { Api, ApiChange, Export, Line, SizeChange } from "./model";

const CARE = { care: true } as const;
/** The member's line as a reader would write it. */
const said = (m: { type: string; optional?: true; first?: string }) =>
  `${m.type}${m.first ? ` = ${m.first}` : ""}${m.optional ? " (optional)" : ""}`;

/** "a | (() => b)" in its parts. */
function either(type: string): string[] {
  const out = [""];
  let deep = 0;
  for (const c of type) {
    if ("([{<".includes(c)) deep++;
    else if (")]}".includes(c) || (c === ">" && !out.at(-1)!.endsWith("="))) deep--;
    if (c === "|" && !deep) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map((s) => s.trim());
}
/** Everything that could be given before still can be. */
const wider = (was: string, now: string) => {
  const all = either(now);
  return either(was).every(
    (t) => all.includes(t) || (all.includes("Child") && (t === "string" || t === "number")),
  );
};

function lines(name: string, a: Export, b: Export): Line[] {
  // what a page hands in may grow; what it is given may not
  const given = b.kind === "component" || /(Props|Options)$/.test(name);
  const out: Line[] = [],
    was = a.members ?? {},
    now = b.members ?? {};
  for (const key of new Set([...Object.keys(was), ...Object.keys(now)])) {
    const x = was[key],
      y = now[key];
    if (!x) out.push({ what: "added", name: key, now: said(y), ...(y.optional ? {} : CARE) });
    else if (!y) out.push({ what: "removed", name: key, was: said(x), ...CARE });
    // to leave it out where it had to be written breaks nobody
    else if (said(x) !== said(y))
      out.push({
        what: "changed",
        name: key,
        was: said(x),
        now: said(y),
        ...((x.type === y.type || (given && wider(x.type, y.type))) &&
        x.first === y.first &&
        (y.optional || !x.optional)
          ? {}
          : CARE),
      });
  }
  if (a.sig !== b.sig) out.push({ what: "changed", name: "", was: a.sig, now: b.sig, ...CARE });
  return out;
}

/** notes: the words of CHANGES.md for this version, to see which changes they leave out. */
export function diffApi(was: Api, now: Api, notes = ""): ApiChange[] {
  const out: ApiChange[] = [],
    told = (name: string) => names(notes, name);
  for (const name of new Set([...Object.keys(was), ...Object.keys(now)])) {
    // the props of a component are told with the component
    if (
      name.endsWith("Props") &&
      (now[name.slice(0, -5)] ?? was[name.slice(0, -5)])?.kind === "component"
    )
      continue;
    const a = was[name],
      b = now[name],
      x = b ?? a,
      base = { name, kind: x.kind, file: x.file, told: told(name) };
    if (!a) out.push({ ...base, what: "added", lines: [] });
    else if (!b) out.push({ ...base, what: "removed", lines: [], ...CARE });
    else {
      const l = lines(name, a, b);
      if (l.length)
        out.push({ ...base, what: "changed", lines: l, ...(l.some((i) => i.care) ? CARE : {}) });
    }
  }
  const kinds = ["component", "function", "value", "type"];
  return out.sort(
    (a, b) =>
      Number(b.care ?? 0) - Number(a.care ?? 0) ||
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      a.name.localeCompare(b.name),
  );
}

/** Variables by name, or the values a theme gives them. */
export function diffVars(was: Record<string, string>, now: Record<string, string>): Line[] {
  const out: Line[] = [];
  for (const name of [...new Set([...Object.keys(was), ...Object.keys(now)])].sort()) {
    const a = was[name],
      b = now[name];
    if (a === b) continue;
    out.push(
      a === undefined
        ? { what: "added", name, now: b }
        : b === undefined
          ? { what: "removed", name, was: a, ...CARE }
          : { what: "changed", name, was: a, now: b },
    );
  }
  return out;
}

export const diffSizes = (was: Record<string, number>, now: Record<string, number>): SizeChange[] =>
  [...new Set([...Object.keys(was), ...Object.keys(now)])]
    .filter((k) => was[k] !== now[k])
    .map((name) => ({ name, was: was[name] ?? null, now: now[name] ?? null }));

/** CHANGES.md by version: "## 0.1.0 · 2027-01-05" and what follows it. "## 未发布" is next. */
export function splitNotes(md: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of md.split(/^## /m).slice(1)) {
    const end = part.indexOf("\n"),
      head = (end < 0 ? part : part.slice(0, end)).trim();
    out[head.startsWith("未发布") ? "next" : head.split(/\s/)[0].replace(/^v/, "")] =
      end < 0 ? "" : part.slice(end + 1).trim();
  }
  return out;
}

/**
 * What is not released yet, as a version. Between the day a number is written in package.json and CHANGES.md and the day its tag is set, the
 * changes are already that version's: they have its number and its words.
 */
export function pending(
  notes: Record<string, string>,
  number: string,
  released: readonly string[],
): { version: string; notes: string; pending?: true } {
  const next = notes.next ?? "";
  return released.includes(number) || notes[number] === undefined
    ? { version: "next", notes: next }
    : { version: number, notes: [next, notes[number]].filter(Boolean).join("\n\n"), pending: true };
}

/** The points of a list in Markdown, each on one line. */
export function points(md: string): string[] {
  const out: string[] = [];
  let open = false;
  for (const l of md.split("\n")) {
    if (/^[-*] /.test(l)) {
      out.push(l.slice(2).trim());
      open = true;
    } else if (open && /^\s+\S/.test(l)) out[out.length - 1] += ` ${l.trim()}`;
    else open = false;
  }
  return out;
}
/** Text that has the name as a whole word. */
export const names = (text: string, name: string) =>
  new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(text);
/** How a point begins that asks the reader to look at something the types do not show. */
const LOOK_AT = /^(?:要核对[：:]|To check:)\s*/;
export const lookAt = (md: string) =>
  points(md)
    .filter((p) => LOOK_AT.test(p))
    .map((p) => p.replace(LOOK_AT, "").replace(/^[a-z]/, (c) => c.toUpperCase()));
