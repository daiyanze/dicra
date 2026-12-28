/**
 * The table, the filters and the charts in the other frameworks: the samples of test/install/<framework>/src/uses, where test:package checks their types and
 * draws them. A page of a component shows its own; /frameworks shows all three.
 */
import { signal, store, type Child } from "dicra";
import { Code, kb, Seg, Tray } from "./lib";
import { FRAMEWORKS, type FrameworkId, type SiteData } from "./model";

const first = store.get("framework") as FrameworkId | null;
/** The one the reader writes in: chosen once, and every page shows it. */
const chosen = signal<FrameworkId>(FRAMEWORKS.some((f) => f.id === first) ? first! : "react");
const choose = (id: string) => {
  chosen.value = id as FrameworkId;
  store.set("framework", id);
};
export const FrameworkPick = () => (
  <Seg
    label="框架"
    value={() => chosen.value}
    of={FRAMEWORKS.map((f) => [f.id, f.label] as const)}
    set={choose}
  />
);

/** One part's sample in the chosen framework. pick: with the choice over it. */
export const Use = ({ part, d, pick }: { part: string; d: SiteData; pick?: boolean }) => (
  <Tray bare class="use">
    {pick && (
      <div class="knobs">
        <FrameworkPick />
      </div>
    )}
    {() => <Code>{d.uses[part][chosen.value]}</Code>}
  </Tray>
);

const PARTS: { id: string; title: string; about: Child }[] = [
  {
    id: "table",
    title: "表格",
    about: (
      <>
        单元格、展开的内容和表格上面的按钮由你的框架画，拿得到页面自己的 context 和状态。别的设置和{" "}
        <a href="/table">DataTable</a> 一样。
      </>
    ),
  },
  {
    id: "filters",
    title: "筛选",
    about: (
      <>
        值是一个普通对象，<code>passes</code> 用它挑出行。服务器来筛时，把这个对象发过去。组件见
        <a href="/table-filter">表格筛选</a>。
      </>
    ),
  },
  {
    id: "charts",
    title: "图表",
    about: (
      <>
        数据换了就重画，<code>busy</code> 时旧的先留着。组件见<a href="/line-chart">折线图</a>。
      </>
    ),
  },
];
export const useParts = [
  { id: "install", label: "安装" },
  ...PARTS.map((p) => ({ id: `use-${p.id}`, label: p.title })),
];
export const Uses = ({ d }: { d: SiteData }) => (
  <>
    <h2 id="install">安装</h2>
    <Tray bare class="use">
      <Code>{`npm install dicra\n\n// 在入口文件里载入一次样式\nimport "dicra/shapes/data.css";\nimport "dicra/themes/soft.css";\nimport "dicra/filters"; // 表格的列有筛选时才要`}</Code>
    </Tray>
    <p>
      只有用到的部分会进你的包。单独一个表格，不算框架自己，gzip 后是{" "}
      {() => kb(d.sizes[`in ${FRAMEWORKS.find((f) => f.id === chosen.value)!.label}: DataTable`])}
      ，样式另算。
    </p>
    <div class="use-pick">
      <FrameworkPick />
    </div>
    {PARTS.map((p) => (
      <>
        <h2 id={`use-${p.id}`}>{p.title}</h2>
        <p>{p.about}</p>
        <Use part={p.id} d={d} />
      </>
    ))}
  </>
);
