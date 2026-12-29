/**
 * The table, the filters, the charts and a talk with a model in the other frameworks: the samples of test/install/<framework>/src/uses, where test:package checks their types and
 * draws them. A page of a component shows its own; /frameworks shows all of them.
 */
import { signal, store, type Child } from "dicranum";
import { t, zh } from "./lang";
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
    label={t("框架", "Framework")}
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
    title: t("表格", "Table"),
    about: zh ? (
      <>
        单元格、展开的内容和表格上面的按钮由你的框架画，拿得到页面自己的 context 和状态。别的设置和{" "}
        <a href="/table">DataTable</a> 一样。
      </>
    ) : (
      <>
        Your framework draws the cells, what a row opens and the buttons over the table, with the
        page's own context and state. The other settings are those of <a href="/table">DataTable</a>
        .
      </>
    ),
  },
  {
    id: "extras",
    title: t("分组、列宽、导出和批量操作", "Groups, widths, a file, picked rows"),
    about: zh ? (
      <>
        从 <code>dicranum</code> 引入，四个框架里写法一样，用到才打包。样式在{" "}
        <code>dicranum/shapes/extras.css</code>，和表格的那一份一起引入。组件见
        <a href="/group-rows">分组和小计</a>。
      </>
    ) : (
      <>
        They come from <code>dicranum</code>, are the same in the four frameworks, and are only in a
        page that names them. The styles are in <code>dicranum/shapes/extras.css</code>, beside
        those of the table. The components: <a href="/group-rows">Groups with sums</a>.
      </>
    ),
  },
  {
    id: "filters",
    title: t("筛选", "Filters"),
    about: zh ? (
      <>
        值是一个普通对象，<code>passes</code> 用它挑出行。服务器来筛时，把这个对象发过去。组件见
        <a href="/table-filter">表格筛选</a>。
      </>
    ) : (
      <>
        A value is a plain object, and <code>passes</code> picks the rows with it. When a server
        filters, send it that object. The components: <a href="/table-filter">Table filter</a>.
      </>
    ),
  },
  {
    id: "charts",
    title: t("图表", "Charts"),
    about: zh ? (
      <>
        数据换了就重画，<code>busy</code> 时旧的先留着。组件见<a href="/line-chart">折线图</a>。
      </>
    ) : (
      <>
        They are drawn again when the data changes; while <code>busy</code> the old drawing stays.
        The components: <a href="/line-chart">Line chart</a>.
      </>
    ),
  },
  {
    id: "chat",
    title: t("AI 对话", "AI chat"),
    about: zh ? (
      <>
        样式在 <code>dicranum/shapes/ai.css</code>
        ，和表格的那一份一起引入。每来几个字，把到现在为止的全文交给 <code>Markdown</code>
        ，只有最后一段会重画。组件见
        <a href="/chat">消息列表</a>。
      </>
    ) : (
      <>
        The styles are in <code>dicranum/shapes/ai.css</code>, beside those of the table. Give{" "}
        <code>Markdown</code> all of the text so far each time more comes: only the last block is
        drawn again. The components: <a href="/chat">Chat</a>.
      </>
    ),
  },
  {
    id: "agent",
    title: t("AI 做了什么", "What the AI does"),
    about: zh ? (
      <>
        思考、查数据、给出表格，发出去之前先问人。没有人同意的事，你的服务器也要拒绝。组件见
        <a href="/tool-call">工具调用</a>和<a href="/approval">执行前确认</a>。
      </>
    ) : (
      <>
        It thinks, looks something up, brings a table, and asks before anything is sent. Your server
        must refuse what nobody agreed to as well. The components:{" "}
        <a href="/tool-call">Tool call</a> and <a href="/approval">Approval</a>.
      </>
    ),
  },
];
export const useParts = [
  { id: "install", label: t("安装", "Install") },
  ...PARTS.map((p) => ({ id: `use-${p.id}`, label: p.title })),
];
export const Uses = ({ d }: { d: SiteData }) => (
  <>
    <h2 id="install">{t("安装", "Install")}</h2>
    <Tray bare class="use">
      <Code>{`npm install dicranum\n\n// ${t("在入口文件里载入一次样式", "the styles, once, in the entry file")}\nimport "dicranum/shapes/data.css";\nimport "dicranum/themes/soft.css";\nimport "dicranum/filters"; // ${t("表格的列有筛选时才要", "only when columns of a table have filters")}`}</Code>
    </Tray>
    <p>
      {t(
        "只有用到的部分会进你的包。单独一个表格，不算框架自己，gzip 后是 ",
        "Only what you use goes into your bundle. A table alone, without the framework itself, is ",
      )}
      {() => kb(d.sizes[`in ${FRAMEWORKS.find((f) => f.id === chosen.value)!.label}: DataTable`])}
      {t("，样式另算。", " gzipped, plus the styles.")}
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
