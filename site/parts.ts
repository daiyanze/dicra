/**
 * The pages of components. Which exports, code, comments and variables a page shows follows from files and shapes, so a component added to one
 * of these files is on its page by itself; test/site.test.ts fails for a file under src/components that no page has.
 */
export interface PartPage {
  /** The id of the part in examples/gallery/parts.tsx, and the address of the page. */
  id: string; title: string; about: string;
  /** Under src/: all they export is on the page. */
  files: string[];
  /** Exports from other files that belong here. */
  also?: string[];
  /** Under src/shapes/. */
  shapes: string[];
}
export const PART_PAGES: PartPage[] = [
  { id: "button", title: "按钮", about: "按下去做一件事，或者看起来像按钮的链接。一个页面里只放一个主按钮。", files: ["components/button"], shapes: ["button"] },
  { id: "form", title: "表单", about: "要提交的一组字段：自带标签、检查、错误提示和提交按钮。边输入边生效的筛选用“筛选”里的组件。", files: ["components/form"], shapes: ["form", "field"] },
  { id: "select", title: "选择框", about: "从几个选项里选一个。只有行为，没有样子：标签和按钮由你写，把它给的属性铺上去。", files: ["headless/select"], shapes: ["select"] },
  { id: "filters", title: "筛选", about: "列表和图表用的筛选字段：文字、数字区间、日期区间、多选、自动补全，以及已选条件的标签。", files: ["components/filters"], shapes: ["field", "combo", "date", "chips"] },
  { id: "table", title: "数据表格", about: "排序、翻页、列筛选、选列、选行、加载和出错都在里面。数据可以在本地，也可以由服务器分页。", files: ["components/table"], also: ["createTable", "localSource", "remoteSource", "virtualRows", "TableOptions", "Column", "Table"], shapes: ["table"] },
  { id: "charts", title: "图表", about: "折线、面积、柱和迷你走势图。颜色跟着主题走，可以用方向键读数，也能展开成表格。", files: ["components/charts"], shapes: ["chart"] },
  { id: "cards", title: "卡片", about: "概览页用的盒子、数字卡片，以及等数据时的骨架屏。", files: ["components/card"], shapes: ["card"] },
  { id: "page", title: "页面部件", about: "页面标题、一件东西的各个字段、用一个词说明状态的标签。", files: ["components/page"], shapes: ["page"] },
  { id: "tabs", title: "标签页", about: "同一个位置放几块内容，一次显示一块。", files: ["components/tabs"], shapes: ["tabs"] },
  { id: "over", title: "对话框和提示", about: "盖在页面上面的东西：对话框、确认、悬停提示、一闪而过的消息、命令面板。", files: ["components/dialog", "components/tip", "ui/palette", "ui/toast"], shapes: ["dialog", "tip", "toast", "palette"] },
  { id: "shell", title: "应用外框", about: "侧栏加页面的外框，窄屏时侧栏收成菜单。这个站点的外框就是它。", files: ["components/shell"], shapes: ["shell"] },
];
