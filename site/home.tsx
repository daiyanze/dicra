/** The first page: what dicranum is made of. A page of orders that shows what each change touches, the layers, one signal, every component to press, and what the newest version asks to look at. */
import {
  AreaChart,
  Badge,
  BarChart,
  Button,
  Check,
  computed,
  createTable,
  DataTable,
  DateRange,
  Dialog,
  effect,
  localSource,
  MultiSelect,
  Sparkline,
  signal,
  StatCard,
  Tabs,
  TextFilter,
  Tip,
  toast,
  type Child,
  type Filter,
} from "dicranum";
import { t, zh } from "./lang";
import { HOME_COLUMNS as COLUMNS, money, ROWS, STATUS } from "./orders";
import { AGENTS, figures, VERSUS } from "./bench";
import { tasks } from "./changes";
import { Bar, CHARTS, Code, kb, Seg, TABLE_WORDS, Tray, Two } from "./lib";
import type { SiteData } from "./model";
import { Touched } from "./touch";

const STATES = [["", t("全部", "All")], ...Object.entries(STATUS)] as [string, string][];
const QUARTERS = [...new Set(ROWS.map((r) => quarter(r.day)))].sort();
function quarter(day: string) {
  return `${day.slice(0, 4)} Q${Math.ceil(Number(day.slice(5, 7)) / 3)}`;
}

/** One signal, and everything on the page that reads it. */
function Orders() {
  const state = signal(""),
    rows = computed(() => (state.value ? ROWS.filter((r) => r.status === state.value) : ROWS));
  const sum = () => rows.value.reduce((n, r) => n + r.total, 0);
  const table = createTable({
    columns: COLUMNS,
    key: (r) => r.id,
    source: localSource(ROWS, COLUMNS),
    size: 5,
    sort: { key: "day", dir: "desc" },
    select: true,
    words: TABLE_WORDS,
  });
  effect(() => {
    const s = state.value;
    table.setFilter("status", s ? { in: [s] } : {});
  });
  const bars = () =>
    QUARTERS.map((q) => ({
      q,
      total: Math.round(
        rows.value.filter((r) => quarter(r.day) === q).reduce((n, r) => n + r.total, 0),
      ),
    }));
  return (
    <Tray class="hero-app">
      <Touched
        label={t(
          "先勾一行，再换一个状态，看各动了哪些元素。",
          "Tick a row, then choose another state, and see which elements each one changes.",
        )}
      >
        <div class="app-top">
          <b>{t("订单", "Orders")}</b>
          <Seg
            label={t("状态", "State")}
            value={() => state.value}
            of={STATES}
            set={(v) => {
              state.value = v;
            }}
          />
        </div>
        <div class="app-two">
          <div class="app-stats">
            <StatCard label={t("收入", "Revenue")} value={<>{() => money(sum(), true)}</>} />
            <StatCard
              label={t("订单数", "Orders")}
              value={<>{() => String(rows.value.length)}</>}
            />
            <StatCard
              label={t("平均每单", "Average")}
              value={<>{() => money(rows.value.length ? sum() / rows.value.length : 0)}</>}
            />
          </div>
          <BarChart
            label={t("每季度收入", "Revenue by quarter")}
            words={CHARTS}
            data={bars}
            x="q"
            series={[{ key: "total", label: t("收入", "Revenue") }]}
            format={(n) => money(n, true)}
            height={212}
          />
        </div>
        <DataTable table={table} label={t("订单", "Orders")} filters="none" />
      </Touched>
    </Tray>
  );
}

