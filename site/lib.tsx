/** What the pages share: the data, the look, the frame of a page with a list beside it, code, members and changes as lists. */
import {
  address,
  createLoader,
  docHref,
  Html,
  listen,
  markdown,
  onMount,
  render,
  signal,
  store,
  type ChartWords,
  type Child,
  type TableWords,
} from "dicranum";
import { LOCALE, t, zh } from "./lang";
import type { Export, Line, SiteData } from "./model";
import { namesOf, PART_GROUPS, PART_PAGES } from "./parts";
import { between, type usage } from "./words";

const loader = createLoader();
/** The page's own folder may be anywhere, so the address is a relative one. */
export const data = () => loader.load<SiteData>("./data.json");

export const LOOKS = {
  ui: ["soft", "quiet", "ticket", "newspaper", "poster"],
  theme: ["", "light", "dark"],
  density: ["compact", "normal", "roomy"],
} as const;
export type LookKey = keyof typeof LOOKS;
const SAYS: Record<string, string> = {
  "": t("跟随系统", "System"),
  light: t("浅", "Light"),
  dark: t("深", "Dark"),
  compact: t("紧凑", "Compact"),
  normal: t("正常", "Normal"),
  roomy: t("宽松", "Roomy"),
};
const kept = (k: LookKey, first: string) => {
  const v = store.get(k) ?? first;
  return (LOOKS[k] as readonly string[]).includes(v) ? v : first;
};
/** The three attributes on <html>, on each component shown, and in the frames of the versions. The site's own look does not follow ui and density. */
export const look = signal<Record<LookKey, string>>({
  ui: kept("ui", "soft"),
  theme: kept("theme", ""),
  density: kept("density", "normal"),
});
/** One of a few, side by side. The white pill slides to the one that is chosen. */
export const Seg = ({
  label,
  value,
  of,
  set,
}: {
  label: string;
  value: () => string;
  of: readonly (readonly [value: string, label: string])[];
  set: (v: string) => void;
}) => (
  <div class="seg" role="group" aria-label={label}>
    {of.map(([v, t]) => (
      <button type="button" aria-pressed={() => String(value() === v)} onClick={() => set(v)}>
        {t}
      </button>
    ))}
  </div>
);
export const setLook = (k: LookKey, v: string) => {
  store.set(k, v);
  look.value = { ...look.peek(), [k]: v };
};
/** One of the three, to choose. It stands beside what it changes. */
export const Pick = ({ k, label }: { k: LookKey; label: string }) => (
  <div class="knob">
    <span>{label}</span>
    <Seg
      label={label}
      value={() => look.value[k]}
      of={LOOKS[k].map((v) => [v, SAYS[v] ?? v] as const)}
      set={(v) => setLook(k, v)}
    />
  </div>
);
export const Picks = () => (
  <>
    <Pick k="ui" label={t("主题", "Theme")} />
    <Pick k="density" label={t("疏密", "Density")} />
  </>
);
/** A box to tick that looks like a switch. */
export const Switch = ({
  label,
  code,
  on,
  set,
}: {
  label: string;
  /** What it is called in code. */ code?: string;
  on: boolean;
  set: (on: boolean) => void;
}) => (
  <label class="sw">
    <input
      type="checkbox"
      role="switch"
      checked={on}
      onChange={(e) => set(e.currentTarget.checked)}
    />
    <span>
      {label}
      {code && <code>{code}</code>}
    </span>
  </label>
);

/** A component in the look that is chosen, on the site's page. */
export const Specimen = ({ children, still }: { children: Child; still?: boolean }) => (
  <div
    class="specimen"
    inert={still}
    data-ui={() => look.value.ui}
    data-density={() => look.value.density}
  >
    {children}
  </div>
);

