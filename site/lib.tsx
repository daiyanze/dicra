/** What the pages share: the data, the look, drawing a page with its contents beside it, code, members and changes as lists. */
import { createLoader, docHref, Html, listen, markdown, onMount, render, signal, store, type Child, type TableWords } from "dicra";
import type { Export, Line, SiteData } from "./model";
import { between } from "./words";

const loader = createLoader();
/** The page's own folder may be anywhere, so the address is a relative one. */
export const data = () => loader.load<SiteData>("./data.json");

export const LOOKS = { ui: ["quiet", "ticket"], theme: ["", "light", "dark"], density: ["compact", "normal", "roomy"] } as const;
export type LookKey = keyof typeof LOOKS;
const SAYS: Record<string, string> = { "": "跟随系统", light: "浅色", dark: "深色", compact: "紧凑", normal: "正常", roomy: "宽松" };
const kept = (k: LookKey, first: string) => { const v = store.get(k) ?? first; return (LOOKS[k] as readonly string[]).includes(v) ? v : first; };
/** The three attributes on <html>, on each component shown, and in the frames of the versions. The site's own look does not follow ui and density. */
export const look = signal<Record<LookKey, string>>({ ui: kept("ui", "quiet"), theme: kept("theme", ""), density: kept("density", "normal") });
/** One of the three, to choose. It stands beside what it changes. */
export const Pick = ({ k, label }: { k: LookKey; label: string }) => (
  <label class="pick"><span>{label}</span><select value={look.peek()[k]} onChange={(e) => { const v = e.currentTarget.value; store.set(k, v); look.value = { ...look.peek(), [k]: v }; }}>{LOOKS[k].map((v) => <option value={v}>{SAYS[v] ?? v}</option>)}</select></label>
);
export const Picks = () => <div class="picks"><Pick k="ui" label="主题" /><Pick k="density" label="疏密" /></div>;
/** A component in the look that is chosen, on the site's page. */
export const Specimen = ({ children, still }: { children: Child; still?: boolean }) => <div class="specimen" inert={still} data-ui={() => look.value.ui} data-density={() => look.value.density}>{children}</div>;

export const frame: { outlet?: HTMLElement } = {};
export function show(title: string, page: () => Child) {
  render(frame.outlet!, () => { const drawn = page(); onMount(() => { document.title = `${title} · dicra 文档`; }); return drawn; });
}

export interface Part { id: string; label: string; under?: { id: string; label: Child }[] }
/** A page and, at its right, the parts of it. The part that is being read is marked. */
export function Page({ head, parts, children }: { head: Child; parts: Part[]; children: Child }) {
  const at = signal(parts[0]?.id), ids = parts.flatMap((p) => [p.id, ...(p.under ?? []).map((u) => u.id)]);
  const Link = ({ id, label }: { id: string; label: Child }) => <a href={`#${id}`} aria-current={() => (at.value === id ? "true" : undefined)}>{label}</a>;
  onMount(() => {
    const box = frame.outlet!;
    const mark = () => { const top = box.getBoundingClientRect().top + 96; let last = ids[0]; for (const id of ids) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= top) last = id; } at.value = last; };
    listen(box, "scroll", mark, { passive: true });
  });
  return <div class="page">
    <div class="page-body">{head}{children}</div>
    {parts.length > 1 && <nav class="toc" aria-label="这一页的内容"><ul>{parts.map((p) => <li><Link {...p} />{p.under && p.under.length > 0 && <ul>{p.under.map((u) => <li><Link {...u} /></li>)}</ul>}</li>)}</ul></nav>}
  </div>;
}

