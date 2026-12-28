/** The first page: what dicra is made of. A page of orders that shows what each change touches, the layers, one signal, every component to press, and what the newest version asks to look at. */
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
} from "dicra";
import { COLUMNS, money, ROWS } from "./orders";
import { AGENTS, figures, VERSUS } from "./bench";
import { tasks } from "./changes";
import { Bar, Code, kb, Seg, Tray, Two } from "./lib";
import type { SiteData } from "./model";
import { Touched } from "./touch";

const STATES = [
  ["", "全部"],
  ["paid", "paid"],
  ["shipped", "shipped"],
  ["open", "open"],
  ["refunded", "refunded"],
] as const;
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
      <Touched label="先勾一行，再换一个状态，看各动了哪些元素。">
        <div class="app-top">
          <b>Orders</b>
          <Seg
            label="状态"
            value={() => state.value}
            of={STATES}
            set={(v) => {
              state.value = v;
            }}
          />
        </div>
        <div class="app-two">
          <div class="app-stats">
            <StatCard label="Revenue" value={<>{() => money(sum(), true)}</>} />
            <StatCard label="Orders" value={<>{() => String(rows.value.length)}</>} />
            <StatCard
              label="Average"
              value={<>{() => money(rows.value.length ? sum() / rows.value.length : 0)}</>}
            />
          </div>
          <BarChart
            label="Revenue by quarter"
            data={bars}
            x="q"
            series={[{ key: "total", label: "Revenue" }]}
            format={(n) => money(n, true)}
            height={212}
          />
        </div>
        <DataTable table={table} label="Orders" filters="none" />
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
    name: "组件",
    about: "拿来就用，每个单独打包",
    items: [
      ["数据表格", "<DataTable>, remoteSource", "/table"],
      ["图表", "LineChart, AreaChart, BarChart", "/line-chart"],
      ["筛选", "MultiSelect, NumberRange, TextFilter", "/table-filter"],
      ["表单", "Form, Field, Check", "/form"],
      ["卡片", "Card, StatCard, Skeleton", "/stat-card"],
      ["对话框", "Dialog, ask", "/dialog"],
      ["输入和选择", "NumberField, PasswordField, SearchField", "/number-field"],
      ["菜单", "Menu", "/menu"],
      ["应用外框", "Shell", "/shell"],
      ["手机框架", "Screen, NavBar, TabBar, Fab", "/screen"],
      ["底部弹层", "Sheet, choose", "/sheet"],
    ],
  },
  {
    name: "只有行为",
    about: "键盘、焦点、排序都管好，样子你来写",
    items: [
      ["createTable", "createTable, localSource", "/api/createTable"],
      ["createSelect", "createSelect", "/select"],
      ["createChart", null, "/api/createChart"],
      ["createDateRange", null, "/api/createDateRange"],
      ["createMultiSelect", null, "/api/createMultiSelect"],
    ],
  },
  {
    name: "框架",
    about: "没有依赖，也能单独用",
    items: [
      ["signal、JSX、<For>", "signals, JSX, <For>, <Catch>", "/framework#signal"],
      ["路由和读数据", "router, loader", "/framework#router"],
      ["表单检查", "forms", "/framework#form"],
      ["跟着条件重读", "liveData", "/framework#data"],
      ["服务端渲染后接管", "hydrate", "/framework#server"],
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
      name: "按钮",
      kinds: "press",
      children: (
        <div class="mid">
          <Button
            kind="main"
            onClick={() => {
              busy.value = true;
              setTimeout(() => {
                busy.value = false;
                toast("Saved");
              }, 1200);
            }}
            busy={() => busy.value}
          >
            Save changes
          </Button>
          <Button>Export</Button>
          <Button kind="danger">Refund</Button>
        </div>
      ),
    }),
    tile({
      name: "标签页",
      kinds: "press",
      children: (
        <Tabs
          label="Window"
          value={tab}
          items={[
            ["day", "Day", [3, 5, 4, 8, 6, 9]],
            ["week", "Week", [9, 7, 8, 5, 6, 4]],
            ["month", "Month", [2, 3, 5, 6, 8, 9]],
          ].map(([v, l, t]) => ({
            value: v as string,
            label: l as string,
            panel: () => (
              <Sparkline label={`Visitors, ${l as string}`} values={t as number[]} area />
            ),
          }))}
        />
      ),
    }),
    tile({
      name: "多选",
      kinds: "type",
      children: (
        <MultiSelect
          label="State"
          value={on}
          items={["paid", "shipped", "open", "refunded"].map((x) => ({ value: x, label: x }))}
        />
      ),
    }),
    tile({
      name: "图表",
      kinds: "read",
      wide: true,
      children: (
        <AreaChart
          label="Sales by channel"
          data={[21, 22, 23.5, 24, 26, 27.5].map((w, i) => ({
            month: `2026-${String(i + 7).padStart(2, "0")}`,
            web: w * 1000,
            shop: 14000 - i * 700,
          }))}
          x="month"
          stacked
          smooth
          series={[
            { key: "web", label: "Web" },
            { key: "shop", label: "Shop" },
          ]}
          format={(n) => money(n, true)}
          height={190}
        />
      ),
    }),
    tile({
      name: "对话框",
      kinds: "open",
      children: (
        <div class="mid">
          <Button
            onClick={() => {
              open.value = true;
            }}
          >
            Open order 1042
          </Button>
          <Dialog
            open={open}
            title="Order 1042"
            actions={
              <Button
                kind="main"
                onClick={() => {
                  open.value = false;
                }}
              >
                Done
              </Button>
            }
          >
            {() => (
              <p>
                Ada Lopez, 3 items. <Badge tone="good">paid</Badge>
              </p>
            )}
          </Dialog>
        </div>
      ),
    }),
    tile({
      name: "开关和勾选",
      kinds: "press",
      children: (
        <div class="col">
          <Check name="tile-open" label="Open for orders" toggle checked />
          <Check name="tile-mail" label="Weekly report" toggle />
          <Check name="tile-tax" label="Prices with tax" checked />
        </div>
      ),
    }),
    tile({
      name: "日期区间",
      kinds: "type open",
      children: (
        <DateRange label="Day" value={signal<Filter>({ from: "2026-12-08", to: "2026-12-17" })} />
      ),
    }),
    tile({
      name: "数字卡片",
      kinds: "read",
      children: (
        <StatCard
          label="Revenue"
          value="$12.4K"
          change={0.12}
          note="from last month"
          trend={[5, 6, 4, 7, 8, 6, 9, 11, 10, 12]}
        />
      ),
    }),
    tile({
      name: "提示",
      kinds: "open",
      children: (
        <div class="mid">
          <Tip text="Read again every hour">
            <Button>Point at me</Button>
          </Tip>
        </div>
      ),
    }),
    tile({
      name: "状态",
      kinds: "read",
      children: (
        <div class="mid">
          <Badge tone="good">paid</Badge>
          <Badge>shipped</Badge>
          <Badge tone="warn">open</Badge>
          <Badge tone="bad">refunded</Badge>
        </div>
      ),
    }),
    tile({
      name: "文字筛选",
      kinds: "type",
      children: <TextFilter label="Customer" value={text} placeholder="Name" />,
    }),
  ];
  return (
    <>
      <Seg
        label="看哪一类"
        value={() => kind.value}
        of={[
          ["", "全部"],
          ["press", "按"],
          ["type", "填"],
          ["open", "弹出"],
          ["read", "看数"],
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
          <Two level={1} a="网页和 App 里的页面，" b="一套组件加一个框架。" />
          <div>
            <p>
              数据表格是最强的一块，表单、弹出、导航和手机手势也都有。底下是我们自己写的框架：signal、JSX、路由和读数据，没有依赖，全部加起来{" "}
              {kb(d.sizes.everything)}（gzip），用到哪个才打包哪个。已经有 React、Preact、Vue 或
              Svelte 的页面，也能
              <a href="/frameworks">只拿组件去用</a>。
            </p>
            <div class="acts">
              <a class="main" href="/framework">
                看框架怎么工作
              </a>
              <a class="soft" href="/table">
                看组件
              </a>
            </div>
          </div>
        </div>
        <Orders />
      </section>

      <section class="w">
        <div class="sec">
          <Two a="一层压着一层，" b="从哪一层开始用都行。" />
          <p>组件是用下面两层写的，没有借别的库。只要框架，就只打包框架。</p>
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
          <Two a="改一个 signal，" b="只动读过它的地方。" />
          <p>
            JSX 由打包工具<a href="/framework#compile">编译成函数调用</a>，一调用就做出真的
            DOM，组件函数只跑一次。没有虚拟 DOM，也没有整棵重画再比较。
          </p>
        </div>
        <div class="half">
          <Tray
            foot={
              <Code>{`const n = signal(1);\n\n<p>数量 {n}</p>\n<p>合计 {() => money(n.value * 12.5)}</p>\n<p>运费 $4.00</p>\n<Button onClick={() => n.value++}>加一件</Button>`}</Code>
            }
          >
            <Cart />
          </Tray>
          <div class="says">
            <h3>和 React、Preact、Vue 比</h3>
            <Versus />
            <p class="small">
              同样的页面各写一份，2026-12-27，Chrome
              159，中位数，算到排版完成。机器有噪声，只差几个百分点不算差距。
              <a href="/framework#bench">看全部数字</a>
            </p>
          </div>
        </div>
      </section>

      <section class="w">
        <div class="sec">
          <Two a="直接在这里试，" b="每一格都是真的组件。" />
          <a class="soft" href="/table">
            看文档
          </a>
        </div>
        <Tiles />
      </section>

      <section class="w">
        <div class="sec">
          <Two a="写给人，也写给 AI。" b="一页规则，写错了会说怎么改。" />
        </div>
        <div class="half">
          <Tray foot={<p class="tile-name">写错时的提示</p>}>
            <pre
              class="say"
              tabindex="0"
            >{`dicra: <Tabs label="Reports">: panel is a function,\npanel: () => <Sales />, so that a tab nobody opens\nis never made.`}</pre>
          </Tray>
          <div class="says">
            <h3>
              让 AI 写 8 个小任务，{AGENTS.of} 次里 {AGENTS.right} 次一遍写对
            </h3>
            <p>
              两个模型，各写两遍，只给它看 AGENTS.md，写完放进 Chrome
              里测。唯一错的一次是漏写了测试用的 id。Preact 不给文档是 {AGENTS.of} 次里{" "}
              {AGENTS.preact} 次对，所以这些题分不出谁更好，只说明没见过 dicra 的 AI 也能上手。
            </p>
          </div>
        </div>
      </section>

      {c && (
        <section class="w">
          <a class="next" href={`/changes/${c.version}`}>
            <span>
              {c.version === "next" ? (
                <b>还没发布的更改</b>
              ) : (
                <>
                  升级到 <b>{c.version}</b>
                </>
              )}
              ，{n ? `有 ${n} 件事要核对` : "不用改旧代码"}
            </span>
            <span class="pill">{n ? "逐条核对" : "看改了什么"}</span>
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
          <span>数量</span>
          <b>{n}</b>
        </p>
        <p>
          <span>合计</span>
          <b>{() => money(n.value * 12.5)}</b>
        </p>
        <p>
          <span>运费</span>
          <b>$4.00</b>
        </p>
        <div>
          <Button
            kind="main"
            onClick={() => {
              n.value++;
            }}
          >
            加一件
          </Button>
          <Button
            onClick={() => {
              n.value = 1;
            }}
          >
            重来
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
        <th>做什么</th>
        {["dicra", "React", "Preact", "Vue"].map((name) => (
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