/** A grey tray with a component on its white stage, and what stands under it. bare: the stage is the site's own, with no room at its edges. */
export const Tray = ({
  children,
  foot,
  class: also,
  bare,
}: {
  children: Child;
  foot?: Child;
  class?: string | (() => Record<string, boolean>);
  bare?: boolean;
}) => (
  <div class={typeof also === "function" ? () => ({ tray: true, ...also() }) : ["tray", also]}>
    {bare ? <div class="stage">{children}</div> : <Specimen>{children}</Specimen>}
    {foot}
  </div>
);
/** A heading in two tones: what it is, then what to know of it. */
export const Two = ({ a, b, level = 2 }: { a: Child; b: Child; level?: 1 | 2 }) => {
  const H = `h${level}` as "h2";
  return (
    <H class="two">
      <span>{a}</span>
      <span class="dim">{b}</span>
    </H>
  );
};
/** Two numbers beside one another are compared by the length of their bars. */
export const Bar = ({ n, max }: { n: number; max: number }) => (
  <i class="bar" aria-hidden="true">
    <i style={`width:${(n / max) * 100}%`} />
  </i>
);

export const frame: { outlet?: HTMLElement } = {};
export function show(title: string, page: () => Child) {
  render(frame.outlet!, () => {
    const drawn = page();
    onMount(() => {
      document.title = `${title} · ${t("dicranum 文档", "dicranum docs")}`;
    });
    return drawn;
  });
}

/** The title of a page, what it is, and at its right what can be done with it. */
export const Head = ({
  title,
  code,
  back,
  children,
  facts,
}: {
  title: Child;
  /** Its name in code. */ code?: string;
  back?: { href: string; label: string };
  children?: Child;
  facts?: Child;
}) => (
  <header class="doc-head">
    <div>
      {back && (
        <a class="d-back" href={back.href}>
          {back.label}
        </a>
      )}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
      {code && (
        <p class="d-name">
          <code>{code}</code>
        </p>
      )}
    </div>
    {facts && <div class="d-facts">{facts}</div>}
  </header>
);

