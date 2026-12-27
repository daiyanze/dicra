/**
 * The pages of components. Which exports, code, comments and variables a page shows follows from files and shapes, so a component added to one
 * of these files is on its page by itself; test/site.test.ts fails for a file under src/components that no page has.
 */
export interface PartPage {
  /** The id of the part in examples/gallery/parts.tsx, and the address of the page. */
  id: string;
  title: string;
  about: string;
  /** What it is called in code, and what it is in a few words: its line in the list on the first page. */
  names: string;
  brief: string;
  /** Under src/: all they export is on the page. */
  files: string[];
  /** Exports from other files that belong here. */
  also?: string[];
  /** Under src/shapes/. */
  shapes: string[];
  /** Its name in size.json. */
  size: string;
}
export const PART_PAGES: PartPage[] = [
  {
    id: "button",
    title: "按钮",
    names: "Button",
    brief: "按下去做一件事的按钮和链接",
    about: "按下去做一件事，或者看起来像按钮的链接。一个页面里只放一个主按钮。",
    files: ["components/button"],
    shapes: ["button"],
    size: "Button",
  },
  {
    id: "form",
    title: "表单",
    names: "Form, Field, Check",
    brief: "自带标签、检查和错误提示",
    about:
      "要提交的一组字段，自带标签、检查、错误提示和提交按钮。边输入边生效的筛选用“筛选”里的组件。",
    files: ["components/form"],
    shapes: ["form", "field"],
    size: "Form, Field, Check",
  },
  {
    id: "select",
    title: "选择框",
    names: "createSelect",
    brief: "只管行为，样子由你写",
    about: "从几个选项里选一个。它只管行为，标签和按钮由你写，把它给的属性铺上去。",
    files: ["headless/select"],
    shapes: ["select"],
    size: "createSelect",
  },
  {
    id: "filters",
    title: "筛选",
    names: "TableFilter, FilterChips, Chips",
    brief: "文字、数字区间、日期、多选、自动补全",
    about: "列表和图表用的筛选字段：文字、数字区间、日期区间、多选、自动补全，以及已选条件的标签。",
    files: ["components/filters"],
    shapes: ["field", "combo", "date", "chips"],
    size: "MultiSelect, NumberRange, TextFilter",
  },
  {
    id: "table",
    title: "数据表格",
    names: "DataTable",
    brief: "排序、翻页、列筛选、选行、展开行",
    about:
      "排序、翻页、列筛选、选列、选行、展开行、加载和出错都在里面。数据可以在本地，也可以由服务器分页。",
    files: ["components/table"],
    also: [
      "createTable",
      "localSource",
      "remoteSource",
      "virtualRows",
      "TableOptions",
      "Column",
      "Table",
    ],
    shapes: ["table"],
    size: "<DataTable>, remoteSource",
  },
  {
    id: "charts",
    title: "图表",
    names: "LineChart, AreaChart, BarChart",
    brief: "折线、面积、柱和迷你走势图",
    about: "折线、面积、柱和迷你走势图。颜色跟着主题走，可以用方向键读数，也能展开成表格。",
    files: ["components/charts"],
    shapes: ["chart"],
    size: "LineChart, AreaChart, BarChart",
  },
  {
    id: "cards",
    title: "卡片",
    names: "Card, StatCard, Skeleton",
    brief: "盒子、数字卡片和骨架屏",
    about: "概览页用的盒子、数字卡片，以及等数据时的骨架屏。",
    files: ["components/card"],
    shapes: ["card"],
    size: "Card, StatCard, Skeleton",
  },
  {
    id: "page",
    title: "页面部件",
    names: "PageHead, Facts, Badge",
    brief: "标题、字段、状态标签",
    about: "页面标题、一件东西的各个字段、用一个词说明状态的标签。",
    files: ["components/page"],
    shapes: ["page"],
    size: "PageHead, Facts, Badge",
  },
  {
    id: "tabs",
    title: "标签页",
    names: "Tabs, LinkTabs",
    brief: "同一个位置放几块内容",
    about: "同一个位置放几块内容，一次显示一块。",
    files: ["components/tabs"],
    shapes: ["tabs"],
    size: "Tabs",
  },
  {
    id: "over",
    title: "对话框和提示",
    names: "Dialog, Tip, ask, toast",
    brief: "对话框、确认、悬停提示、命令面板",
    about: "盖在页面上面的东西：对话框、确认、悬停提示、一闪而过的消息、命令面板。",
    files: ["components/dialog", "components/tip", "ui/palette", "ui/toast"],
    shapes: ["dialog", "tip", "toast", "palette"],
    size: "Dialog, ask",
  },
  {
    id: "shell",
    title: "应用外框",
    names: "Shell",
    brief: "侧栏加页面，窄屏收成菜单",
    about: "侧栏加页面的外框，窄屏时侧栏收成菜单。",
    files: ["components/shell"],
    shapes: ["shell"],
    size: "Shell",
  },
];

/** The names of states in examples/gallery/parts.tsx, in Chinese. One that is not here shows as it is written there. */
const STATES: Record<string, string> = {
  kinds: "种类",
  small: "小号",
  disabled: "不可用",
  busy: "进行中",
  "icon, icon alone, link": "带图标、只有图标、链接",
  "every kind of field": "每种字段",
  "failed checks": "检查没通过",
  "refused by the server": "服务器拒绝",
  "being sent": "提交中",
  chosen: "已选",
  "nothing chosen": "没有选",
  text: "文字",
  numbers: "数字区间",
  "several of a list, empty": "多选，没有选",
  "several of a list, chosen": "多选，已选",
  "one of many": "从很多里选一个",
  "days, any": "日期，不限",
  "days, chosen": "日期，已选",
  "of a table, and the ones that are on": "接在表格上，已选的条件",
  "chosen things to take out again": "已选的，可以去掉",
  "rows to pick, filters, chips, columns to choose": "选行、筛选、条件标签、选列",
  "rows that open": "能展开的行",
  "waiting for the first rows": "等第一批数据",
  "no rows": "没有数据",
  "the server failed": "服务器出错",
  "500 rows on one page, only those on screen drawn": "一页 500 行，只画屏幕上的",
  "cards in a narrow place": "窄处变成卡片",
  "two at most, a row over the others": "最多选两行，一行盖在上面",
  "lines, one with a gap": "折线，一条有缺口",
  area: "面积",
  "areas on one another": "堆叠面积",
  "bars side by side": "并排的柱",
  "bars on one another, some below zero": "堆叠的柱，有负数",
  "bars across": "横向的柱",
  "newer rows on their way": "正在更新",
  "nothing to show": "没有数据",
  "small lines": "迷你走势图",
  "good news, with a line and a link": "上涨是好事，带走势和链接",
  "up is bad news": "上涨是坏事",
  neither: "不分好坏",
  "the same as before": "没有变化",
  "on its way": "加载中",
  "a card with something to do": "带操作的卡片",
  "a card without a title": "没有标题的卡片",
  "lines on their way": "几行骨架",
  "a box on its way": "一块骨架",
  "the head of a page": "页面标题",
  "the fields of one thing": "一件东西的字段",
  "states in a word": "用一个词说状态",
  "one of them cannot be opened": "有一个打不开",
  "links to views with addresses, and a choice within one": "带地址的视图，和视图里的选择",
  "a dialog": "对话框",
  "a question": "确认",
  "a tip: point at it, or reach it with Tab": "悬停提示，用 Tab 也能看到",
  "a line that leaves by itself": "自己消失的消息",
  "the command palette": "命令面板",
};
export const stateName = (name: string) => STATES[name] ?? name;
