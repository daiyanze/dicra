/** dicra's documentation, made with dicra: bun run site --serve. The address is kept after the #, so any host of plain files will do. */
import {
  address,
  appUrl,
  createPalette,
  effect,
  filterRanked,
  isNotFound,
  modLabel,
  render,
  hashAddress,
  setPlatform,
  signal,
  startKeys,
  startRouter,
  watchExternal,
  type Child,
  type PageCtx,
  type PaletteItem,
} from "dicra";
import { ApiList, ApiOne } from "./api";
import { ChangeOne } from "./changes";
import { Framework } from "./framework";
import { Start } from "./home";
import {
  COMPONENTS,
  data,
  ForAI,
  FRAME,
  frame,
  Head,
  KIND,
  look,
  Page,
  Pick,
  read,
  Seg,
  setLook,
  show,
  Text,
  versionName,
  type Part,
} from "./lib";
import type { SiteData } from "./model";
import { PartView } from "./part";
import { MOVED, namesOf, PART_PAGES } from "./parts";
import { themeParts, Themes } from "./themes";
import { useParts, Uses } from "./uses";
import moss from "./logo/moss-small.svg";

setPlatform({ address: hashAddress() });
const path = signal(appUrl().pathname),
  root = document.documentElement;
// what opens over the page (a dialog, a menu) stands in the body, so <html> has the chosen look too
effect(() => {
  const { ui, theme, density } = look.value;
  root.dataset.ui = ui;
  root.dataset.density = density;
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
});

/** The bar at the top. begins: the addresses under which each is marked. */
const TOP = [
  {
    href: "/framework",
    label: "框架",
    begins: ["/framework", "/frameworks", "/kits", "/rules", "/api"],
  },
  { href: "/table", label: "组件", begins: PART_PAGES.map((p) => `/${p.id}`) },
  { href: "/themes", label: "主题", begins: ["/themes"] },
  { href: "/changes", label: "更改", begins: ["/changes"] },
];
const PAGES = [{ href: "/", label: "首页" }, ...FRAME, { href: "/changes", label: "更改" }];
const to =
  (group: string) =>
  (l: { href: string; label: string }): PaletteItem => ({
    group,
    label: l.label,
    run: () => {
      location.href = address.href(l.href);
    },
  });
let names: PaletteItem[] = [];
const find = createPalette({
  placeholder: "搜索组件和接口",
  // it stands in the body, which has the look of the examples: the search is the site's own
  onOpen: () => {
    document.body.querySelector<HTMLElement>(":scope > .pal")!.dataset.ui = "docs";
  },
  items: (q) => {
    const parts = COMPONENTS.map(to("组件")),
      pages = PAGES.map(to("页面"));
    // a component is found by its address and by what it exports too: "tab", "MultiSelect"
    return q
      ? [
          ...filterRanked(parts, q, (it) => {
            const p = PART_PAGES.find((x) => x.title === it.label)!;
            return [p.title, p.id, ...namesOf(p)];
          }),
          ...filterRanked(pages, q),
          ...filterRanked(names, q),
        ]
      : [...parts, ...pages];
  },
});
startKeys({
  mod: { k: () => find.toggle() },
  keys: { "/": () => find.open() },
  paused: () => find.isOpen(),
});

const version = signal(""),
  marked = (l: (typeof TOP)[number]) => () =>
    l.begins.some((b) => path.value === b || path.value.startsWith(`${b}/`)) ? "page" : undefined;
const dark = matchMedia("(prefers-color-scheme:dark)"),
  system = signal(dark.matches);
dark.addEventListener("change", () => {
  system.value = dark.matches;
});
render(document.body, () => (
  <div class="docs" data-ui="docs">
    <button type="button" class="d-skip" onClick={() => frame.outlet!.focus()}>
      跳到正文
    </button>
    <header class="d-top">
      <a href="/" class="d-mark">
        <img src={moss} alt="" width="30" height="30" />
        dicra
      </a>
      <nav aria-label="站点">
        {TOP.map((l) => (
          <a href={l.href} aria-current={marked(l)}>
            {l.label}
          </a>
        ))}
      </nav>
      <button type="button" class="d-find" aria-label="搜索" onClick={() => find.open()}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <svg:circle cx="7" cy="7" r="4.5" />
          <svg:path d="m10.5 10.5 3.5 3.5" />
        </svg>
        <kbd>{modLabel("k")}</kbd>
      </button>
      <Seg
        label="明暗"
        value={() => look.value.theme || (system.value ? "dark" : "light")}
        of={[
          ["light", "浅"],
          ["dark", "深"],
        ]}
        set={(v) => setLook("theme", v)}
      />
    </header>
    <main
      tabindex="-1"
      ref={(el) => {
        frame.outlet = el;
      }}
    />
    <footer class="w d-foot">
      <span>dicra {() => version.value}</span>
      <a href="https://github.com/daiyanze/dicra">GitHub</a>
      <Pick k="theme" label="明暗" />
    </footer>
  </div>
));
void data().then((d) => {
  version.value = versionName(d.version);
  names = Object.entries(d.api).map(([name, e]) => ({
    ...to("接口")({ href: `/api/${name}`, label: name }),
    hint: KIND[e.kind],
    data: true,
  }));
});

