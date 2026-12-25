/** dicra's documentation, made with dicra: bun run site --serve. The address is kept after the #, so any host of plain files will do. */
import { appUrl, Badge, Card, Field, isNotFound, PageHead, render, setPlatform, Shell, signal, startRouter, store, watchExternal, effect, type PageCtx } from "dicra";
import { hashAddress } from "../test/hash-address";
import { ApiList, ApiOne } from "./api";
import { ChangeList, ChangeOne } from "./changes";
import { data, frame, look, LOOKS, show, Text, versionName, type LookKey } from "./lib";
import type { SiteData } from "./model";
import { PartView } from "./part";
import { PART_PAGES } from "./parts";

setPlatform({ address: hashAddress() });
const path = signal(appUrl().pathname), root = document.documentElement;
effect(() => { const { ui, theme, density } = look.value; root.dataset.ui = ui; root.dataset.density = density; if (theme) root.dataset.theme = theme; else delete root.dataset.theme; });

const SAYS: Record<string, string> = { "": "跟随系统", light: "浅色", dark: "深色", compact: "紧凑", normal: "正常", roomy: "宽松" };
const Pick = ({ k, label }: { k: LookKey; label: string }) => (
  <Field name={`look-${k}`} label={label} options={LOOKS[k].map((v) => ({ value: v, label: SAYS[v] ?? v }))} ref={(el: HTMLInputElement) => { queueMicrotask(() => { el.value = look.peek()[k]; }); }}
    onChange={(e) => { const v = e.currentTarget.value; store.set(k, v); look.value = { ...look.peek(), [k]: v }; }} />
);

const version = signal("");
render(document.body, () => <Shell name={<>dicra <Badge>{() => version.value}</Badge></>} path={() => path.value} outlet={(el) => { frame.outlet = el; }} words={{ nav: "主导航", menu: "菜单", skip: "跳到正文" }}
  links={[{ href: "/", label: "开始" }, { href: "/changes", label: "更改" }, { title: "组件", links: PART_PAGES.map((p) => ({ href: `/${p.id}`, label: p.title })) }, { title: "参考", links: [{ href: "/api", label: "全部接口" }, { href: "/themes", label: "主题" }, { href: "/rules", label: "写法规则" }] }]}
  foot={<div class="tune"><Pick k="ui" label="主题" /><Pick k="theme" label="浅色或深色" /><Pick k="density" label="疏密" /></div>} />);
void data().then((d) => { version.value = versionName(d.version); });

/** One section of a Markdown file, by its heading. */
const section = (md: string, head: string) => md.split(/^## /m).find((s) => s.startsWith(`${head}\n`))?.slice(head.length) ?? "";
const Start = ({ d }: { d: SiteData }) => <div class="stack">
  <PageHead title="dicra 文档">做数据类网站的前端框架：JSX 直接生成 DOM，没有虚拟 DOM，没有运行时依赖。</PageHead>
  <Card title="这一版改了什么">{d.changes.length ? <p><a href={`/changes/${d.changes[0].version}`}>{versionName(d.changes[0].version)}</a>：{d.changes[0].api.length} 处接口改动，{d.changes[0].api.filter((a) => a.care).length} 处请核对旧代码。</p> : <p>还没有可以比较的版本。</p>}</Card>
  <Card title="一个完整的小应用"><p>列表页加详情页。下面这一节取自仓库里的 AGENTS.md，原文是英文。</p><Text md={section(d.docs.agents, "A whole small app")} repo={d.repo} /></Card>
</div>;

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
    ["/themes", page("主题", (d) => <><PageHead title="主题">原文是仓库里的 THEMES.md（英文）。左下角可以当场换主题。</PageHead><Text md={d.docs.themes} repo={d.repo} toc /></>)],
    ["/rules", page("写法规则", (d) => <><PageHead title="写法规则">原文是仓库里的 AGENTS.md（英文），给人和 agent 写代码前看。</PageHead><Text md={d.docs.agents} repo={d.repo} toc /></>)],
    ...PART_PAGES.map((p) => [`/${p.id}`, page(p.title, (d) => <PartView p={p} d={d} />)] as [string, ReturnType<typeof page>]),
  ],
  notFound: () => show("没有这一页", () => <PageHead title="没有这一页" back={{ href: "/", label: "开始" }}>这个地址下没有内容。</PageHead>),
  onError: (e) => { if (!isNotFound(e)) show("没有打开", () => <PageHead title="没有打开" back={{ href: "/", label: "开始" }}>{e instanceof Error ? e.message : String(e)}</PageHead>); },
});
watchExternal();
