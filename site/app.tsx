/** dicra's documentation, made with dicra: bun run site --serve. The address is kept after the #, so any host of plain files will do. */
import { address, appUrl, createPalette, effect, filterRanked, isNotFound, modLabel, PageHead, render, setPlatform, Shell, signal, startKeys, startRouter, watchExternal, type PageCtx, type PaletteItem } from "dicra";
import { PARTS } from "../examples/gallery/parts";
import { hashAddress } from "../test/hash-address";
import { ApiList, ApiOne } from "./api";
import { ChangeList, ChangeOne } from "./changes";
import { data, frame, kb, KIND, look, Page, Pick, read, show, Specimen, Text, versionName } from "./lib";
import type { SiteData } from "./model";
import { PartView, Scale } from "./part";
import { FACES, PART_PAGES } from "./parts";

setPlatform({ address: hashAddress() });
const path = signal(appUrl().pathname), root = document.documentElement;
// what opens over the page (a dialog, a menu) stands in the body, so <html> has the chosen look too
effect(() => { const { ui, theme, density } = look.value; root.dataset.ui = ui; root.dataset.density = density; if (theme) root.dataset.theme = theme; else delete root.dataset.theme; });

const MORE = [{ href: "/", label: "开始" }, { href: "/changes", label: "更改" }], REFERENCE = [{ href: "/api", label: "全部接口" }, { href: "/themes", label: "主题" }, { href: "/rules", label: "写法规则" }], COMPONENTS = PART_PAGES.map((p) => ({ href: `/${p.id}`, label: p.title }));
const to = (group: string) => (l: { href: string; label: string }): PaletteItem => ({ group, label: l.label, run: () => { location.href = address.href(l.href); } });
let names: PaletteItem[] = [];
const find = createPalette({ placeholder: "搜索组件和接口", items: (q) => {
  const parts = COMPONENTS.map(to("组件")), pages = [...MORE, ...REFERENCE].map(to("页面"));
  // a component is found by its address and by what it exports too: "tab", "MultiSelect"
  return q ? [...filterRanked(parts, q, (it) => { const p = PART_PAGES.find((x) => x.title === it.label)!; return [p.title, p.id, ...p.size.split(/[<>, ]+/)]; }), ...filterRanked(pages, q), ...filterRanked(names, q)] : [...parts, ...pages];
} });
startKeys({ mod: { k: () => find.toggle() }, keys: { "/": () => find.open() }, paused: () => find.isOpen() });

const version = signal("");
render(document.body, () => <Shell name={<><a href="/">dicra</a> <small>{() => version.value}</small></>} path={() => path.value} outlet={(el) => { frame.outlet = el; }} words={{ nav: "主导航", menu: "菜单", skip: "跳到正文" }}
  bar={<button type="button" class="find" onClick={() => find.open()}>搜索</button>}
  links={[...MORE, { title: "组件", links: COMPONENTS }, { title: "参考", links: REFERENCE }]}
  foot={<><button type="button" class="find" onClick={() => find.open()}>搜索 <kbd>{modLabel("k")}</kbd></button><Pick k="theme" label="明暗" /></>} />);
// a look of its own, with none of what a theme sets for single components (shapes/*.css)
frame.outlet!.closest<HTMLElement>(".shell")!.dataset.ui = "docs";
void data().then((d) => { version.value = versionName(d.version); names = Object.entries(d.api).map(([name, e]) => ({ ...to("接口")({ href: `/api/${name}`, label: name }), hint: KIND[e.kind], data: true })); });

