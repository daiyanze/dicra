/** What the pages share: the data, the look, the frame of a page with a list beside it, code, members and changes as lists. */
import { address, createLoader, docHref, Html, listen, markdown, onMount, render, signal, store, type Child, type TableWords } from "dicra";
import type { Export, Line, SiteData } from "./model";
import type { PartPage } from "./parts";
import { between, blocks } from "./words";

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
export const Picks = () => <><Pick k="ui" label="主题" /><Pick k="density" label="疏密" /></>;
/** A component in the look that is chosen, on the site's page. */
export const Specimen = ({ children, still }: { children: Child; still?: boolean }) => <div class="specimen" inert={still} data-ui={() => look.value.ui} data-density={() => look.value.density}>{children}</div>;

export const frame: { outlet?: HTMLElement } = {};
export function show(title: string, page: () => Child) {
  render(frame.outlet!, () => { const drawn = page(); onMount(() => { document.title = `${title} · dicra 文档`; }); return drawn; });
}

/** The title of a page, what it is, and what stands under each of the two. */
export const Head = ({ title, code, back, under, children, facts }: { title: Child; /** Its name in code. */ code?: string; back?: { href: string; label: string }; under?: Child; children?: Child; facts?: Child }) => (
  <header class="d-head"><div>{back && <a class="d-back" href={back.href}>← {back.label}</a>}<h1>{title}</h1>{code && <p class="d-name"><code>{code}</code></p>}{under}</div>{(children || facts) && <div class="d-about">{children && <p>{children}</p>}{facts}</div>}</header>
);

export interface Part { id: string; label: Child }
export interface Beside { href: string; label: string; /** What stands at its right: the version that changed it. */ mark?: string; /** The parts of the page that is open. */ parts?: Part[] }
/** A page with a list at its left, of its neighbours or of its own parts. On a narrow screen the list is one field to choose from. */
export function Page({ label, list, note, children }: { label: string; list: Beside[]; note?: Child; children: Child }) {
  const at = signal(""), here = list.find((l) => l.parts), own = here?.parts ?? list.filter((l) => l.href.startsWith("#")).map((l) => ({ id: l.href.slice(1), label: l.label })), pages = own !== here?.parts ? [] : list;
  onMount(() => {
    const mark = () => { let last = ""; for (const { id } of own) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= 120) last = id; } at.value = last || (own[0]?.id ?? ""); };
    mark();
    listen(window, "scroll", mark, { passive: true });
  });
  const now = (id: string) => () => (at.value === id ? "true" : undefined);
  return <div class="d-page">
    <nav class="d-side" aria-label={label}><ul>{list.map((l) => <li><a href={l.href} aria-current={l.parts ? "page" : l.href.startsWith("#") ? now(l.href.slice(1)) : undefined}><span>{l.label}</span>{l.mark && <small>{l.mark}</small>}</a>{l.parts && l.parts.length > 1 && <ul>{l.parts.map((p) => <li><a href={`#${p.id}`} aria-current={now(p.id)}>{p.label}</a></li>)}</ul>}</li>)}</ul>{note}</nav>
    <label class="d-jump"><span>{label}</span><select onChange={(e) => { const to = e.currentTarget.value; if (to.startsWith("#")) document.getElementById(to.slice(1))?.scrollIntoView(); else location.href = address.href(to); }}>{list.map((l) => <option value={l.href} selected={pages.length ? l === here : false}>{l.label}{l.mark && `（${l.mark} 动过）`}</option>)}</select></label>
    <article class="d-body">{children}</article>
  </div>;
}

/** The page as Markdown: to copy for an AI, and to look at. */
export function ForAI({ text }: { text: () => string }) {
  const open = signal(false), said = signal("");
  const copy = async () => { try { await navigator.clipboard.writeText(text()); said.value = "已复制，贴给 AI 就行"; } catch { open.value = true; said.value = "没能复制，请从下面选中复制"; } };
  return <div class="d-ai"><button type="button" class="d-main" onClick={copy}>复制给 AI</button><button type="button" class="d-link" aria-expanded={() => open.value} onClick={() => { open.value = !open.peek(); }}>{() => (open.value ? "收起 Markdown" : "看 Markdown")}</button><span role="status">{() => said.value}</span>
    {() => open.value && <pre tabindex="0">{text()}</pre>}</div>;
}

/** The size of a part as a scale bar: the same length for a byte on every page, so two of them can be compared by eye. */
export const Scale = ({ p, d }: { p: PartPage; d: SiteData }) => <span class="scale"><i style={`width:${((d.sizes[p.size] / 1024) * 0.6).toFixed(2)}em`} aria-hidden="true" /><span>{kb(d.sizes[p.size])}</span></span>;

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

/** The comment at the top of a file. */
export const Prose = ({ text }: { text: string }) => <div class="prose" lang="en">{blocks(text).map((b) => (b.code ? <Code>{b.text}</Code> : <p>{b.text}</p>))}</div>;

/** Markdown of the repository, and its headings for the contents. A link to a file that has a page here leads to it, any other to the repository. */
export function read(md: string, repo: string) {
  const HERE: Record<string, string> = { "AGENTS.md": "/rules", "THEMES.md": "/themes", "CHANGES.md": "/changes" };
  return markdown(md, { dropTitle: true, link: (h) => HERE[h] ?? (/^(https?:|#|\/|mailto:)/.test(h) ? h : `${repo}/blob/main/${docHref(h, "").replace(/^\//, "")}`) });
}
export const Text = ({ html, lang }: { html: string; lang?: string }) => (
  <div class="text" lang={lang} ref={(el) => onMount(() => { for (const c of el.querySelectorAll("pre")) { const at = document.createElement("div"); c.replaceWith(at); render(at, () => <Code>{c.textContent!}</Code>); } })}><Html html={html} /></div>
);

/** lines: what a version changed, to mark the members that are new or not as they were. */
export function Members({ of, lines = [], version = "" }: { of: Export; lines?: readonly Line[]; version?: string }) {
  const all = Object.entries(of.members ?? {});
  return <>
    {!of.members ? <Code>{of.sig}</Code> : all.length > 0 && <table class="members">
      <thead><tr><th scope="col">名字和类型</th><th scope="col">说明</th></tr></thead>
      <tbody>{all.map(([name, m]) => { const l = lines.find((x) => x.name === name); return <tr><th scope="row"><code class="d-strong">{name}</code>{!m.optional && <span class="must">必填</span>}<code>{m.type}</code></th><td>{m.doc && <p lang="en">{m.doc}</p>}{m.first && <p>不写就是 <code>{m.first}</code></p>}{l && <p><a href={`/changes/${version}`}>{version === "next" ? "未发布" : version} {what(l.what)}</a></p>}</td></tr>; })}</tbody>
    </table>}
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
