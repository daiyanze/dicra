/** dicra's documentation, made with dicra: bun run site --serve. The address is kept after the #, so any host of plain files will do. */
import { address, appUrl, createPalette, effect, filterRanked, isNotFound, modLabel, render, setPlatform, signal, startKeys, startRouter, watchExternal, type Child, type PageCtx, type PaletteItem } from "dicra";
import { hashAddress } from "../test/hash-address";
import { ApiList, ApiOne } from "./api";
import { ChangeOne } from "./changes";
import { Start } from "./home";
import { data, ForAI, frame, Head, KIND, look, Page, Pick, Picks, read, show, Specimen, Text, versionName } from "./lib";
import type { SiteData } from "./model";
import { board } from "./orders";
import { PartView } from "./part";
import { PART_PAGES } from "./parts";

setPlatform({ address: hashAddress() });
const path = signal(appUrl().pathname), root = document.documentElement;
// what opens over the page (a dialog, a menu) stands in the body, so <html> has the chosen look too
effect(() => { const { ui, theme, density } = look.value; root.dataset.ui = ui; root.dataset.density = density; if (theme) root.dataset.theme = theme; else delete root.dataset.theme; });

/** The bar at the top. begins: the addresses under which each is marked. */
const TOP = [{ href: "/table", label: "组件", begins: PART_PAGES.map((p) => `/${p.id}`) }, { href: "/changes", label: "更改", begins: ["/changes"] }, { href: "/api", label: "接口", begins: ["/api"] }, { href: "/themes", label: "主题", begins: ["/themes"] }, { href: "/rules", label: "规则", begins: ["/rules"] }];
const PAGES = [{ href: "/", label: "开始" }, { href: "/changes", label: "更改" }, { href: "/api", label: "全部接口" }, { href: "/themes", label: "主题" }, { href: "/rules", label: "写法规则" }], COMPONENTS = PART_PAGES.map((p) => ({ href: `/${p.id}`, label: p.title }));
const to = (group: string) => (l: { href: string; label: string }): PaletteItem => ({ group, label: l.label, run: () => { location.href = address.href(l.href); } });
let names: PaletteItem[] = [];
const find = createPalette({ placeholder: "搜索组件和接口",
  // it stands in the body, which has the look of the examples: the search is the site's own
  onOpen: () => { document.body.querySelector<HTMLElement>(":scope > .pal")!.dataset.ui = "docs"; },
  items: (q) => {
    const parts = COMPONENTS.map(to("组件")), pages = PAGES.map(to("页面"));
    // a component is found by its address and by what it exports too: "tab", "MultiSelect"
    return q ? [...filterRanked(parts, q, (it) => { const p = PART_PAGES.find((x) => x.title === it.label)!; return [p.title, p.id, ...p.size.split(/[<>, ]+/)]; }), ...filterRanked(pages, q), ...filterRanked(names, q)] : [...parts, ...pages];
  },
});
startKeys({ mod: { k: () => find.toggle() }, keys: { "/": () => find.open() }, paused: () => find.isOpen() });

const version = signal(""), marked = (l: (typeof TOP)[number]) => () => (l.begins.some((b) => path.value === b || path.value.startsWith(`${b}/`)) ? "page" : undefined);
render(document.body, () => <div class="docs" data-ui="docs">
  <button type="button" class="d-skip" onClick={() => frame.outlet!.focus()}>跳到正文</button>
  <header class="d-w d-top"><a href="/" class="d-mark">dicra</a><nav aria-label="站点">{TOP.map((l) => <a href={l.href} aria-current={marked(l)}>{l.label}</a>)}</nav><button type="button" class="d-find" onClick={() => find.open()}><span>搜索</span><kbd>{modLabel("k")}</kbd></button></header>
  <main tabindex="-1" ref={(el) => { frame.outlet = el; }} />
  <footer class="d-w d-foot"><span>dicra {() => version.value}</span><a href="https://github.com/daiyanze/dicra">GitHub</a><Pick k="theme" label="明暗" /></footer>
</div>);
void data().then((d) => { version.value = versionName(d.version); names = Object.entries(d.api).map(([name, e]) => ({ ...to("接口")({ href: `/api/${name}`, label: name }), hint: KIND[e.kind], data: true })); });

/** A Markdown file of the repository, its headings at the left. */
function Doc({ title, about, md, d, children }: { title: string; about: string; md: string; d: SiteData; children?: Child }) {
  const doc = read(md, d.repo), plain = (t: string) => t.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  return <Page label="这一页" list={doc.toc.filter((t) => t.level === 2).map((t) => ({ href: `#${t.id}`, label: plain(t.text) }))}>
    <Head title={title} under={<ForAI text={() => md} />}>{about}</Head>{children}<Text lang="en" html={doc.html} />
  </Page>;
}
/** One page in the theme that is chosen. */
const Worn = () => <div class="d-stage"><Specimen><div class="d-board">{board().map((b) => <div inert={b.still}>{b.draw}</div>)}</div></Specimen><div class="d-panel"><div class="d-looks"><Picks /></div><p>这一页里的例子都会跟着换，站点自己的样子不变。</p></div></div>;

const Lost = ({ title, children }: { title: string; children?: Child }) => <div class="d-w"><Head title={title} back={{ href: "/", label: "开始" }}>{children}</Head></div>;

const page = (title: string | ((ctx: PageCtx) => string), draw: (d: SiteData, ctx: PageCtx) => Child) => async (ctx: PageCtx) => { const d = await data(); show(typeof title === "string" ? title : title(ctx), () => draw(d, ctx)); };
startRouter({
  outlet: frame.outlet!,
  before: (ctx) => { path.value = ctx.path; },
  routes: [
    ["/", page("开始", (d) => <Start d={d} />)],
    ["/changes", page("更改", (d) => (d.changes[0] ? <ChangeOne d={d} version={d.changes[0].version} /> : <Lost title="还没有更改" />))],
    ["/changes/:version", page((c) => `更改 ${versionName(c.params.version)}`, (d, c) => <ChangeOne d={d} version={c.params.version} />)],
    ["/api", page("全部接口", (d) => <ApiList d={d} />)],
    ["/api/:name", page((c) => c.params.name, (d, c) => <ApiOne d={d} name={c.params.name} />)],
    ["/themes", page("主题", (d) => <Doc title="主题" about="原文是仓库里的 THEMES.md（英文）。" md={d.docs.themes} d={d}><Worn /></Doc>)],
    ["/rules", page("写法规则", (d) => <Doc title="写法规则" about="原文是仓库里的 AGENTS.md（英文），给人和 agent 写代码前看。" md={d.docs.agents} d={d} />)],
    ...PART_PAGES.map((p) => [`/${p.id}`, page(p.title, (d) => <PartView p={p} d={d} />)] as [string, ReturnType<typeof page>]),
  ],
  notFound: () => show("没有这一页", () => <Lost title="没有这一页">这个地址下没有内容。</Lost>),
  onError: (e) => { if (!isNotFound(e)) show("没有打开", () => <Lost title="没有打开">{e instanceof Error ? e.message : String(e)}</Lost>); },
});
watchExternal();