export const versionName = (v: string) => (v === "next" ? "未发布" : v === "0.0.0" ? "第一阶段" : v);
export const KIND = { component: "组件", function: "函数", type: "类型", value: "值" } as const;
export const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const TOKENS = /(\/\*[\s\S]*?\*\/|(?<![:"'\w])\/\/[^\n]*|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(?<=<\/?)([A-Za-z][\w.-]*)|\b(import|export|from|const|let|function|return|type|interface|extends|async|await|new|if|else|for|of|in|null|true|false|undefined|void|string|number|boolean|readonly|unknown)\b/g;
const CLASS = ["c-note", "c-text", "c-tag", "c-word"];
/** Code as text and coloured words: comments, strings, tags and the language's own words. */
function coloured(code: string): Child[] {
  const out: Child[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKENS)) { out.push(code.slice(at, m.index), <span class={CLASS[m.slice(1).findIndex((g) => g !== undefined)]}>{m[0]}</span>); at = m.index + m[0].length; }
  return [...out, code.slice(at)];
}
export function Code({ children }: { children: string }) {
  const said = signal("复制");
  const copy = async () => { try { await navigator.clipboard.writeText(children); said.value = "已复制"; } catch { said.value = "没能复制"; } setTimeout(() => { said.value = "复制"; }, 1600); };
  return <div class="code"><pre tabindex="0" lang="en">{coloured(children)}</pre><button type="button" class="copy" onClick={copy}><span aria-live="polite">{() => said.value}</span></button></div>;
}

/** The comment at the top of a file: lines set in are code, the others text. */
export function Prose({ text }: { text: string }) {
  const blocks: { code: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const last = blocks.at(-1), code = /^\s{2,}/.test(line);
    if (!line.trim()) { if (last?.code) last.lines.push(""); else if (last?.lines.length) blocks.push({ code: false, lines: [] }); }
    else if (last && (last.code === code || !last.lines.length)) { last.code = code; last.lines.push(line); }
    else blocks.push({ code, lines: [line] });
  }
  return <div class="prose" lang="en">{blocks.filter((b) => b.lines.length).map((b) => b.code ? <Code>{b.lines.map((l) => l.replace(/^ {2}/, "")).join("\n").trimEnd()}</Code> : <p>{b.lines.join(" ")}</p>)}</div>;
}

/** Markdown of the repository, and its headings for the contents. A link to a file that has a page here leads to it, any other to the repository. */
export function read(md: string, repo: string) {
  const HERE: Record<string, string> = { "AGENTS.md": "/rules", "THEMES.md": "/themes", "CHANGES.md": "/changes" };
  return markdown(md, { dropTitle: true, link: (h) => HERE[h] ?? (/^(https?:|#|\/|mailto:)/.test(h) ? h : `${repo}/blob/main/${docHref(h, "").replace(/^\//, "")}`) });
}
export const Text = ({ html, lang }: { html: string; lang?: string }) => (
  <div class="text" lang={lang} ref={(el) => onMount(() => { for (const c of el.querySelectorAll("pre")) { const at = document.createElement("div"); c.replaceWith(at); render(at, () => <Code>{c.textContent!}</Code>); } })}><Html html={html} /></div>
);

export function Members({ of }: { of: Export }) {
  const all = Object.entries(of.members ?? {}), firsts = all.some(([, m]) => m.first);
  return <>
    {!of.members ? <Code>{of.sig}</Code> : all.length > 0 && <div class="scroll" tabindex="0" role="group" aria-label="参数"><table class="list members">
      <thead><tr><th>名字</th><th>类型</th>{firsts && <th>默认</th>}<th>说明</th></tr></thead>
      <tbody>{all.map(([name, m]) => <tr><th scope="row"><code>{name}</code>{!m.optional && <span class="must">必填</span>}</th><td><code>{m.type}</code></td>{firsts && <td class="first">{m.first && <code>{m.first}</code>}</td>}<td lang="en">{m.doc}</td></tr>)}</tbody>
    </table></div>}
    {of.html && <p class="quiet">还可以写对应 HTML 标签的属性。</p>}
  </>;
}

const SIGN = { added: "新增", removed: "删掉", changed: "改了" } as const;
export const what = (w: Line["what"]) => SIGN[w];
/** One of the two, with the words that are only in it marked. */
const Marked = ({ l, side }: { l: Line; side: "was" | "now" }) => (
  <code>{l.was && l.now ? between(l.was, l.now).filter((b) => b.in === "both" || b.in === side).map((b) => (b.in === "both" ? b.text : <mark>{b.text}</mark>)) : l[side]}</code>
);
export const Lines = ({ of }: { of: readonly Line[] }) => (
  <ul class="delta">{of.map((l) => <li>{l.name && <p><code>{l.name}</code> <span class="quiet">{what(l.what)}</span></p>}
    {l.was && <del><Marked l={l} side="was" /></del>}
    {l.now && <ins><Marked l={l} side="now" /></ins>}</li>)}</ul>
);

const n = (x: number) => x.toLocaleString("zh-CN");
export const TABLE_WORDS: Partial<TableWords> = {
  filter: (label) => `筛选${label}`, all: "全部", search: "搜索", loading: "加载中", noMatch: "没有匹配的", clear: "清除", clearAll: "全部清除", remove: (x) => `去掉 ${x}`, more: (a, b) => `${n(a)} / ${n(b)}，继续输入可以找到其他的`,
  rows: (a, b, of) => (of ? `第 ${n(a)}–${n(b)} 个，共 ${n(of)} 个` : "0 个"), page: (p, of) => `${n(p)} / ${n(of)}`, empty: "还没有内容。", none: "没有符合筛选的。", clearFilters: "清除筛选", failed: "没有读到。", retry: "再试一次",
  first: "第一页", previous: "上一页", next: "下一页", last: "最后一页", size: "每页", locale: "zh-CN",
};