export interface Part {
  id: string;
  label: string;
}
/** The pages in the list at the left. mark: the version that changed it. */
export const FRAME = [
  { href: "/framework", label: t("怎么工作", "How it works") },
  { href: "/frameworks", label: t("用在 React、Vue 里", "In React, Vue and others") },
  { href: "/kits", label: t("和别的组件库一起用", "With other libraries") },
  { href: "/themes", label: t("主题", "Themes") },
  { href: "/rules", label: t("写法规则", "Rules for code") },
  { href: "/api", label: t("全部接口", "Every export") },
];
export const COMPONENT_GROUPS = PART_GROUPS.map(
  ([name, ids]) =>
    [
      name,
      ids.map((id) => {
        const p = PART_PAGES.find((x) => x.id === id)!;
        return { href: `/${id}`, label: p.title, code: namesOf(p)[0] };
      }),
    ] as const,
);
export const COMPONENTS = COMPONENT_GROUPS.flatMap(([, pages]) => pages);
interface PageLink {
  href: string;
  label: string;
  /** Its name in code. */ code?: string;
}
/** How far the list of pages is scrolled: it is drawn anew with each page, and stays where it was. */
let scrolled = 0;
/** A document: the list of pages at its left, its own parts at its right. On a narrow screen the list is one field to choose from. */
export function Page({
  at,
  parts,
  marks = {},
  note,
  children,
}: {
  /** The address of the page that is open. */ at: string;
  parts: Part[];
  marks?: Record<string, string>;
  note?: Child;
  children: Child;
}) {
  const here = signal(parts[0]?.id ?? "");
  let side!: HTMLElement;
  onMount(() => {
    side.scrollTop = scrolled;
    // opened from elsewhere, a search or a link, the page's own line may be out of sight
    const line = side.querySelector("[aria-current]")?.getBoundingClientRect(),
      box = side.getBoundingClientRect();
    if (line && (line.top < box.top || line.bottom > box.bottom))
      side.scrollTop += line.top - box.top - box.height / 3;
    scrolled = side.scrollTop;
    listen(side, "scroll", () => {
      scrolled = side.scrollTop;
    });
    const mark = () => {
      let last = "";
      for (const { id } of parts) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) last = id;
      }
      here.value = last || (parts[0]?.id ?? "");
    };
    mark();
    listen(window, "scroll", mark, { passive: true });
  });
  const links = (of: readonly PageLink[]) => (
    <ul>
      {of.map((l) => (
        <li>
          <a href={l.href} aria-current={l.href === at ? "page" : undefined}>
            <span>{l.label}</span>
            {l.code && <code>{l.code}</code>}
            {marks[l.href] && (
              <i class="d-dot">
                <span class="ui-sr">
                  {t(`${marks[l.href]} 动过`, `Changed in ${marks[l.href]}`)}
                </span>
              </i>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
  const options = (label: string, of: readonly PageLink[]) => (
    <optgroup label={label}>
      {of.map((l) => (
        <option value={l.href} selected={l.href === at}>
          {l.label}
          {l.code && ` ${l.code}`}
        </option>
      ))}
    </optgroup>
  );
  return (
    <div class="w d-page">
      <nav
        class="d-side"
        aria-label={t("文档", "Documentation")}
        ref={(el) => {
          side = el;
        }}
      >
        {note}
        <h2>{t("框架", "Framework")}</h2>
        {links(FRAME)}
        {COMPONENT_GROUPS.map(([name, pages]) => (
          <>
            <h2>{name}</h2>
            {links(pages)}
          </>
        ))}
      </nav>
      <label class="d-jump">
        <span class="ui-sr">{t("打开哪一页", "Open a page")}</span>
        <select
          onChange={(e) => {
            location.href = address.href(e.currentTarget.value);
          }}
        >
          {options(t("框架", "Framework"), FRAME)}
          {COMPONENT_GROUPS.map(([name, pages]) => options(name, pages))}
        </select>
      </label>
      <article class="d-body">{children}</article>
      {parts.length > 1 && (
        <nav class="d-toc" aria-label={t("这一页", "On this page")}>
          <h2>{t("这一页", "On this page")}</h2>
          <ul>
            {parts.map((p) => (
              <li>
                <a
                  href={`#${p.id}`}
                  aria-current={() => (here.value === p.id ? "true" : undefined)}
                >
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

/** The page as Markdown: to copy for an AI, and to look at. code: the code alone, to copy first. */
export function ForAI({ text, code }: { text: () => string; code?: string }) {
  const open = signal(false),
    said = signal("");
  const copy = async (what: string, done: string) => {
    try {
      await navigator.clipboard.writeText(what);
      said.value = done;
    } catch {
      open.value = true;
      said.value = t("没能复制，请从下面选中复制", "Could not copy. Select the text below.");
    }
  };
  return (
    <div class="d-ai">
      {code && (
        <button
          type="button"
          class="main"
          onClick={() => copy(code, t("代码已复制", "The code is copied."))}
        >
          {t("复制代码", "Copy the code")}
        </button>
      )}
      <button
        type="button"
        class="soft"
        onClick={() => copy(text(), t("已复制，贴给 AI 就行", "Copied. Paste it to your AI."))}
      >
        {t("复制给 AI", "Copy for an AI")}
      </button>
      <button
        type="button"
        class="d-link"
        aria-expanded={() => open.value}
        onClick={() => {
          open.value = !open.peek();
        }}
      >
        {() =>
          open.value ? t("收起 Markdown", "Hide Markdown") : t("看 Markdown", "Show Markdown")
        }
      </button>
      <span role="status">{() => said.value}</span>
      {() => open.value && <pre tabindex="0">{text()}</pre>}
    </div>
  );
}

export const versionName = (v: string) =>
  v === "next" ? t("未发布", "Not released") : v === "0.0.0" ? t("第一阶段", "The first stage") : v;
export const KIND = {
  component: t("组件", "component"),
  function: t("函数", "function"),
  type: t("类型", "type"),
  value: t("值", "value"),
} as const;
export const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const TOKENS =
  /(\/\*[\s\S]*?\*\/|(?<![:"'\w])\/\/[^\n]*|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(?<=<\/?)([A-Za-z][\w.-]*)|\b(import|export|from|const|let|function|return|type|interface|extends|async|await|new|if|else|for|of|in|null|true|false|undefined|void|string|number|boolean|readonly|unknown)\b/g;
const CLASS = ["c-note", "c-text", "c-tag", "c-word"];
/** Code as text and coloured words: comments, strings, tags and the language's own words. */
function coloured(code: string): Child[] {
  const out: Child[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKENS)) {
    out.push(
      code.slice(at, m.index),
      <span class={CLASS[m.slice(1).findIndex((g) => g !== undefined)]}>{m[0]}</span>,
    );
    at = m.index + m[0].length;
  }
  return [...out, code.slice(at)];
}
export function Code({ children }: { children: string }) {
  const said = signal(t("复制", "Copy"));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      said.value = t("已复制", "Copied");
    } catch {
      said.value = t("没能复制", "Not copied");
    }
    setTimeout(() => {
      said.value = t("复制", "Copy");
    }, 1600);
  };
  return (
    <div class="code">
      <pre tabindex="0" lang="en">
        {coloured(children)}
      </pre>
      <button type="button" class="copy" onClick={copy}>
        <span aria-live="polite">{() => said.value}</span>
      </button>
    </div>
  );
}

/** The comment at the top of a file. */
export const Prose = ({ of }: { of: ReturnType<typeof usage> }) => (
  <div class="d-usage">{of.map((b) => (b.code ? <Code>{b.text}</Code> : <p>{b.text}</p>))}</div>
);

/** Markdown of the repository, and its headings for the contents. A link to a file that has a page here leads to it, any other to the repository. */
export function read(md: string, repo: string) {
  const HERE: Record<string, string> = {
    "AGENTS.md": "/rules",
    "THEMES.md": "/themes",
    "CHANGES.md": "/changes",
    "FRAMEWORKS.md": "/frameworks",
    "KITS.md": "/kits",
  };
  return markdown(md, {
    dropTitle: true,
    link: (h) =>
      HERE[h] ??
      (/^(https?:|#|\/|mailto:)/.test(h)
        ? h
        : `${repo}/blob/main/${docHref(h, "").replace(/^\//, "")}`),
  });
}
export const Text = ({ html }: { html: string }) => (
  <div
    class="text"
    ref={(el) =>
      onMount(() => {
        for (const c of el.querySelectorAll("pre")) {
          const at = document.createElement("div");
          c.replaceWith(at);
          render(at, () => <Code>{c.textContent!}</Code>);
        }
      })
    }
  >
    <Html html={html} />
  </div>
);

/** lines: what a version changed, to mark the members that are new or not as they were. */
export function Members({
  of,
  lines = [],
  version = "",
}: {
  of: Export;
  lines?: readonly Line[];
  version?: string;
}) {
  const all = Object.entries(of.members ?? {});
  return (
    <>
      {!of.members ? (
        <Code>{of.sig}</Code>
      ) : (
        all.length > 0 && (
          <div class="scroll" tabindex="0" role="group" aria-label={t("参数", "Props")}>
            <table class="members">
              <thead>
                <tr>
                  <th scope="col">{t("名字和类型", "Name and type")}</th>
                  <th scope="col">{t("说明", "What it is")}</th>
                </tr>
              </thead>
              <tbody>
                {all.map(([name, m]) => {
                  const l = lines.find((x) => x.name === name);
                  return (
                    <tr>
                      <th scope="row">
                        <code class="d-strong">{name}</code>
                        {!m.optional && <span class="must">{t("必填", "required")}</span>}
                        <code>{m.type}</code>
                      </th>
                      <td>
                        {m.doc && <p class="d-doc">{m.doc}</p>}
                        {m.first && (
                          <p>
                            {t("不写就是", "Default:")} <code>{m.first}</code>
                          </p>
                        )}
                        {l && (
                          <p>
                            <a href={`/changes/${version}`}>
                              {versionName(version)} {what(l.what)}
                            </a>
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
      {of.html && (
        <p class="quiet">
          {t("还可以写对应 HTML 标签的属性。", "It takes the attributes of its HTML element too.")}
        </p>
      )}
    </>
  );
}

const SIGN = {
  added: t("新增", "new"),
  removed: t("删掉", "removed"),
  changed: t("改了", "changed"),
} as const;
export const what = (w: Line["what"]) => SIGN[w];
/** What the build says of a value in English. */
const told = (s: string) =>
  t(s.replace(/ \(optional\)$/, "（可不写）").replace(/^a component's own$/, "组件变量"), s);
/** One of the two, with the words that are only in it marked. */
const Marked = ({ l, side }: { l: Line; side: "was" | "now" }) => (
  <code>
    {l.was && l.now
      ? between(told(l.was), told(l.now))
          .filter((b) => b.in === "both" || b.in === side)
          .map((b) => (b.in === "both" ? b.text : <mark>{b.text}</mark>))
      : told(l[side] ?? "")}
  </code>
);
export const Lines = ({ of }: { of: readonly Line[] }) => (
  <ul class="delta">
    {of.map((l) => (
      <li>
        {l.name && (
          <p>
            <code>{l.name}</code> <span class="quiet">{what(l.what)}</span>
          </p>
        )}
        {l.was && (
          <del>
            <Marked l={l} side="was" />
          </del>
        )}
        {l.now && (
          <ins>
            <Marked l={l} side="now" />
          </ins>
        )}
      </li>
    ))}
  </ul>
);

const n = (x: number) => x.toLocaleString(LOCALE);
/** The words of the parts that stand on the site itself; the examples keep those of dicranum. */
const ZH_WORDS: Partial<TableWords> = {
  filter: (label) => `筛选${label}`,
  min: "最小",
  max: "最大",
  from: "从",
  to: "到",
  anyDate: "不限日期",
  searchFailed: "没能搜索。",
  previousMonth: "上个月",
  nextMonth: "下个月",
  previousYear: "上一年",
  nextYear: "下一年",
  spans: [
    ["最近 7 天", 7],
    ["最近 30 天", 30],
    ["最近 90 天", 90],
    ["最近 365 天", 365],
  ],
  all: "全部",
  search: "搜索",
  loading: "加载中",
  noMatch: "没有匹配的",
  clear: "清除",
  clearAll: "全部清除",
  remove: (x) => `去掉 ${x}`,
  more: (a, b) => `${n(a)} / ${n(b)}，继续输入可以找到其他的`,
  rows: (a, b, of) => (of ? `第 ${n(a)}–${n(b)} 个，共 ${n(of)} 个` : "0 个"),
  page: (p, of) => `${n(p)} / ${n(of)}`,
  empty: "还没有内容。",
  none: "没有符合筛选的。",
  clearFilters: "清除筛选",
  failed: "没有读到。",
  retry: "再试一次",
  first: "第一页",
  previous: "上一页",
  next: "下一页",
  last: "最后一页",
  size: "每页",
  locale: "zh-CN",
};
export const TABLE_WORDS = t(ZH_WORDS, {});
/** The words of the charts on the site itself. */
const ZH_CHARTS: Partial<ChartWords> = {
  numbers: "看数字",
  nothing: "没有数据",
  total: "合计",
  spark: (first, last, low, high) => `从 ${first} 到 ${last}，最低 ${low}，最高 ${high}`,
  locale: "zh-CN",
};
export const CHARTS = t(ZH_CHARTS, {});
