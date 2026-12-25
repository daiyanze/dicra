/** What the pages share: the data, the look, drawing a page, code and members as lists. */
import { createLoader, docHref, Html, markdown, onMount, render, signal, store, type Child, type TableWords } from "dicra";
import type { Export, Line, SiteData } from "./model";

const loader = createLoader();
/** The page's own folder may be anywhere, so the address is a relative one. */
export const data = () => loader.load<SiteData>("./data.json");

export const LOOKS = { ui: ["quiet", "ticket"], theme: ["", "light", "dark"], density: ["compact", "normal", "roomy"] } as const;
export type LookKey = keyof typeof LOOKS;
const kept = (k: LookKey, first: string) => { const v = store.get(k) ?? first; return (LOOKS[k] as readonly string[]).includes(v) ? v : first; };
/** The three attributes on <html>, for the site and the frames of the versions alike. */
export const look = signal<Record<LookKey, string>>({ ui: kept("ui", "quiet"), theme: kept("theme", ""), density: kept("density", "normal") });

export const frame: { outlet?: HTMLElement } = {};
export function show(title: string, page: () => Child) {
  render(frame.outlet!, () => { const drawn = page(); onMount(() => { document.title = `${title} · dicra 文档`; }); return drawn; });
}

export const versionName = (v: string) => (v === "next" ? "未发布" : v === "0.0.0" ? "第一阶段" : v);
export const KIND = { component: "组件", function: "函数", type: "类型", value: "值" } as const;

export const Code = ({ children }: { children: string }) => <pre class="code" tabindex="0">{children}</pre>;

/** Markdown of the repository. A link to a file that has a page here leads to it, any other to the repository. */
export function Text({ md, repo, toc }: { md: string; repo: string; toc?: boolean }) {
  const HERE: Record<string, string> = { "AGENTS.md": "/rules", "THEMES.md": "/themes", "CHANGES.md": "/changes" };
  const doc = markdown(md, { dropTitle: true, link: (h) => HERE[h] ?? (/^(https?:|#|\/|mailto:)/.test(h) ? h : `${repo}/blob/main/${docHref(h, "").replace(/^\//, "")}`) }), heads = doc.toc.filter((t) => t.level === 2);
  return <>{toc && heads.length > 1 && <nav aria-label="这一页的内容"><ul class="toc">{heads.map((t) => <li><a href={`#${t.id}`}><Html html={t.text} /></a></li>)}</ul></nav>}<div class="text"><Html html={doc.html} /></div></>;
}

export function Members({ of }: { of: Export }) {
  const all = Object.entries(of.members ?? {}), firsts = all.some(([, m]) => m.first);
  return <>
    {!of.members ? <Code>{of.sig}</Code> : all.length > 0 && <div class="scroll"><table class="list members">
      <thead><tr><th>名字</th><th>类型</th>{firsts && <th>默认</th>}<th>说明</th></tr></thead>
      <tbody>{all.map(([name, m]) => <tr><th scope="row"><code>{name}</code>{!m.optional && <span class="quiet"> 必填</span>}</th><td><code>{m.type}</code></td>{firsts && <td>{m.first && <code>{m.first}</code>}</td>}<td>{m.doc}</td></tr>)}</tbody>
    </table></div>}
    {of.html && <p class="quiet">还可以写对应 HTML 标签的属性。</p>}
  </>;
}

const SIGN = { added: "新增", removed: "删掉", changed: "改了" } as const;
export const what = (w: Line["what"]) => SIGN[w];
export const Lines = ({ of, first }: { of: readonly Line[]; first: string }) => (
  <div class="scroll"><table class="list lines">
    <thead><tr><th>{first}</th><th></th><th>之前</th><th>现在</th></tr></thead>
    <tbody>{of.map((l) => <tr><th scope="row"><code>{l.name || "类型"}</code></th><td>{what(l.what)}</td><td>{l.was && <del><code>{l.was}</code></del>}</td><td>{l.now && <ins><code>{l.now}</code></ins>}</td></tr>)}</tbody>
  </table></div>
);

const n = (x: number) => x.toLocaleString("zh-CN");
export const TABLE_WORDS: Partial<TableWords> = {
  filter: (label) => `筛选${label}`, all: "全部", search: "搜索", loading: "加载中", noMatch: "没有匹配的", clear: "清除", clearAll: "全部清除", remove: (x) => `去掉 ${x}`, more: (a, b) => `${n(a)} / ${n(b)}，继续输入可以找到其他的`,
  rows: (a, b, of) => (of ? `第 ${n(a)}–${n(b)} 个，共 ${n(of)} 个` : "0 个"), page: (p, of) => `${n(p)} / ${n(of)}`, empty: "还没有内容。", none: "没有符合筛选的。", clearFilters: "清除筛选", failed: "没有读到。", retry: "再试一次",
  first: "第一页", previous: "上一页", next: "下一页", last: "最后一页", size: "每页", locale: "zh-CN",
};