/** One section of a Markdown file, by its heading. */
const section = (md: string, head: string) => md.split(/^## /m).find((s) => s.startsWith(`${head}\n`))?.slice(head.length) ?? "";
function Start({ d }: { d: SiteData }) {
  const c = d.changes[0], care = c?.api.filter((a) => a.care).length, rest = PART_PAGES.filter((p) => !FACES.some((f) => f.id === p.id));
  return <div class="wide">
    <PageHead title="做数据类网站的前端框架">JSX 直接生成 DOM，不用虚拟 DOM，也没有运行时依赖。全部打包 {kb(d.sizes.everything)}（gzip）。</PageHead>
    {c && <p class="latest"><a href={`/changes/${c.version}`}>{c.version === "next" ? "还没发布的更改" : `${c.version} 的更改`}</a><span>{c.api.length ? `${c.api.length} 处接口改动${care ? `，其中 ${care} 处要核对旧代码` : "，旧代码不用改"}` : "接口没有改动"}</span></p>}
    <h2 id="components">组件</h2>
    <p>右下角的数字是单独打包它的体积（gzip，含核心）。</p>
    <ul class="faces">{FACES.map((f) => {
      const p = PART_PAGES.find((x) => x.id === f.id)!, all = PARTS.find((x) => x.id === f.id)!.states;
      return <li class="plate" data-span={f.span}><Specimen still>{f.states.map((n) => all.find((s) => s.name === n)?.draw())}</Specimen><div class="caption"><a href={`/${p.id}`}>{p.title}</a><Scale p={p} d={d} /></div></li>;
    })}</ul>
    {rest.length > 0 && <p>还有{rest.map((p, i) => <>{i > 0 && "、"}<a href={`/${p.id}`}>{p.title}</a></>)}。</p>}
    <h2 id="small-app">一个完整的小应用</h2>
    <p>列表页加详情页，取自仓库里的 <a href="/rules">AGENTS.md</a>，原文是英文。</p>
    <Text lang="en" html={read(section(d.docs.agents, "A whole small app"), d.repo).html} />
  </div>;
}
/** A Markdown file of the repository with its headings beside it. */
function Doc({ title, about, md, d }: { title: string; about: string; md: string; d: SiteData }) {
  const doc = read(md, d.repo);
  return <Page head={<PageHead title={title}>{about}</PageHead>} parts={doc.toc.filter((t) => t.level === 2).map((t) => ({ id: t.id, label: t.text.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&") }))}><Text lang="en" html={doc.html} /></Page>;
}

const page = (title: string | ((ctx: PageCtx) => string), draw: (d: SiteData, ctx: PageCtx) => ReturnType<typeof Start>) => async (ctx: PageCtx) => { const d = await data(); show(typeof title === "string" ? title : title(ctx), () => draw(d, ctx)); };
startRouter({
  outlet: frame.outlet!,
  before: (ctx) => { path.value = ctx.path; },
  routes: [
    ["/", page("开始", (d) => <Start d={d} />)],
    ["/changes", page("更改", (d) => <ChangeList d={d} />)],
    ["/changes/:version", page((c) => `更改 ${versionName(c.params.version)}`, (d, c) => <ChangeOne d={d} version={c.params.version} />)],
    ["/api", page("全部接口", (d) => <ApiList d={d} />)],
    ["/api/:name", page((c) => c.params.name, (d, c) => <ApiOne d={d} name={c.params.name} />)],
    ["/themes", page("主题", (d) => <Doc title="主题" about="原文是仓库里的 THEMES.md（英文）。在每个组件的页面上可以当场换主题。" md={d.docs.themes} d={d} />)],
    ["/rules", page("写法规则", (d) => <Doc title="写法规则" about="原文是仓库里的 AGENTS.md（英文），给人和 agent 写代码前看。" md={d.docs.agents} d={d} />)],
    ...PART_PAGES.map((p) => [`/${p.id}`, page(p.title, (d) => <PartView p={p} d={d} />)] as [string, ReturnType<typeof page>]),
  ],
  notFound: () => show("没有这一页", () => <PageHead title="没有这一页" back={{ href: "/", label: "开始" }}>这个地址下没有内容。</PageHead>),
  onError: (e) => { if (!isNotFound(e)) show("没有打开", () => <PageHead title="没有打开" back={{ href: "/", label: "开始" }}>{e instanceof Error ? e.message : String(e)}</PageHead>); },
});
watchExternal();