/** What each layer has, the name its size goes by in size.json, and the page that tells of it. */
const LAYERS: {
  name: string;
  about: string;
  items: [name: string, size: string | null, href: string][];
}[] = [
  {
    name: t("组件", "Components"),
    about: t("拿来就用，每个单独打包", "Ready to use, each bundled by itself"),
    items: [
      [t("数据表格", "Data table"), "<DataTable>, remoteSource", "/table"],
      [t("图表", "Charts"), "LineChart, AreaChart, BarChart", "/line-chart"],
      [t("筛选", "Filters"), "MultiSelect, NumberRange, TextFilter", "/table-filter"],
      [t("表单", "Form"), "Form, Field, Check", "/form"],
      [t("卡片", "Cards"), "Card, StatCard, Skeleton", "/stat-card"],
      [t("对话框", "Dialogs"), "Dialog, ask", "/dialog"],
      [t("输入和选择", "Input fields"), "NumberField, PasswordField, SearchField", "/number-field"],
      [t("菜单", "Menu"), "Menu", "/menu"],
      [t("应用外框", "App shell"), "Shell", "/shell"],
      [t("手机框架", "Phone screen"), "Screen, NavBar, TabBar, Fab", "/screen"],
      [t("底部弹层", "Bottom sheet"), "Sheet, choose", "/sheet"],
    ],
  },
  {
    name: t("只有行为", "Behaviour only"),
    about: t(
      "键盘、焦点、排序都管好，样子你来写",
      "Keys, focus and sorting are taken care of; the look is yours",
    ),
    items: [
      ["createTable", "createTable, localSource", "/api/createTable"],
      ["createSelect", "createSelect", "/select"],
      ["createChart", null, "/api/createChart"],
      ["createDateRange", null, "/api/createDateRange"],
      ["createMultiSelect", null, "/api/createMultiSelect"],
    ],
  },
  {
    name: t("框架", "Framework"),
    about: t("没有依赖，也能单独用", "No dependencies, and usable by itself"),
    items: [
      [
        t("signal、JSX、<For>", "signal, JSX, <For>"),
        "signals, JSX, <For>, <Catch>",
        "/framework#signal",
      ],
      [t("路由和读数据", "Router and data"), "router, loader", "/framework#router"],
      [t("表单检查", "Form checks"), "forms", "/framework#form"],
      [t("跟着条件重读", "Read again when a filter changes"), "liveData", "/framework#data"],
      [t("服务端渲染后接管", "Taking over a server's HTML"), "hydrate", "/framework#server"],
    ],
  },
];

