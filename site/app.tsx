/** dicranum's documentation, made with dicranum: bun run site --serve. The address is kept after the #, so any host of plain files will do. */
import {
  address,
  appUrl,
  createPalette,
  effect,
  filterRanked,
  isNotFound,
  modLabel,
  Popup,
  render,
  hashAddress,
  setPlatform,
  signal,
  startKeys,
  startRouter,
  store,
  watchExternal,
  type Child,
  type PageCtx,
  type PaletteItem,
} from "dicranum";
import { ApiList, ApiOne } from "./api";
import { BLOCK_PAGES, BlockOne, Blocks } from "./blocks";
import { GameSet, Sets } from "./sets";
import { ChangeOne } from "./changes";
import { Framework } from "./framework";
import { Start } from "./home";
import { LANGS, t, zh } from "./lang";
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
import mossLarge from "./logo/moss.svg";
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
    label: t("框架", "Framework"),
    begins: ["/framework", "/frameworks", "/kits", "/rules", "/api"],
  },
  { href: "/table", label: t("组件", "Components"), begins: PART_PAGES.map((p) => `/${p.id}`) },
  { href: "/blocks", label: t("区块", "Blocks"), begins: ["/blocks"] },
  { href: "/sets", label: t("成套组件", "Sets"), begins: ["/sets"] },
  { href: "/themes", label: t("主题", "Themes"), begins: ["/themes"] },
  { href: "/changes", label: t("更改", "Changes"), begins: ["/changes"] },
];
const PAGES = [
  { href: "/", label: t("首页", "Home") },
  { href: "/blocks", label: t("页面区块", "Blocks") },
  ...BLOCK_PAGES.map((b) => ({ href: `/blocks/${b.id}`, label: b.title })),
  { href: "/sets", label: t("成套组件", "Sets") },
  { href: "/sets/game", label: t("游戏菜单", "Menus of a game") },
  ...FRAME,
  { href: "/changes", label: t("更改", "Changes") },
];
const REPO = "https://github.com/daiyanze/dicranum";
/** The columns at the foot. Of the components the ones most looked for, each the way into its group. */
const FOOT: [title: string, links: { href: string; label: string }[]][] = [
  [t("框架", "Framework"), FRAME.filter((l) => !["/rules", "/api"].includes(l.href))],
  [
    t("组件", "Components"),
    [
      ...["/table", "/line-chart", "/form", "/dialog", "/screen"].map(
        (href) => COMPONENTS.find((l) => l.href === href)!,
      ),
      { href: "/blocks", label: t("页面区块", "Blocks") },
      { href: "/sets", label: t("成套组件", "Sets") },
    ],
  ],
  [
    t("查阅", "Reference"),
    [
      ...FRAME.filter((l) => ["/rules", "/api"].includes(l.href)),
      { href: "/changes", label: t("更改", "Changes") },
    ],
  ],
  [
    t("项目", "Project"),
    [
      { href: REPO, label: "GitHub" },
      { href: `${REPO}/issues`, label: t("提问题", "Report a problem") },
    ],
  ],
];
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
  placeholder: t("搜索组件和接口", "Search components and exports"),
  // it stands in the body, which has the look of the examples: the search is the site's own
  onOpen: () => {
    document.body.querySelector<HTMLElement>(":scope > .pal")!.dataset.ui = "docs";
  },
  items: (q) => {
    const parts = COMPONENTS.map(to(t("组件", "Components"))),
      pages = PAGES.map(to(t("页面", "Pages")));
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

/** The languages to choose from, each a link to the same page in its own copy of the site. The one chosen is where the address without a language leads. */
const Languages = () => {
  const open = signal(false);
  return (
    <Popup
      label={t("语言", "Language")}
      open={open}
      button={
        <button type="button" class="d-lang" aria-label={`${t("语言", "Language")}: ${own.label}`}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <svg:circle cx="8" cy="8" r="6" />
            <svg:path d="M2 8h12M8 2c-5 4-5 8 0 12M8 2c5 4 5 8 0 12" />
          </svg>
          <span>{own.label}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <svg:path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
          </svg>
        </button>
      }
    >
      {() => (
        <ul class="d-langs">
          {LANGS.map((l) => (
            <li>
              <a
                href={`../${l.id}/${location.hash}`}
                lang={l.lang}
                hreflang={l.lang}
                aria-current={l === own ? "true" : undefined}
                onClick={() => {
                  store.set("lang", l.id);
                  open.value = false;
                }}
              >
                {l.label}
                {l === own && (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <svg:path d="m3 8.5 3.5 3.5L13 4.5" />
                  </svg>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Popup>
  );
};

const version = signal(""),
  menu = signal(false),
  own = LANGS.find((l) => l.id === (zh ? "zh" : "en"))!,
  marked = (l: (typeof TOP)[number]) => () =>
    l.begins.some((b) => path.value === b || path.value.startsWith(`${b}/`)) ? "page" : undefined;
const Places = ({ onClick }: { onClick?: () => void }) => (
  <nav aria-label={t("站点", "Site")}>
    {TOP.map((l) => (
      <a href={l.href} aria-current={marked(l)} onClick={onClick}>
        {l.label}
      </a>
    ))}
  </nav>
);
const dark = matchMedia("(prefers-color-scheme:dark)"),
  system = signal(dark.matches);
dark.addEventListener("change", () => {
  system.value = dark.matches;
});
render(document.body, () => (
  <div class="docs" data-ui="docs">
    <button type="button" class="d-skip" onClick={() => frame.outlet!.focus()}>
      {t("跳到正文", "Skip to the page")}
    </button>
    <header class="d-top">
      <a href="/" class="d-mark">
        <img src={moss} alt="" width="30" height="30" />
        dicranum
      </a>
      <Places />
      <button
        type="button"
        class="d-find"
        aria-label={t("搜索", "Search")}
        onClick={() => find.open()}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <svg:circle cx="7" cy="7" r="4.5" />
          <svg:path d="m10.5 10.5 3.5 3.5" />
        </svg>
        <kbd>{modLabel("k")}</kbd>
      </button>
      <Seg
        label={t("明暗", "Light or dark")}
        value={() => look.value.theme || (system.value ? "dark" : "light")}
        of={[
          ["light", t("浅", "Light")],
          ["dark", t("深", "Dark")],
        ]}
        set={(v) => setLook("theme", v)}
      />
      <Languages />
      {/* on a phone, in place of the links and light or dark */}
      <Popup
        label={t("菜单", "Menu")}
        open={menu}
        button={
          <button type="button" class="d-menu" aria-label={t("菜单", "Menu")}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <svg:path d="M2 5h12M2 11h12" />
            </svg>
          </button>
        }
      >
        {() => (
          <>
            <Places
              onClick={() => {
                menu.value = false;
              }}
            />
            <div class="d-menu-end">
              <Pick k="theme" label={t("明暗", "Light or dark")} />
            </div>
          </>
        )}
      </Popup>
    </header>
    <main
      tabindex="-1"
      ref={(el) => {
        frame.outlet = el;
      }}
    />
    <footer class="w d-foot">
      <div class="d-foot-in">
        <div class="d-foot-top">
          <div class="d-foot-own">
            <a href="/" class="d-mark">
              <img src={mossLarge} alt="" width="44" height="44" />
              dicranum
            </a>
            <p>
              {t(
                "写网页和 App 页面用的前端框架，自带表格、图表和手机组件，没有依赖。",
                "A framework for pages on the web and in apps, with a table, charts and parts for phones. It has no dependencies.",
              )}
            </p>
          </div>
          {FOOT.map(([title, links]) => (
            <nav aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {links.map((l) => (
                  <li>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div class="d-foot-end">
          <span>
            {() => version.value && <a href="/changes">dicranum {version.value}</a>}
            <a href={`${REPO}/blob/main/LICENSE`}>{t("MIT 许可", "MIT licence")}</a>
          </span>
          <Languages />
          <Pick k="theme" label={t("明暗", "Light or dark")} />
        </div>
      </div>
    </footer>
  </div>
));
void data().then((d) => {
  version.value = versionName(d.version);
  names = Object.entries(d.api).map(([name, e]) => ({
    ...to(t("接口", "Exports"))({ href: `/api/${name}`, label: name }),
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
      <Text html={doc.html} />
    </Page>
  );
}

const Lost = ({ title, children }: { title: string; children?: Child }) => (
  <div class="w d-one">
    <Head title={title} back={{ href: "/", label: t("首页", "Home") }}>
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
    ["/", page(t("首页", "Home"), (d) => <Start d={d} />)],
    ["/framework", page(t("框架", "Framework"), (d) => <Framework d={d} />)],
    [
      "/frameworks",
      page(t("用在 React、Vue 里", "In React, Vue and others"), (d) => (
        <Doc
          at="/frameworks"
          title={t("用在 React、Vue 里", "In React, Vue and others")}
          about={t(
            "React、Preact、Vue 和 Svelte 的页面不用改，直接拿 dicranum 的表格、筛选、图表和 AI 对话当自己的组件写。后半页讲全部参数、写法规则和服务端渲染。",
            "A page in React, Preact, Vue or Svelte stays as it is and uses dicranum's table, filters, charts and AI chat like components of its own. The second half has every prop, the rules, and rendering on a server.",
          )}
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
      page(t("和别的组件库一起用", "With other libraries"), (d) => (
        <Doc
          at="/kits"
          title={t("和别的组件库一起用", "With other libraries")}
          about={t(
            "页面已经有 Ant Design、shadcn 或 Element Plus 时，怎么让 dicranum 的表格和筛选跟着它的颜色和深浅走，怎么放进 React Hook Form、VeeValidate 等表单库。例子都能直接抄。",
            "How dicranum's table and filters take on the colours of Ant Design, shadcn or Element Plus, in light and dark, and how they go into React Hook Form, VeeValidate and other form libraries. Every example can be copied as it is.",
          )}
          md={d.docs.kits}
          d={d}
        />
      )),
    ],
    [
      "/changes",
      page(t("更改", "Changes"), (d) =>
        d.changes[0] ? (
          <ChangeOne d={d} version={d.changes[0].version} />
        ) : (
          <Lost title={t("还没有更改", "No changes yet")} />
        ),
      ),
    ],
    [
      "/changes/:version",
      page(
        (c) => `${t("更改", "Changes")} ${versionName(c.params.version)}`,
        (d, c) => <ChangeOne d={d} version={c.params.version} />,
      ),
    ],
    ["/blocks", page(t("页面区块", "Blocks"), () => <Blocks />)],
    ...BLOCK_PAGES.map(
      (b) =>
        [`/blocks/${b.id}`, page(b.title, (d) => <BlockOne b={b} d={d} />)] as [
          string,
          ReturnType<typeof page>,
        ],
    ),
    ["/sets", page(t("成套组件", "Sets"), () => <Sets />)],
    ["/sets/game", page(t("游戏菜单", "Menus of a game"), (d) => <GameSet d={d} />)],
    ["/api", page(t("全部接口", "Every export"), (d) => <ApiList d={d} />)],
    [
      "/api/:name",
      page(
        (c) => c.params.name,
        (d, c) => <ApiOne d={d} name={c.params.name} />,
      ),
    ],
    [
      "/themes",
      page(t("主题", "Themes"), (d) => (
        <Doc
          at="/themes"
          title={t("主题", "Themes")}
          about={t(
            "同一批组件，换一套变量。键盘操作、参数和类名都不变。不写主题就是 soft。后半页讲怎么自己写一套。",
            "The same components with another set of variables. Keys, props and class names stay. With no theme named it is soft. The second half is about writing your own.",
          )}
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
      page(t("写法规则", "Rules for code"), (d) => (
        <Doc
          at="/rules"
          title={t("写法规则", "Rules for code")}
          about={t(
            "给人和 agent 写代码前看。agent 在仓库里读英文的 AGENTS.md，再读 agents 文件夹里用得到的那几份，这里接成一页。",
            "For people and agents, before they write code. An agent reads AGENTS.md in the repository and then only the files of the agents folder it needs; here they are one page.",
          )}
          md={d.docs.rules}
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
  notFound: () => {
    const title = t("没有这一页", "No such page");
    show(title, () => (
      <Lost title={title}>{t("这个地址下没有内容。", "There is nothing at this address.")}</Lost>
    ));
  },
  onError: (e) => {
    if (!isNotFound(e))
      show(t("没有打开", "Could not open"), () => (
        <Lost title={t("没有打开", "Could not open")}>
          {e instanceof Error ? e.message : String(e)}
        </Lost>
      ));
  },
});
watchExternal();