/** A Markdown file of the repository. parts and children stand before it. */
function Doc({
  at,
  title,
  about,
  md,
  d,
  parts = [],
  children,
}: {
  at: string;
  title: string;
  about: string;
  md: string;
  d: SiteData;
  parts?: Part[];
  children?: Child;
}) {
  const doc = read(md, d.repo),
    plain = (t: string) =>
      t
        .replace(/<[^>]+>/g, "")
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&amp;", "&");
  return (
    <Page
      at={at}
      parts={[
        ...parts,
        ...doc.toc.filter((t) => t.level === 2).map((t) => ({ id: t.id, label: plain(t.text) })),
      ]}
    >
      <Head title={title}>{about}</Head>
      <ForAI text={() => md} />
      {children}
      <Text lang="en" html={doc.html} />
    </Page>
  );
}

const Lost = ({ title, children }: { title: string; children?: Child }) => (
  <div class="w d-one">
    <Head title={title} back={{ href: "/", label: "首页" }}>
      {children}
    </Head>
  </div>
);

const page =
  (title: string | ((ctx: PageCtx) => string), draw: (d: SiteData, ctx: PageCtx) => Child) =>
  async (ctx: PageCtx) => {
    const d = await data();
    show(typeof title === "string" ? title : title(ctx), () => draw(d, ctx));
  };
startRouter({
  outlet: frame.outlet!,
  before: (ctx) => {
    path.value = ctx.path;
  },
  routes: [
    ["/", page("首页", (d) => <Start d={d} />)],
    ["/framework", page("框架", (d) => <Framework d={d} />)],
    [
      "/frameworks",
      page("用在 React、Vue 里", (d) => (
        <Doc
          at="/frameworks"
          title="用在 React、Vue 里"
          about="React、Preact、Vue 和 Svelte 的页面不用改，直接拿 dicra 的表格、筛选和图表当自己的组件写。后半页是仓库里的 FRAMEWORKS.md（英文），讲全部参数、写法规则和服务端渲染。"
          md={d.docs.frameworks}
          d={d}
          parts={useParts}
        >
          <Uses d={d} />
        </Doc>
      )),
    ],
    [
      "/kits",
      page("和别的组件库一起用", (d) => (
        <Doc
          at="/kits"
          title="和别的组件库一起用"
          about="页面已经有 Ant Design、shadcn 或 Element Plus 时，怎么让 dicra 的表格和筛选跟着它的颜色和深浅走，怎么放进 React Hook Form、VeeValidate 等表单库。例子都能直接抄。下面是仓库里的 KITS.md（英文）。"
          md={d.docs.kits}
          d={d}
        />
      )),
    ],
    [
      "/changes",
      page("更改", (d) =>
        d.changes[0] ? (
          <ChangeOne d={d} version={d.changes[0].version} />
        ) : (
          <Lost title="还没有更改" />
        ),
      ),
    ],
    [
      "/changes/:version",
      page(
        (c) => `更改 ${versionName(c.params.version)}`,
        (d, c) => <ChangeOne d={d} version={c.params.version} />,
      ),
    ],
    ["/api", page("全部接口", (d) => <ApiList d={d} />)],
    [
      "/api/:name",
      page(
        (c) => c.params.name,
        (d, c) => <ApiOne d={d} name={c.params.name} />,
      ),
    ],
    [
      "/themes",
      page("主题", (d) => (
        <Doc
          at="/themes"
          title="主题"
          about="同一批组件，换一套变量。键盘操作、参数和类名都不变。不写主题就是 soft。后半页是仓库里的 THEMES.md（英文），讲怎么自己写一套。"
          md={d.docs.themes}
          d={d}
          parts={themeParts}
        >
          <Themes />
        </Doc>
      )),
    ],
    [
      "/rules",
      page("写法规则", (d) => (
        <Doc
          at="/rules"
          title="写法规则"
          about="原文是仓库里的 AGENTS.md 和 agents 文件夹（英文），给人和 agent 写代码前看。agent 只读要用到的那几份，这里接成一页。"
          md={d.docs.agents}
          d={d}
        />
      )),
    ],
    ...PART_PAGES.map(
      (p) =>
        [`/${p.id}`, page(p.title, (d) => <PartView p={p} d={d} />)] as [
          string,
          ReturnType<typeof page>,
        ],
    ),
    ...MOVED.map(
      ([from, to]) =>
        [`/${from}`, () => location.replace(address.href(`/${to}`))] as [string, () => void],
    ),
  ],
  notFound: () => show("没有这一页", () => <Lost title="没有这一页">这个地址下没有内容。</Lost>),
  onError: (e) => {
    if (!isNotFound(e))
      show("没有打开", () => (
        <Lost title="没有打开">{e instanceof Error ? e.message : String(e)}</Lost>
      ));
  },
});
watchExternal();