const tile = (t: {
  name: string;
  /** What one does with it, for the choice above: press, type, open, read. */ kinds: string;
  wide?: boolean;
  children: Child;
}) => t;
function Tiles() {
  const kind = signal(""),
    open = signal(false),
    tab = signal("day"),
    on = signal<Filter>({ in: ["paid", "open"] }),
    text = signal<Filter>({}),
    busy = signal(false);
  const all = [
    tile({
      name: t("按钮", "Buttons"),
      kinds: "press",
      children: (
        <div class="mid">
          <Button
            kind="main"
            onClick={() => {
              busy.value = true;
              setTimeout(() => {
                busy.value = false;
                toast(t("已保存", "Saved"));
              }, 1200);
            }}
            busy={() => busy.value}
          >
            {t("保存", "Save changes")}
          </Button>
          <Button>{t("导出", "Export")}</Button>
          <Button kind="danger">{t("退款", "Refund")}</Button>
        </div>
      ),
    }),
    tile({
      name: t("标签页", "Tabs"),
      kinds: "press",
      children: (
        <Tabs
          label={t("时间", "Window")}
          value={tab}
          items={[
            ["day", t("日", "Day"), [3, 5, 4, 8, 6, 9]],
            ["week", t("周", "Week"), [9, 7, 8, 5, 6, 4]],
            ["month", t("月", "Month"), [2, 3, 5, 6, 8, 9]],
          ].map(([v, l, seen]) => ({
            value: v as string,
            label: l as string,
            panel: () => (
              <Sparkline
                label={t(`访客，${l as string}`, `Visitors, ${l as string}`)}
                values={seen as number[]}
                area
              />
            ),
          }))}
        />
      ),
    }),
    tile({
      name: t("多选", "Multi-select"),
      kinds: "type",
      children: (
        <MultiSelect
          label={t("状态", "State")}
          value={on}
          items={Object.entries(STATUS).map(([value, label]) => ({ value, label }))}
          words={TABLE_WORDS}
        />
      ),
    }),
    tile({
      name: t("图表", "Chart"),
      kinds: "read",
      wide: true,
      children: (
        <AreaChart
          label={t("各渠道的销售额", "Sales by channel")}
          words={CHARTS}
          data={[21, 22, 23.5, 24, 26, 27.5].map((w, i) => ({
            month: `2026-${String(i + 7).padStart(2, "0")}`,
            web: w * 1000,
            shop: 14000 - i * 700,
          }))}
          x="month"
          stacked
          smooth
          series={[
            { key: "web", label: t("网店", "Web") },
            { key: "shop", label: t("门店", "Shop") },
          ]}
          format={(n) => money(n, true)}
          height={190}
        />
      ),
    }),
    tile({
      name: t("对话框", "Dialog"),
      kinds: "open",
      children: (
        <div class="mid">
          <Button
            onClick={() => {
              open.value = true;
            }}
          >
            {t("打开订单 1042", "Open order 1042")}
          </Button>
          <Dialog
            open={open}
            title={t("订单 1042", "Order 1042")}
            words={t({ close: "关闭", yes: "好", no: "取消" }, undefined)}
            actions={
              <Button
                kind="main"
                onClick={() => {
                  open.value = false;
                }}
              >
                {t("好了", "Done")}
              </Button>
            }
          >
            {() => (
              <p>
                {t("Ada Lopez，3 件。", "Ada Lopez, 3 items. ")}
                <Badge tone="good">{STATUS.paid}</Badge>
              </p>
            )}
          </Dialog>
        </div>
      ),
    }),
    tile({
      name: t("开关和勾选", "Switches and checkboxes"),
      kinds: "press",
      children: (
        <div class="col">
          <Check name="tile-open" label={t("接受订单", "Open for orders")} toggle checked />
          <Check name="tile-mail" label={t("每周报告", "Weekly report")} toggle />
          <Check name="tile-tax" label={t("价格含税", "Prices with tax")} checked />
        </div>
      ),
    }),
    tile({
      name: t("日期区间", "Date range"),
      kinds: "type open",
      children: (
        <DateRange
          label={t("日期", "Day")}
          words={TABLE_WORDS}
          value={signal<Filter>({ from: "2026-12-08", to: "2026-12-17" })}
        />
      ),
    }),
    tile({
      name: t("数字卡片", "Stat card"),
      kinds: "read",
      children: (
        <StatCard
          label={t("收入", "Revenue")}
          value="$12.4K"
          change={0.12}
          note={t("和上个月比", "from last month")}
          trend={[5, 6, 4, 7, 8, 6, 9, 11, 10, 12]}
        />
      ),
    }),
    tile({
      name: t("提示", "Tooltip"),
      kinds: "open",
      children: (
        <div class="mid">
          <Tip text={t("每小时重新读一次", "Read again every hour")}>
            <Button>{t("指着我", "Point at me")}</Button>
          </Tip>
        </div>
      ),
    }),
    tile({
      name: t("状态", "States"),
      kinds: "read",
      children: (
        <div class="mid">
          <Badge tone="good">{STATUS.paid}</Badge>
          <Badge>{STATUS.shipped}</Badge>
          <Badge tone="warn">{STATUS.open}</Badge>
          <Badge tone="bad">{STATUS.refunded}</Badge>
        </div>
      ),
    }),
    tile({
      name: t("文字筛选", "Text filter"),
      kinds: "type",
      children: (
        <TextFilter
          label={t("客户", "Customer")}
          value={text}
          placeholder={t("名字", "Name")}
          words={TABLE_WORDS}
        />
      ),
    }),
  ];
  return (
    <>
      <Seg
        label={t("看哪一类", "Which kind")}
        value={() => kind.value}
        of={[
          ["", t("全部", "All")],
          ["press", t("按", "Press")],
          ["type", t("填", "Type")],
          ["open", t("弹出", "Open")],
          ["read", t("看数", "Read")],
        ]}
        set={(v) => {
          kind.value = v;
        }}
      />
      <div class="tiles">
        {all.map((t) => (
          <div
            class="tile"
            data-wide={t.wide}
            hidden={() => !!kind.value && !t.kinds.split(" ").includes(kind.value)}
          >
            <Tray foot={<p class="tile-name">{t.name}</p>}>{t.children}</Tray>
          </div>
        ))}
      </div>
    </>
  );
}

