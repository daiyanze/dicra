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
  type Child,
  type TableWords,
} from "dicra";
import type { Export, Line, SiteData } from "./model";
import { namesOf, PART_GROUPS, PART_PAGES } from "./parts";
import { between, type usage } from "./words";

const loader = createLoader();
/** The page's own folder may be anywhere, so the address is a relative one. */
export const data = () => loader.load<SiteData>("./data.json");

export const LOOKS = {
  ui: ["soft", "quiet", "ticket"],
  theme: ["", "light", "dark"],
  density: ["compact", "normal", "roomy"],
} as const;
export type LookKey = keyof typeof LOOKS;
const SAYS: Record<string, string> = {
  "": "跟随系统",
  light: "浅",
  dark: "深",
  compact: "紧凑",
  normal: "正常",
  roomy: "宽松",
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
    <Pick k="ui" label="主题" />
    <Pick k="density" label="疏密" />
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
      document.title = `${title} · dicra 文档`;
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
  { href: "/framework", label: "怎么工作" },
  { href: "/frameworks", label: "用在 React、Vue 里" },
  { href: "/kits", label: "和别的组件库一起用" },
  { href: "/themes", label: "主题" },
  { href: "/rules", label: "写法规则" },
  { href: "/api", label: "全部接口" },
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
                <span class="ui-sr">{marks[l.href]} 动过</span>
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
        aria-label="文档"
        ref={(el) => {
          side = el;
        }}
      >
        {note}
        <h2>框架</h2>
        {links(FRAME)}
        {COMPONENT_GROUPS.map(([name, pages]) => (
          <>
            <h2>{name}</h2>
            {links(pages)}
          </>
        ))}
      </nav>
      <label class="d-jump">
        <span class="ui-sr">打开哪一页</span>
        <select
          onChange={(e) => {
            location.href = address.href(e.currentTarget.value);
          }}
        >
          {options("框架", FRAME)}
          {COMPONENT_GROUPS.map(([name, pages]) => options(name, pages))}
        </select>
      </label>
      <article class="d-body">{children}</article>
      {parts.length > 1 && (
        <nav class="d-toc" aria-label="这一页">
          <h2>这一页</h2>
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

/** The page as Markdown: to copy for an AI, and to look at. */
export function ForAI({ text }: { text: () => string }) {
  const open = signal(false),
    said = signal("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      said.value = "已复制，贴给 AI 就行";
    } catch {
      open.value = true;
      said.value = "没能复制，请从下面选中复制";
    }
  };
  return (
    <div class="d-ai">
      <button type="button" class="soft" onClick={copy}>
        复制给 AI
      </button>
      <button
        type="button"
        class="d-link"
        aria-expanded={() => open.value}
        onClick={() => {
          open.value = !open.peek();
        }}
      >
        {() => (open.value ? "收起 Markdown" : "看 Markdown")}
      </button>
      <span role="status">{() => said.value}</span>
      {() => open.value && <pre tabindex="0">{text()}</pre>}
    </div>
  );
}

export const versionName = (v: string) =>
  v === "next" ? "未发布" : v === "0.0.0" ? "第一阶段" : v;
export const KIND = { component: "组件", function: "函数", type: "类型", value: "值" } as const;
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
  const said = signal("复制");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      said.value = "已复制";
    } catch {
      said.value = "没能复制";
    }
    setTimeout(() => {
      said.value = "复制";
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
  <div class="d-usage" lang="en">
    {of.map((b) => (b.code ? <Code>{b.text}</Code> : <p>{b.text}</p>))}
  </div>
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
export const Text = ({ html, lang }: { html: string; lang?: string }) => (
  <div
    class="text"
    lang={lang}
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
          <div class="scroll" tabindex="0" role="group" aria-label="参数">
            <table class="members">
              <thead>
                <tr>
                  <th scope="col">名字和类型</th>
                  <th scope="col">说明</th>
                </tr>
              </thead>
              <tbody>
                {all.map(([name, m]) => {
                  const l = lines.find((x) => x.name === name);
                  return (
                    <tr>
                      <th scope="row">
                        <code class="d-strong">{name}</code>
                        {!m.optional && <span class="must">必填</span>}
                        <code>{m.type}</code>
                      </th>
                      <td>
                        {m.doc && <p lang="en">{m.doc}</p>}
                        {m.first && (
                          <p>
                            不写就是 <code>{m.first}</code>
                          </p>
                        )}
                        {l && (
                          <p>
                            <a href={`/changes/${version}`}>
                              {version === "next" ? "未发布" : version} {what(l.what)}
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
      {of.html && <p class="quiet">还可以写对应 HTML 标签的属性。</p>}
    </>
  );
}

const SIGN = { added: "新增", removed: "删掉", changed: "改了" } as const;
export const what = (w: Line["what"]) => SIGN[w];
/** One of the two, with the words that are only in it marked. */
const Marked = ({ l, side }: { l: Line; side: "was" | "now" }) => (
  <code>
    {l.was && l.now
      ? between(l.was, l.now)
          .filter((b) => b.in === "both" || b.in === side)
          .map((b) => (b.in === "both" ? b.text : <mark>{b.text}</mark>))
      : l[side]}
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

const n = (x: number) => x.toLocaleString("zh-CN");
export const TABLE_WORDS: Partial<TableWords> = {
  filter: (label) => `筛选${label}`,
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