export function Start({ d }: { d: SiteData }) {
  const c = d.changes[0],
    n = c ? tasks(c).length : 0;
  return (
    <>
      <section class="hero w">
        <div class="hero-words">
          <Two
            level={1}
            a={t("网页和 App 里的页面，", "Pages for the web and for apps: ")}
            b={t("一套组件加一个框架。", "components, and a framework under them.")}
          />
          <div>
            {zh ? (
              <p>
                数据表格是最强的一块，表单、弹出、导航和手机手势也都有。底下是我们自己写的框架：signal、JSX、路由和读数据，没有依赖，全部加起来{" "}
                {kb(d.sizes.everything)}（gzip），用到哪个才打包哪个。已经有 React、Preact、Vue 或
                Svelte 的页面，也能
                <a href="/frameworks">只拿组件去用</a>。
              </p>
            ) : (
              <p>
                The data table is the strongest part; forms, overlays, navigation and phone gestures
                are here too. Under them is a framework of our own: signals, JSX, a router and data
                loading, with no dependencies. All of it together is {kb(d.sizes.everything)}{" "}
                gzipped, and only what you use is bundled. A page in React, Preact, Vue or Svelte
                can also <a href="/frameworks">take the components alone</a>.
              </p>
            )}
            <div class="acts">
              <a class="main" href="/framework">
                {t("看框架怎么工作", "How the framework works")}
              </a>
              <a class="soft" href="/table">
                {t("看组件", "See the components")}
              </a>
            </div>
          </div>
        </div>
        <Orders />
      </section>

      <section class="w">
        <div class="sec">
          <Two
            a={t("一层压着一层，", "One layer on another. ")}
            b={t("从哪一层开始用都行。", "Start at whichever you like.")}
          />
          <p>
            {t(
              "组件是用下面两层写的，没有借别的库。只要框架，就只打包框架。",
              "The components are written with the two layers under them and no other library. If you only want the framework, only the framework is bundled.",
            )}
          </p>
        </div>
        <Tray bare class="layers">
          {LAYERS.map((l) => (
            <div class="layer">
              <div>
                <h3>{l.name}</h3>
                <p>{l.about}</p>
              </div>
              <ul>
                {l.items.map(([n, s, href]) => (
                  <li>
                    <a href={href}>
                      <span>{n}</span>
                      {s && <small>{kb(d.sizes[s])}</small>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Tray>
      </section>

      <section class="w">
        <div class="sec">
          <Two
            a={t("改一个 signal，", "Change a signal, ")}
            b={t("只动读过它的地方。", "and only what read it changes.")}
          />
          {zh ? (
            <p>
              JSX 由打包工具<a href="/framework#compile">编译成函数调用</a>，一调用就做出真的
              DOM，组件函数只跑一次。没有虚拟 DOM，也没有整棵重画再比较。
            </p>
          ) : (
            <p>
              Your bundler <a href="/framework#compile">compiles JSX into function calls</a>. Each
              call makes real DOM, and a component runs only once. There is no virtual DOM, and
              nothing is drawn whole and then compared.
            </p>
          )}
        </div>
        <div class="half">
          <Tray
            foot={
              <Code>{`const n = signal(1);\n\n<p>${t("数量", "Count")} {n}</p>\n<p>${t("合计", "Sum")} {() => money(n.value * 12.5)}</p>\n<p>${t("运费", "Shipping")} $4.00</p>\n<Button onClick={() => n.value++}>${t("加一件", "One more")}</Button>`}</Code>
            }
          >
            <Cart />
          </Tray>
          <div class="says">
            <h3>{t("和 React、Preact、Vue 比", "Next to React, Preact and Vue")}</h3>
            <Versus />
            <p class="small">
              {t(
                "同样的页面各写一份，2026-12-27，Chrome 159，中位数，算到排版完成。机器有噪声，只差几个百分点不算差距。",
                "The same pages written in each, on 2026-12-27 in Chrome 159: the median, up to the end of layout. The machine is noisy, so a few per cent are no difference. ",
              )}
              <a href="/framework#bench">{t("看全部数字", "All the numbers")}</a>
            </p>
          </div>
        </div>
      </section>

      <section class="w">
        <div class="sec">
          <Two
            a={t("直接在这里试，", "Try them here. ")}
            b={t("每一格都是真的组件。", "Every tile is the real component.")}
          />
          <div class="acts">
            <a class="soft" href="/table">
              {t("看文档", "Documentation")}
            </a>
            <a class="soft" href="/blocks">
              {t("抄整块页面", "Copy whole pages")}
            </a>
          </div>
        </div>
        <Tiles />
      </section>

      <section class="w">
        <div class="sec">
          <Two
            a={t("写给人，也写给 AI。", "Written for people, and for AI. ")}
            b={t("一页规则，写错了会说怎么改。", "One page of rules, and errors that say the fix.")}
          />
        </div>
        <div class="half">
          <Tray
            foot={
              <p class="tile-name">{t("写错时的提示", "What it says when the code is wrong")}</p>
            }
          >
            <pre
              class="say"
              tabindex="0"
            >{`dicranum: <Tabs label="Reports">: panel is a function,\npanel: () => <Sales />, so that a tab nobody opens\nis never made.`}</pre>
          </Tray>
          <div class="says">
            <h3>
              {t(
                `让 AI 写 8 个小任务，${AGENTS.of} 次里 ${AGENTS.right} 次一遍写对`,
                `Eight small tasks given to an AI: right the first time in ${AGENTS.right} of ${AGENTS.of}`,
              )}
            </h3>
            <p>
              {t(
                `两个模型，各写两遍，只给它看 AGENTS.md，写完放进 Chrome 里测。唯一错的一次是漏写了测试用的 id。Preact 不给文档是 ${AGENTS.of} 次里 ${AGENTS.preact} 次对，所以这些题分不出谁更好，只说明没见过 dicranum 的 AI 也能上手。`,
                `Two models wrote each task twice with only AGENTS.md to read, and the results were tested in Chrome. The one failure left out an id that the test needed. Preact, with no documentation, was right in ${AGENTS.preact} of ${AGENTS.of}. So these tasks do not say which is better, only that an AI that has never seen dicranum can use it.`,
              )}
            </p>
          </div>
        </div>
      </section>

      {c && (
        <section class="w">
          <a class="next" href={`/changes/${c.version}`}>
            <span>
              {c.version === "next" ? (
                <b>{t("还没发布的更改", "Changes not released yet")}</b>
              ) : (
                <>
                  {t("升级到 ", "Updating to ")}
                  <b>{c.version}</b>
                </>
              )}
              {n
                ? t(`，有 ${n} 件事要核对`, `: ${n} ${n === 1 ? "thing" : "things"} to check`)
                : t("，不用改旧代码", ": no old code to change")}
            </span>
            <span class="pill">
              {n ? t("逐条核对", "Go through them") : t("看改了什么", "What changed")}
            </span>
          </a>
        </section>
      )}
    </>
  );
}

/** Three lines of a cart. Only two of them read the signal. */
export function Cart() {
  const n = signal(1);
  return (
    <Touched>
      <div class="cart">
        <p>
          <span>{t("数量", "Count")}</span>
          <b>{n}</b>
        </p>
        <p>
          <span>{t("合计", "Sum")}</span>
          <b>{() => money(n.value * 12.5)}</b>
        </p>
        <p>
          <span>{t("运费", "Shipping")}</span>
          <b>$4.00</b>
        </p>
        <div>
          <Button
            kind="main"
            onClick={() => {
              n.value++;
            }}
          >
            {t("加一件", "One more")}
          </Button>
          <Button
            onClick={() => {
              n.value = 1;
            }}
          >
            {t("重来", "Start again")}
          </Button>
        </div>
      </div>
    </Touched>
  );
}
const Versus = () => (
  <table class="vs">
    <thead>
      <tr>
        <th>{t("做什么", "What it does")}</th>
        {["dicranum", "React", "Preact", "Vue"].map((name) => (
          <th>{name}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {VERSUS.map(([line, label]) => {
        const four = figures(line).slice(0, 4),
          max = Math.max(...four.map(Number));
        return (
          <tr>
            <th>{label}</th>
            {four.map((v) => (
              <td>
                <Bar n={Number(v)} max={max} />
                {v}
              </td>
            ))}
          </tr>
        );
      })}
    </tbody>
  </table>
);
