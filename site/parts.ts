/**
 * The pages of components, one for each component. They are written down by family: the components that share a file, and a part of
 * examples/gallery/parts.tsx. The props, comments and variables a page shows are read from there. test/site.test.ts fails for a component, a
 * state of the gallery or a variable that no page has.
 */
import { t } from "./lang";

interface One {
  /** The address of the page. */
  id: string;
  title: string;
  about: string;
  /** What it is called in code, the component first. */
  names: string;
  /** The other exports that belong to it. */
  also?: string[];
  /** The states of the gallery it is seen in. Left out: all of its family. */
  states?: string[];
  /** How the names of its CSS variables begin. Left out: all of its shapes. */
  vars?: string[];
  /** Its name in size.json, where that is not the first of names. null: it is no code of its own. */
  size?: string | null;
  /** Its samples for other frameworks, where they are not those of its family. */
  uses?: string;
  /** Where the comment at the top of the file tells of others only. */
  untold?: true;
}
interface Where {
  /** Under src/. */
  files: string[];
  /** Under src/shapes/. */
  shapes: string[];
}
interface Family extends Where {
  /** The id of the part in examples/gallery/parts.tsx. */
  part: string;
  /** Its samples for other frameworks: test/install/<framework>/src/uses/<uses> */
  uses?: string;
  pages: (One & Partial<Where>)[];
}
export interface PartPage extends One, Where {
  part: string;
  uses?: string;
  /** The names on the other pages that share a file with it. */
  others: string[];
}

const FAMILIES: Family[] = [
  {
    part: "button",
    files: ["components/button"],
    shapes: ["button"],
    pages: [
      {
        id: "button",
        title: t("按钮", "Button"),
        names: "Button",
        about: t(
          "按下去做一件事，或者看起来像按钮的链接。一个页面里只放一个主按钮。",
          "Does one thing when pressed, or a link that looks like a button. One main button in a view.",
        ),
      },
    ],
  },
  {
    part: "form",
    files: ["components/form"],
    shapes: ["form", "field"],
    pages: [
      {
        id: "form",
        title: t("表单", "Form"),
        names: "Form, Field, Check",
        about: t(
          "要提交的一组字段，自带标签、检查、错误提示和提交按钮。边输入边生效的筛选用“筛选”里的组件。",
          "A set of fields that is sent, with its labels, checks, messages and button. For a filter that works as you type, use the filter fields.",
        ),
        size: "Form, Field, Check",
      },
    ],
  },
  {
    part: "select",
    files: ["headless/select"],
    shapes: ["select"],
    pages: [
      {
        id: "select",
        title: t("选择框", "Select"),
        names: "createSelect",
        about: t(
          "从几个选项里选一个。它只管行为，标签和按钮由你写，把它给的属性铺上去。",
          "Choose one of several options. It is behaviour only: you write the label and the button and spread its attributes on them.",
        ),
      },
    ],
  },
  {
    part: "filters",
    files: ["components/filters"],
    shapes: ["field"],
    uses: "filters",
    pages: [
      {
        id: "table-filter",
        title: t("表格筛选", "Table filter"),
        names: "TableFilter, FilterChips",
        about: t(
          "把表格某一列的筛选放到表格外面，字段的样子跟着这一列的类型走。已经生效的条件列成一排，点一下就去掉。",
          "Puts the filter of a table's column outside the table, with the field that suits the column. The filters that are on stand in a row; press one to take it off.",
        ),
        also: ["filterText"],
        shapes: ["field", "chips"],
        states: ["of a table, and the ones that are on"],
      },
      {
        id: "text-filter",
        title: t("文字筛选", "Text filter"),
        names: "TextFilter",
        about: t(
          "输入几个字，边输入边筛。表格、图表和卡片都能接。",
          "Filters as you type. It works with a table, a chart or cards.",
        ),
        states: ["text"],
      },
      {
        id: "number-range",
        title: t("数字区间", "Number range"),
        names: "NumberRange",
        about: t(
          "填最小和最大，可以只填一头。",
          "A smallest and a largest number. Either end can be left empty.",
        ),
        states: ["numbers"],
      },
      {
        id: "date-range",
        title: t("日期区间", "Date range"),
        names: "DateRange",
        about: t(
          "从日历里选开始和结束的日子。只要一天时用日期输入。",
          "A first and a last day, picked from a calendar. For a single day use the date field.",
        ),
        files: ["components/filters", "components/month"],
        shapes: ["date"],
        states: ["days, any", "days, chosen"],
      },
      {
        id: "multi-select",
        title: t("多选", "Multi-select"),
        names: "MultiSelect",
        about: t(
          "从一份固定的列表里选几个。列表里没有的词用标签输入。",
          "Choose several from a fixed list. For words that no list holds, use the tags field.",
        ),
        shapes: ["combo"],
        states: ["several of a list, empty", "several of a list, chosen"],
      },
      {
        id: "autocomplete",
        title: t("自动补全", "Autocomplete"),
        names: "Autocomplete",
        about: t(
          "选项很多时，打几个字再从剩下的里面选一个。",
          "For a long list of options: type a few letters, then pick one of what is left.",
        ),
        shapes: ["combo"],
        states: ["one of many"],
      },
      {
        id: "chips",
        title: t("已选条目", "Chips"),
        names: "Chips",
        about: t(
          "已经选了的东西排成一排，每个都能单独去掉，也能一次清空。",
          "What has been chosen, side by side. Each can be taken out by itself, or all at once.",
        ),
        shapes: ["chips"],
        states: ["chosen things to take out again"],
        untold: true,
      },
    ],
  },
  {
    part: "table",
    files: ["components/table"],
    shapes: ["table"],
    uses: "table",
    pages: [
      {
        id: "table",
        title: t("数据表格", "Data table"),
        names: "DataTable",
        about: t(
          "排序、翻页、列筛选、选列、选行、展开行、树形的行、多级表头、加载和出错都在里面。数据可以在本地，也可以由服务器分页。",
          "Sorting, pages, filters for each column, choosing columns, picking and opening rows, rows under rows, names over several columns, loading and errors. The data can be local, or paged by a server.",
        ),
        also: [
          "createTable",
          "localSource",
          "remoteSource",
          "virtualRows",
          "TableOptions",
          "Column",
          "Table",
        ],
        size: "<DataTable>, remoteSource",
      },
    ],
  },
  {
    part: "extras",
    files: ["components/extras"],
    shapes: ["extras"],
    uses: "extras",
    pages: [
      {
        id: "group-rows",
        title: t("分组和小计", "Groups with sums"),
        names: "groupRows",
        about: t(
          "把表格的行按一列分组，每组一行小计，可以收起，还可以加一行总计。小计算的是筛选后的所有页，不只是这一页。",
          "Puts the rows of a table in groups by a column, each under a row with its sums that closes it, and a last row with all of them. The sums are of all pages that pass the filters, not only this one.",
        ),
        also: ["answerGroups", "GroupOptions", "GroupedPage", "RowGroup"],
        states: ["rows in groups with their sums"],
        vars: ["--tbl-group"],
      },
      {
        id: "column-widths",
        title: t("调列宽", "Column widths"),
        names: "columnWidths",
        about: t(
          "拖列名右边的线调宽窄，也能用方向键；双击按内容调到合适。可以记住，下次打开还是这个宽度。",
          "Drag the line at the end of a column's name, or use the arrow keys; a double click fits the column to its text. The widths can be kept for the next visit.",
        ),
        also: ["WidthOptions", "TableExtra"],
        states: ["columns to draw wider, a file to save"],
        vars: ["--tbl-grip"],
      },
      {
        id: "csv-button",
        title: t("导出 CSV", "CSV export"),
        names: "csvButton",
        about: t(
          "把筛选后的全部行存成文件，不只是这一页。数据在服务器上时一页一页取。Excel 打开中文不会乱码。",
          "Saves all rows that pass the filters as a file, not only those of this page. Rows on a server are asked for a page after another. Excel reads every language in it.",
        ),
        also: ["saveCsv", "csvOf", "allRows", "saveFile", "CsvOptions"],
        states: ["columns to draw wider, a file to save"],
        vars: [],
      },
      {
        id: "picked-bar",
        title: t("批量操作栏", "Picked bar"),
        names: "PickedBar",
        about: t(
          "选中表格的行时出现在屏幕底部：选了几行、能做什么、取消选择。也可以一次选中筛选后的全部行。",
          "Comes up at the foot of the screen when rows of a table are picked: how many, what can be done with them, and a way to let go. It can also pick every row that passes the filters.",
        ),
        states: ["what to do with the picked rows"],
        vars: ["--picked"],
      },
    ],
  },
  {
    part: "edit",
    files: ["components/edit"],
    shapes: ["edit"],
    pages: [
      {
        id: "edit-cell",
        title: t("单元格编辑", "Edit cell"),
        names: "EditCell",
        about: t(
          "在表格里直接改一个值。回车或离开就保存，Esc 放弃；保存失败时，填的内容还在，并写出原因。",
          "Changes a value right in the table. Enter or leaving it saves, Escape does not. When saving fails, what was typed is still there, with the reason.",
        ),
      },
    ],
  },
  {
    part: "charts",
    files: ["components/charts"],
    shapes: ["chart"],
    uses: "charts",
    pages: [
      {
        id: "line-chart",
        title: t("折线图", "Line chart"),
        names: "LineChart",
        about: t(
          "看一个数怎么随时间变，几条线可以放在一起比。颜色跟着主题走，能用方向键读数，也能展开成表格。",
          "How a number changes over time, with several lines to compare. Its colours follow the theme, the arrow keys read out the numbers, and it opens as a table.",
        ),
        also: ["ChartProps", "Series"],
        states: ["lines, one with a gap", "newer rows on their way", "nothing to show"],
        vars: ["--cht"],
      },
      {
        id: "area-chart",
        title: t("面积图", "Area chart"),
        names: "AreaChart",
        about: t(
          "线下面填上颜色。叠起来时看各部分怎样合成总数。",
          "A line with the room under it filled. Stacked, it shows how the parts add up to the total.",
        ),
        also: ["ChartProps", "Series"],
        states: ["area", "areas on one another"],
        vars: ["--cht"],
      },
      {
        id: "bar-chart",
        title: t("柱状图", "Bar chart"),
        names: "BarChart",
        about: t(
          "比较几个数的大小。名字长或者要排名时，让柱子横过来。",
          "Compares amounts. For long names or a ranking, lay the bars down.",
        ),
        also: ["ChartProps", "Series"],
        states: ["bars side by side", "bars on one another, some below zero", "bars across"],
        vars: ["--cht"],
      },
      {
        id: "sparkline",
        title: t("迷你走势图", "Sparkline"),
        names: "Sparkline",
        about: t(
          "和一个词差不多大的折线，放在表格的一行里或者数字旁边。",
          "A line about as big as a word, for a row of a table or beside a number.",
        ),
        states: ["small lines"],
        vars: ["--spark"],
      },
    ],
  },
  {
    part: "cards",
    files: ["components/card"],
    shapes: ["card"],
    pages: [
      {
        id: "card",
        title: t("卡片", "Card"),
        names: "Card",
        about: t(
          "带标题的盒子，右上角可以放操作。几张并排时，一行能放几张就放几张。",
          "A box with a title, and room for buttons in its corner. Side by side, as many stand in a row as fit.",
        ),
        states: ["a card with something to do", "a card without a title"],
        vars: ["--card"],
      },
      {
        id: "stat-card",
        title: t("数字卡片", "Stat card"),
        names: "StatCard",
        about: t(
          "一个要紧的数字，和它比上次涨了还是跌了。涨不一定是好事，可以告诉它。",
          "One number that matters, and whether it went up or down since last time. Up is not always good news, and you can tell it so.",
        ),
        states: [
          "good news, with a line and a link",
          "up is bad news",
          "neither",
          "the same as before",
          "on its way",
        ],
        vars: ["--stat", "--card"],
      },
      {
        id: "skeleton",
        title: t("骨架屏", "Skeleton"),
        names: "Skeleton",
        about: t(
          "内容还没到时先占住位置的灰块，几行字或者一个盒子。",
          "Grey shapes that keep the place of content on its way: a few lines of text, or a box.",
        ),
        states: ["lines on their way", "a box on its way"],
        vars: ["--skel"],
      },
    ],
  },
  {
    part: "page",
    files: ["components/page"],
    shapes: ["page"],
    pages: [
      {
        id: "page-head",
        title: t("页面标题", "Page head"),
        names: "PageHead",
        about: t(
          "一页一个：标题、回上一级的链接，和在这一页能做的事。",
          "One for each page: the title, a link one level up, and what can be done here.",
        ),
        states: ["the head of a page"],
        vars: ["--head", "--row", "--stack"],
      },
      {
        id: "facts",
        title: t("字段列表", "Facts"),
        names: "Facts",
        about: t(
          "一件东西的各个字段，名字和值成对列出。没有值的显示一道横线。",
          "The fields of one thing, each name with its value. A field without a value shows a dash.",
        ),
        states: ["the fields of one thing"],
        vars: ["--facts"],
      },
      {
        id: "badge",
        title: t("状态标签", "Badge"),
        names: "Badge",
        about: t(
          "用一个词说明状态。意思靠这个词，颜色只是帮忙。",
          "A state in one word. The word carries the meaning; the colour only helps.",
        ),
        also: ["Tone"],
        states: ["states in a word"],
        vars: ["--badge"],
      },
    ],
  },
  {
    part: "tabs",
    files: ["components/tabs"],
    shapes: ["tabs"],
    pages: [
      {
        id: "tabs",
        title: t("标签页", "Tabs"),
        names: "Tabs, LinkTabs",
        about: t(
          "同一个位置放几块内容，一次显示一块。每块有自己的地址时用 LinkTabs。",
          "Several panels in one place, one shown at a time. When each has an address of its own, use LinkTabs.",
        ),
      },
    ],
  },
  {
    part: "over",
    files: ["components/dialog"],
    shapes: ["dialog"],
    pages: [
      {
        id: "dialog",
        title: t("对话框", "Dialog"),
        names: "Dialog",
        about: t(
          "盖在页面上面，先处理完它才能继续。也能从左边或右边出来，用来看一行的详情。",
          "Lies over the page and has to be dealt with first. It can also come in from the left or right, for the details of a row.",
        ),
        states: ["a dialog"],
      },
      {
        id: "ask",
        title: t("确认", "Confirm"),
        names: "ask",
        about: t(
          "做一件收不回来的事之前问一句，用 await 等回答。",
          "Asks before something that cannot be undone. Wait for the answer with await.",
        ),
        also: ["AskOptions"],
        states: ["a question"],
      },
      {
        id: "tip",
        title: t("悬停提示", "Tooltip"),
        names: "Tip",
        about: t(
          "指着或者用 Tab 走到一个控件时，显示几个字。手指没法悬停，要紧的话别放在里面。",
          "A few words shown when a control is pointed at or reached with Tab. A finger cannot hover, so nothing important goes in it.",
        ),
        files: ["components/tip"],
        shapes: ["tip"],
        states: ["a tip: point at it, or reach it with Tab"],
      },
      {
        id: "toast",
        title: t("短消息", "Toast"),
        names: "toast",
        about: t(
          "在窗口底部说一声事情办好了，然后自己消失。可以带一个撤销按钮。",
          "Says at the foot of the window that something is done, then leaves by itself. It can have an Undo button.",
        ),
        files: ["ui/toast"],
        shapes: ["toast"],
        states: ["a line that leaves by itself"],
      },
      {
        id: "palette",
        title: t("命令面板", "Command palette"),
        names: "createPalette",
        about: t(
          "打几个字就能去任何一页或做任何一件事，通常用 ⌘K 打开。",
          "Type a few letters to go to any page or do anything. Usually opened with ⌘K.",
        ),
        files: ["ui/palette"],
        shapes: ["palette"],
        states: ["the command palette"],
        size: "palette",
      },
    ],
  },
  {
    part: "shell",
    files: ["components/shell"],
    shapes: ["shell"],
    pages: [
      {
        id: "shell",
        title: t("应用外框", "App shell"),
        names: "Shell",
        about: t(
          "侧栏加页面的外框，窄屏时侧栏收成菜单。",
          "The frame of an app: a sidebar and the page. On a narrow screen the sidebar folds into a menu.",
        ),
      },
    ],
  },
  {
    part: "choice",
    files: ["components/choice"],
    shapes: ["choice"],
    pages: [
      {
        id: "radio-group",
        title: t("单选组", "Radio group"),
        names: "RadioGroup",
        about: t(
          "从几个里选一个，选项都摆在眼前，每个可以带一行说明。多于六个用选择框。",
          "Choose one of a few, all in sight, each with room for a line of explanation. For more than six, use a select.",
        ),
        also: ["Choice", "ChoiceProps"],
        states: ["one of a few", "beside one another"],
        vars: [],
      },
      {
        id: "segmented",
        title: t("分段选择", "Segmented control"),
        names: "Segmented",
        about: t(
          "两到五个短选项并成一条，选了马上生效，适合切换视图。",
          "Two to five short options in one bar. It takes effect at once, so it suits switching views.",
        ),
        also: ["Choice", "ChoiceProps"],
        states: ["in one box"],
      },
    ],
  },
  {
    part: "input",
    files: ["components/input"],
    shapes: ["input"],
    pages: [
      {
        id: "number-field",
        title: t("数字输入", "Number field"),
        names: "NumberField",
        about: t(
          "两边有加减按钮，按住会一直加。能设最小、最大和每次加多少。",
          "With − and + buttons that keep going while held. Set the smallest, the largest and the step.",
        ),
        also: ["InputProps"],
        states: ["a number", "not to be changed"],
      },
      {
        id: "text-field",
        title: t("文字输入", "Text field"),
        names: "TextField",
        about: t(
          "一行文字，框里可以固定写上 https:// 或单位，它们不算进值。表单里的 Field 也能这样写。",
          "One line of text, with what always stands in the box, such as https:// or a unit. That is not part of the value. A Field in a form takes the same.",
        ),
        also: ["InputProps", "TextLineProps", "Sides"],
        states: ["text before and after", "a choice before the text"],
      },
      {
        id: "password-field",
        title: t("密码输入", "Password field"),
        names: "PasswordField",
        about: t(
          "右边的按钮能把密码显示出来，看看有没有打错。",
          "The button at its right shows the password, to check it for typing mistakes.",
        ),
        also: ["InputProps", "TextFieldProps"],
        states: ["a password"],
      },
      {
        id: "search-field",
        title: t("搜索框", "Search field"),
        names: "SearchField",
        about: t("点叉或者按 Esc 就清空。", "Its cross, or Escape, empties it."),
        also: ["InputProps"],
        states: ["words to look for"],
      },
      {
        id: "date-field",
        title: t("日期输入", "Date field"),
        names: "DateField",
        about: t(
          "选一天，可以打字，也可以从日历里点。手机上用系统自己的日历。",
          "One day, typed or picked from a calendar. On a phone it uses the system's calendar.",
        ),
        also: ["InputProps"],
        states: ["a day", "not to be changed"],
      },
    ],
  },
  {
    part: "when",
    files: ["components/when"],
    shapes: ["when", "date", "input"],
    pages: [
      {
        id: "date-time-field",
        title: t("日期时间", "Date and time"),
        names: "DateTimeField",
        about: t(
          "日期和时间一起选，可以打字，也可以从日历和旁边的时间列里点。手机上用系统自己的滚轮。",
          "A day and a time, typed or picked from a calendar with the hours beside it. On a phone it uses the system's own wheels.",
        ),
        also: ["DateTimeFieldProps", "InputProps"],
        states: ["a day and a time", "a day and a time, not to be changed"],
        vars: ["--clock", "--date", "--fld"],
      },
      {
        id: "period-field",
        title: t("月、季、年", "Month, quarter, year"),
        names: "PeriodField",
        about: t(
          "选一个月、一个季度或一年，适合报表。periodDays 给出它的第一天和最后一天。",
          "A month, a quarter or a year, as a report asks for. periodDays gives its first and last day.",
        ),
        also: ["PeriodFieldProps", "periodDays", "Period"],
        states: ["a month", "a quarter", "a year"],
        vars: ["--period", "--date", "--fld"],
      },
    ],
  },
  {
    part: "code",
    files: ["components/code"],
    shapes: ["code"],
    pages: [
      {
        id: "code-block",
        title: t("代码块", "Code block"),
        names: "CodeBlock",
        about: t(
          "给代码上色，带复制按钮和行号，也能显示改动前后。AI 回答里的代码就是用它画的。",
          "Code in colour, with a copy button and line numbers, or what changed in it. The code in a model's answer is drawn with it.",
        ),
        also: ["CodeBlockProps"],
        states: [
          "code with its words in colour",
          "a file with numbers, two lines pointed out",
          "what changed",
          "long lines go on in the next",
        ],
        vars: ["--codebox"],
      },
    ],
  },
  {
    part: "menu",
    files: ["components/menu"],
    shapes: ["pop"],
    pages: [
      {
        id: "menu",
        title: t("菜单", "Menu"),
        names: "Menu",
        about: t(
          "从你的按钮打开一列要做的事，可以有子菜单和勾选项。要选一个值时用选择框。",
          "Opens a list of things to do from your button, with submenus and items to tick. To choose a value, use a select.",
        ),
        also: ["createMenu", "MenuEntry", "MenuItem", "MenuItems"],
        states: ["things to do"],
      },
      {
        id: "popup",
        title: t("弹出面板", "Popover"),
        names: "Popup",
        about: t(
          "从你的按钮打开一个小盒子，里面放什么都行，比如几个筛选字段。",
          "Opens a small box from your button. Anything can go in it, a few filter fields for example.",
        ),
        states: ["a small box"],
        vars: ["--pop"],
      },
    ],
  },
  {
    part: "notice",
    files: ["components/notice"],
    shapes: ["notice"],
    pages: [
      {
        id: "alert",
        title: t("提示条", "Alert"),
        names: "Alert",
        about: t(
          "留在页面上的一条消息，可以带操作。说一声就走的用短消息。",
          "A message that stays on the page and can have buttons. For something said in passing, use a toast.",
        ),
        states: ["messages that stay"],
        vars: ["--alert"],
      },
      {
        id: "progress",
        title: t("进度", "Progress"),
        names: "Progress",
        about: t(
          "做到哪了，一条线或者一个环。还不知道要多久时，给它 null。",
          "How far it is, as a bar or a ring. While nobody knows how long it takes, give it null.",
        ),
        states: ["how far it is", "how far it is, in a ring"],
        vars: ["--prog"],
      },
      {
        id: "spinner",
        title: t("加载中", "Spinner"),
        names: "Spinner",
        about: t(
          "小地方里等一会儿。整块内容还没到时用骨架屏，按钮自己有 busy。",
          "A short wait in a small place. For a whole block of content use a skeleton; a button has its own busy.",
        ),
        states: ["a moment"],
        vars: ["--spin"],
      },
      {
        id: "empty",
        title: t("空状态", "Empty state"),
        names: "Empty",
        about: t(
          "什么都还没有时，说为什么没有，接下来能做什么。",
          "When there is nothing yet: why there is nothing, and what to do next.",
        ),
        states: ["nothing in it yet"],
        vars: ["--empty"],
      },
    ],
  },
  {
    part: "fold",
    files: ["components/fold"],
    shapes: ["fold"],
    pages: [
      {
        id: "accordion",
        title: t("折叠面板", "Accordion"),
        names: "Accordion",
        about: t(
          "地方不够时，把长内容分成几段，点标题展开。内容第一次展开时才画。",
          "Long content in little room, split into parts that open from their titles. A part is drawn when it first opens.",
        ),
      },
    ],
  },
  {
    part: "ways",
    files: ["components/ways"],
    shapes: ["ways"],
    pages: [
      {
        id: "breadcrumbs",
        title: t("面包屑", "Breadcrumbs"),
        names: "Breadcrumbs",
        about: t(
          "从首页到这一页经过了哪几层。只有一层时，用页面标题里的返回链接就够了。",
          "The levels between the first page and this one. With a single level, the back link of the page head is enough.",
        ),
        states: ["the way here"],
        vars: [],
      },
      {
        id: "pagination",
        title: t("分页", "Pagination"),
        names: "Pagination",
        about: t(
          "前后还有哪些页。数据表格自己带分页，不用再放。",
          "The pages before and after this one. A data table has its own.",
        ),
        also: ["pageNumbers"],
        states: ["pages", "pages in a narrow place"],
        vars: ["--pages"],
      },
      {
        id: "steps",
        title: t("步骤条", "Steps"),
        names: "Steps",
        about: t(
          "按顺序做的几步，哪些做完了，现在是哪一步。",
          "Things done in order: which are finished, and which one is now.",
        ),
        states: ["steps", "steps under one another"],
        vars: ["--stages"],
      },
    ],
  },
  {
    part: "item",
    files: ["components/item"],
    shapes: ["item"],
    pages: [
      {
        id: "list",
        title: t("列表", "List"),
        names: "List, Item",
        about: t(
          "不是表格的一列东西，每行有开头、标题、说明和结尾。要排序、筛选或勾选时用数据表格。",
          "Rows that are no table, each with a start, a title, a line of text and an end. To sort, filter or pick, use a data table.",
        ),
        states: ["a list"],
        vars: ["--items"],
      },
      {
        id: "avatar",
        title: t("头像", "Avatar"),
        names: "Avatar",
        about: t(
          "一个人或一家店的图片，没有图片时用名字的头一两个字。",
          "The picture of a person or a shop, or the first letters of the name when there is none.",
        ),
        also: ["initials"],
        states: ["faces"],
        vars: ["--face"],
      },
      {
        id: "divider",
        title: t("分隔线", "Divider"),
        names: "Divider",
        about: t(
          "两块内容之间的一条线，中间可以写一个词，也可以竖着放。",
          "A line between two pieces of content, with a word in the middle if you like. It can stand upright.",
        ),
        states: ["lines"],
        vars: [],
      },
      {
        id: "kbd",
        title: t("按键", "Key"),
        names: "Kbd",
        about: t(
          "写出要按的键。Mod 在 Mac 上是 ⌘，在别的系统上是 Ctrl。",
          "Shows which keys to press. Mod is ⌘ on a Mac and Ctrl elsewhere.",
        ),
        states: ["keys"],
        vars: [],
      },
    ],
  },
  {
    part: "entry",
    files: ["components/entry"],
    shapes: ["entry"],
    pages: [
      {
        id: "slider",
        title: t("滑块", "Slider"),
        names: "Slider",
        about: t(
          "拖着选一个数，或者拖两头选一段。要填准确的数时用数字输入。",
          "Drag to a number, or drag two ends to a range. For an exact number use the number field.",
        ),
        states: ["one number", "two ends"],
        vars: ["--slide"],
      },
      {
        id: "rating",
        title: t("评分", "Rating"),
        names: "Rating",
        about: t(
          "点几颗星打分，也能只显示已有的分数，比如 4.3。",
          "Press the stars to rate, or only show a score that is there, such as 4.3.",
        ),
        states: ["stars to give, stars that were given"],
        vars: ["--star"],
      },
      {
        id: "code-field",
        title: t("验证码", "Code field"),
        names: "CodeField",
        about: t(
          "填短信或应用里收到的几位数。看着是几个格子，其实是一个输入框，所以能整段粘贴。",
          "For the digits from a text message or an app. It looks like several boxes and is one input, so a whole code can be pasted.",
        ),
        states: ["a code from a message"],
        vars: ["--code", "--fld"],
      },
      {
        id: "file-field",
        title: t("文件上传", "File upload"),
        names: "FileField",
        about: t(
          "点开选，或者把文件拖上去。它只负责选好文件，发送由你来写。",
          "Press to choose files or drop them on it. It only collects them; sending is yours to write.",
        ),
        also: ["accepts", "fileSize"],
        states: ["files"],
        vars: ["--file"],
      },
      {
        id: "time-field",
        title: t("时间输入", "Time field"),
        names: "TimeField",
        about: t(
          "填几点几分。手机上用系统自己的滚轮。",
          "Hours and minutes. On a phone it uses the system's own wheel.",
        ),
        also: ["InputProps"],
        files: ["components/input"],
        shapes: ["input"],
        states: ["a time"],
      },
    ],
  },
  {
    part: "bars",
    files: ["components/bars"],
    shapes: ["bars"],
    pages: [
      {
        id: "menubar",
        title: t("菜单栏", "Menu bar"),
        names: "Menubar",
        about: t(
          "应用顶上的一排菜单，整排只占一次 Tab，用左右键走。",
          "A row of menus at the top of an app. The row is one stop of the Tab key, and the left and right arrows go along it.",
        ),
        also: ["MenuItem", "MenuItems"],
        states: ["the menus of an app"],
        shapes: ["bars", "pop"],
        vars: ["--mbar", "--mnu", "--pop"],
      },
      {
        id: "toolbar",
        title: t("工具栏", "Toolbar"),
        names: "Toolbar",
        about: t(
          "文字、图片或表格上面的一排工具，整排只占一次 Tab，用左右键走。",
          "Tools above a text, a picture or a table. The row is one stop of the Tab key, and the left and right arrows go along it.",
        ),
        states: ["tools over a text"],
        vars: ["--tools"],
      },
      {
        id: "context-menu",
        title: t("右键菜单", "Context menu"),
        names: "ContextMenu",
        about: t(
          "在一块地方点右键，或者用手指按住时打开。不是每个人都找得到，里面的事在别处也要能做。",
          "Opens with a right click on an area, or by holding a finger on it. Not everyone finds it, so its actions have to be somewhere else too.",
        ),
        also: ["MenuItem", "MenuItems"],
        files: ["components/over"],
        shapes: ["pop"],
        states: ["a right press, or a finger held on it"],
      },
      {
        id: "hover-card",
        title: t("悬停卡片", "Hover card"),
        names: "HoverCard",
        about: t(
          "指着一个链接时，先看看它的大概。手指点一下就直接打开链接，所以链接那一页也要有这些内容。",
          "A preview of a link while it is pointed at. A tap opens the link straight away, so the page behind it needs the same content.",
        ),
        files: ["components/over"],
        shapes: ["pop"],
        states: ["more about a link"],
        vars: ["--pop"],
      },
    ],
  },
  {
    part: "text",
    files: ["components/text"],
    shapes: ["text"],
    pages: [
      {
        id: "prose",
        title: t("文字排版", "Prose"),
        names: "Prose",
        about: t(
          "给 Markdown 或编辑器生成的一整段 HTML 排好标题、列表、表格和引用。",
          "Styles a whole piece of HTML from Markdown or an editor: headings, lists, tables and quotes.",
        ),
        states: ["writing"],
        vars: ["--prose"],
      },
      {
        id: "scroll-area",
        title: t("滚动区", "Scroll area"),
        names: "ScrollArea",
        about: t(
          "页面里自己滚动的一块。还有内容的那一边会淡出，键盘也能滚。",
          "A part of the page that scrolls by itself. The side with more to see fades out, and the keyboard can scroll it.",
        ),
        states: ["a box that scrolls"],
        vars: ["--scroll"],
      },
      {
        id: "ratio",
        title: t("固定比例", "Aspect ratio"),
        names: "Ratio",
        about: t(
          "让图片或视频在任何宽度下都保持比例，加载出来时页面不会跳。",
          "Keeps a picture or a video in proportion at any width, so the page does not jump when it loads.",
        ),
        states: ["a box of one shape"],
        vars: [],
      },
      {
        id: "copy-button",
        title: t("复制按钮", "Copy button"),
        names: "CopyButton",
        about: t(
          "把一段文字放进剪贴板，并说一声复制好了。",
          "Puts a text on the clipboard and says that it did.",
        ),
        also: ["copyText"],
        states: ["text to take along"],
        vars: [],
      },
    ],
  },
  {
    part: "phone",
    files: ["components/appbar"],
    shapes: ["appbar"],
    pages: [
      {
        id: "screen",
        title: t("手机外框", "Phone screen"),
        names: "Screen",
        about: t(
          "上下两条栏不动，中间的页面自己滚动。会避开刘海、底部横条和键盘。",
          "Two bars stay, at the top and the foot, and the page between them scrolls. It keeps clear of the notch, the bar at the foot and the keyboard.",
        ),
        states: ["an app on a phone"],
        vars: ["--screen"],
      },
      {
        id: "nav-bar",
        title: t("顶部导航栏", "Navigation bar"),
        names: "NavBar",
        about: t(
          "手机页面的标题，左边返回，右边放操作。标题太长会截短。",
          "The title of a page on a phone, with back at its left and actions at its right. A title that is too long is cut short.",
        ),
        states: ["a title too long for its bar", "an app on a phone"],
        vars: ["--navbar"],
      },
      {
        id: "tab-bar",
        title: t("底部标签栏", "Tab bar"),
        names: "TabBar",
        about: t(
          "应用的三到五个主要去处，可以带数字。再点一次当前这个，页面回到顶上。",
          "The three to five main places of an app, with numbers if needed. Pressing the current one again takes the page to its top.",
        ),
        states: ["an app on a phone"],
        vars: ["--tabbar"],
      },
      {
        id: "fab",
        title: t("悬浮按钮", "Floating button"),
        names: "Fab",
        about: t(
          "这一页最常做的那件事，浮在右下角。一页最多一个。",
          "The thing most often done on this page, at the lower right. At most one for each page.",
        ),
        states: ["an app on a phone"],
        vars: ["--fab"],
      },
    ],
  },
  {
    part: "sheet",
    files: ["components/sheet"],
    shapes: ["sheet"],
    pages: [
      {
        id: "sheet",
        title: t("底部弹层", "Bottom sheet"),
        names: "Sheet",
        about: t(
          "从屏幕底部出来的面板，手指往下拉就关。宽屏上它在中间，和对话框一样。",
          "A panel from the foot of the screen that a finger pulls down to close. On a wide screen it stands in the middle, like a dialog.",
        ),
        states: ["from the foot of the page"],
        vars: ["--sheet-grab"],
      },
      {
        id: "choose",
        title: t("动作面板", "Action sheet"),
        names: "choose",
        about: t(
          "从底部出来几个动作，挑一个，用 await 等结果。",
          "A few actions from the foot of the screen. Pick one, and wait for it with await.",
        ),
        also: ["ChooseOptions"],
        states: ["one of a few things, from the foot"],
        vars: ["--sheet-act"],
      },
      {
        id: "wheel",
        title: t("滚轮选择", "Wheel picker"),
        names: "Wheel, Wheels",
        about: t(
          "用手指转着选，几个可以并排，比如小时和分钟。日期和时间用手机自带的更好。",
          "Choose by turning with a finger. Several can stand side by side, hours and minutes for example. For dates and times the phone's own is better.",
        ),
        files: ["components/wheel"],
        shapes: ["wheel"],
        states: ["wheels"],
      },
      {
        id: "keypad",
        title: t("数字键盘", "Keypad"),
        names: "Keypad",
        about: t(
          "填金额或密码用的大按键，不会弹出手机自己的键盘。",
          "Large keys for an amount or a PIN, without the phone's keyboard coming up.",
        ),
        files: ["components/touch"],
        shapes: ["touch"],
        states: ["numbers to press"],
        vars: ["--pad"],
      },
    ],
  },
  {
    part: "touch",
    files: ["components/touch"],
    shapes: ["touch"],
    pages: [
      {
        id: "pull-refresh",
        title: t("下拉刷新", "Pull to refresh"),
        names: "PullRefresh",
        about: t(
          "在列表顶上往下拉就重新读取。用键盘时，顶上有一个按钮做同样的事。",
          "Pull down at the top of a list to read it again. For the keyboard, a button at the top does the same.",
        ),
        states: ["pull it down, scroll on, push a row aside"],
        vars: [],
      },
      {
        id: "load-more",
        title: t("触底加载", "Load more"),
        names: "LoadMore",
        about: t(
          "放在列表末尾，快滚到时接着读下一批。读失败了会说明，并给一个重试按钮。",
          "At the end of a list: it reads the next part when it comes near the screen. If that fails it says so, with a button to try again.",
        ),
        states: ["pull it down, scroll on, push a row aside"],
        vars: [],
      },
      {
        id: "swipe-actions",
        title: t("滑动操作", "Swipe actions"),
        names: "SwipeActions",
        about: t(
          "把一行往左推，露出后面的操作。鼠标没法滑，所以这些操作在别处也要放一份。",
          "Push a row to the left to show the actions behind it. A mouse cannot swipe, so put them somewhere else too.",
        ),
        also: ["SwipeAction"],
        states: ["pull it down, scroll on, push a row aside"],
        vars: ["--swipe"],
      },
      {
        id: "press",
        title: t("按下反馈", "Press feedback"),
        names: "data-press",
        about: t(
          "给任何元素加上 data-press，手指按下时它会缩一点。只是样式，没有脚本。",
          "Add data-press to any element and it shrinks a little under the finger. It is only a style, with no script.",
        ),
        states: ["it gives under the finger"],
        vars: ["--press"],
        size: null,
        untold: true,
      },
    ],
  },
  {
    part: "slides",
    files: ["components/slides"],
    shapes: ["slides"],
    pages: [
      {
        id: "carousel",
        title: t("轮播", "Carousel"),
        names: "Carousel",
        about: t(
          "一排东西一张张推过去，不会自己动。一定要看到的内容别放在后面几张。",
          "A row of things to push through one by one. It never moves by itself. Do not put what must be seen on the later ones.",
        ),
        states: ["a row to push through", "the next one looks in"],
      },
      {
        id: "view-images",
        title: t("看图", "Image viewer"),
        names: "viewImages",
        about: t(
          "图片全屏看，双指放大，往下拉关掉。",
          "Pictures over the whole screen: pinch to zoom, pull down to close.",
        ),
        also: ["ViewImage"],
        states: ["a row to push through"],
        vars: [],
      },
    ],
  },
  {
    part: "tree",
    files: ["components/tree"],
    shapes: ["tree"],
    pages: [
      {
        id: "tree",
        title: t("树", "Tree"),
        names: "Tree",
        about: t(
          "文件夹那样一层套一层的东西，下一层可以打开时再去取。只用方向键也能走完。",
          "Things within things, like folders. The next level can be fetched when it opens. The arrow keys alone reach all of it.",
        ),
        states: ["things within things", "a box before each"],
      },
      {
        id: "sort-list",
        title: t("拖动排序", "Sortable list"),
        names: "SortList",
        about: t(
          "把几项拖成新的顺序，用方向键也能排。",
          "Drag things into a new order, or move them with the arrow keys.",
        ),
        files: ["components/sort"],
        shapes: ["sort"],
        states: ["put in another order"],
        vars: ["--sort"],
      },
      {
        id: "split",
        title: t("分栏", "Split view"),
        names: "Split",
        about: t(
          "两栏之间的线能拖，用方向键也能移。地方窄时上下排。",
          "Two panes with a line between them to drag, or to move with the arrow keys. In a narrow place they stand one above the other.",
        ),
        files: ["components/sort"],
        shapes: ["sort"],
        states: ["two parts with a line that moves"],
        vars: ["--split"],
      },
    ],
  },
  {
    part: "time",
    files: ["components/time"],
    shapes: ["time"],
    pages: [
      {
        id: "timeline",
        title: t("时间线", "Timeline"),
        names: "Timeline",
        about: t(
          "按先后列出发生过的事。还没发生的几步用步骤条。",
          "What happened, in order. For steps that are still to come, use steps.",
        ),
        also: ["TimelineItem"],
        states: ["one after another"],
        vars: ["--time"],
      },
      {
        id: "qr-code",
        title: t("二维码", "QR code"),
        names: "QrCode",
        about: t(
          "把网址画成给手机扫的码，不请求任何服务。",
          "Draws an address as a code for a phone to scan, without calling any service.",
        ),
        states: ["an address for a phone"],
        vars: ["--qr"],
      },
    ],
  },
  {
    part: "pie",
    files: ["components/pie"],
    shapes: ["pie", "chart"],
    pages: [
      {
        id: "pie-chart",
        title: t("饼图", "Pie chart"),
        names: "PieChart",
        about: t(
          "一个整体分成的几份，最多六份，旁边总写着数字和百分比。要比大小，用横着的柱状图更清楚。",
          "The parts of a whole, six at most, always with numbers and percentages beside it. To compare sizes, bars laid down are clearer.",
        ),
        vars: ["--pie", "--cht"],
      },
    ],
  },
  {
    part: "scatter",
    files: ["components/scatter"],
    shapes: ["scatter", "chart"],
    pages: [
      {
        id: "scatter-chart",
        title: t("散点图", "Scatter chart"),
        names: "ScatterChart",
        about: t(
          "每样东西的两个数各画一个点，看它们有没有关系、哪个特别。第三个数可以用点的大小表示。",
          "A dot for two numbers of each thing, to see whether they go together and what stands apart. A third number can be the size of the dot.",
        ),
        states: ["two numbers of each thing", "a third number as the size"],
        vars: ["--sct", "--cht"],
      },
      {
        id: "heatmap",
        title: t("热力图", "Heatmap"),
        names: "Heatmap",
        about: t(
          "用颜色深浅表示两组条件交叉处的数，例如星期几和几点。看得出规律，要比准确的数用表格。",
          "The strength of a colour for each pair of two lists, such as day and hour. It shows a pattern; to compare exact numbers, use a table.",
        ),
        files: ["components/heat"],
        shapes: ["heat", "chart"],
        states: ["strong where there is much", "above and below zero, one missing"],
        vars: ["--heat", "--cht"],
      },
      {
        id: "gauge",
        title: t("仪表盘", "Gauge"),
        names: "Gauge",
        about: t(
          "一个数在最低和最高之间的位置，再用一个词说明它意味着什么。做到了多少用进度条。",
          "Where one number stands between a lowest and a highest, with a word for what that means. For how far something has come, use progress.",
        ),
        files: ["components/gauge"],
        shapes: ["gauge"],
        states: ["how full it is, and what that means"],
        vars: ["--gauge"],
      },
    ],
  },
  {
    part: "chat",
    files: ["components/chat"],
    shapes: ["chat"],
    uses: "chat",
    pages: [
      {
        id: "chat",
        title: t("消息列表", "Chat"),
        names: "Chat",
        about: t(
          "装下一段对话的框：新的字出来时停在最下面，往上翻就不再跟着走，有按钮回到最新的一条。",
          "Holds a talk: it stays at the newest words while they come, lets go when the reader scrolls up, and has a button back.",
        ),
        states: ["a talk"],
        vars: ["--chat"],
      },
      {
        id: "message",
        title: t("单条消息", "Message"),
        names: "Message",
        about: t(
          "对话里的一条，自己的或 AI 的。里面放文字、表格、图表都行，下面有复制和重试。",
          "One message, the reader's or the model's. It holds text, a table or a chart, with copy and retry under it.",
        ),
        also: ["MessageProps"],
        states: ["a talk", "still being written", "an answer that broke off"],
        vars: ["--msg"],
      },
      {
        id: "composer",
        title: t("输入框", "Composer"),
        names: "Composer",
        about: t(
          "写问题的地方：回车发送，中文输入法选词时不会误发；可以带文件，AI 正在回答时按钮变成停止。",
          "Where a question is written. Enter sends, but not while an input method is choosing a word; files can go along, and the button stops an answer that is on its way.",
        ),
        also: ["ComposerProps"],
        files: ["components/composer"],
        states: ["where to write, with files", "an answer is on its way"],
        vars: ["--send"],
      },
      {
        id: "suggestions",
        title: t("推荐问题", "Suggestions"),
        names: "Suggestions",
        about: t(
          "几个可以直接点的问题，用来开头，或者接着往下问。",
          "A few questions to press, to begin with or to go on.",
        ),
        also: ["Suggestion"],
        states: ["questions to begin with"],
        vars: ["--chat"],
      },
      {
        id: "markdown",
        title: t("回答的文字", "Answer text"),
        names: "Markdown",
        about: t(
          "边收边画的 Markdown：只重画正在写的那一段。里面的 HTML 不会运行，图片变成链接。写好的内容页用富文本排版。",
          "Markdown that is drawn while it comes: only the block being written is drawn again. HTML in it does not run, and a picture becomes a link. For a finished article, use prose.",
        ),
        also: ["MarkdownProps"],
        files: ["components/answer"],
        states: ["a list, a table, code, a source", "a chart in the text", "still being written"],
        vars: ["--chat"],
      },
      {
        id: "sources",
        title: t("引用来源", "Sources"),
        names: "Sources",
        about: t(
          "回答是根据什么来的，按文中的编号列出。文字里的 [1] 会指向第一条。",
          "What an answer is based on, in the order of the numbers in it. [1] in the text leads to the first.",
        ),
        also: ["SourceItem"],
        files: ["components/answer"],
        uses: "agent",
        states: ["where it comes from"],
        vars: ["--step"],
      },
      {
        id: "thinking",
        title: t("思考过程", "Thinking"),
        names: "Thinking",
        about: t(
          "AI 回答之前想了什么，平时收成一行，写着想了多久，点开才看全文。",
          "What the model thought before it answered: one line with how long it took, and all of it when opened.",
        ),
        files: ["components/work"],
        uses: "agent",
        states: ["what it thought"],
        vars: ["--step"],
      },
      {
        id: "tool-call",
        title: t("工具调用", "Tool call"),
        names: "ToolCall",
        about: t(
          "AI 去查了什么、做了什么：一行写清楚事情和结果，点开看传进去和拿回来的数据。失败的原因直接写在外面。",
          "What the model looked up or did: a line with the thing and what came of it, and the data in and out when opened. Why it failed is in sight.",
        ),
        also: ["ToolState", "toolState"],
        files: ["components/work"],
        uses: "agent",
        states: ["a tool, in every state"],
        vars: ["--step"],
      },
      {
        id: "approval",
        title: t("执行前确认", "Approval"),
        names: "Approval",
        about: t(
          "AI 要发送、付款或删除之前，先请人同意。写清楚会发生什么，没送到就再问一次。自己的操作要确认，用确认框。",
          "Asks a person before the model sends, pays or deletes. It says what will happen, and asks again when the answer did not get through. For an action of the reader's own, use a confirmation.",
        ),
        files: ["components/work"],
        uses: "agent",
        states: ["asks before it does something", "it was answered"],
        vars: ["--step"],
      },
    ],
  },
  {
    part: "branch",
    files: ["components/branch"],
    shapes: ["branch", "field", "combo", "tree"],
    pages: [
      {
        id: "tree-select",
        title: t("树形下拉", "Tree select"),
        names: "TreeSelect",
        about: t(
          "从一棵树里选一个，或勾选好几个，可以搜索。勾选上一层就是勾选里面的全部。",
          "One of a tree, or several with a box before each, with a search. Checking a folder checks all in it.",
        ),
        states: ["one of a tree", "several of a tree"],
        vars: ["--branch", "--tree"],
      },
      {
        id: "cascader",
        title: t("级联选择", "Cascader"),
        names: "Cascader",
        about: t(
          "一层一层往下选，例如国家、省、市，每层一列。下一层可以打开时再去取。",
          "A choice that goes level by level, such as country, region and city, with a list for each. The next level can be fetched when it opens.",
        ),
        states: ["level by level"],
        vars: ["--branch", "--fld"],
      },
      {
        id: "transfer",
        title: t("穿梭框", "Transfer"),
        names: "Transfer",
        about: t(
          "左右两个列表，把东西从一边移到另一边。选得多、又要同时看到选了和没选的时候用；选几个用多选。",
          "Two lists side by side, and things that go from one to the other. For choosing many while seeing what is left; for a few, use a multi-select.",
        ),
        files: ["components/transfer"],
        shapes: ["transfer"],
        states: ["from one list to the other"],
        vars: ["--transfer"],
      },
    ],
  },
  {
    part: "tags",
    files: ["components/tags"],
    shapes: ["tags"],
    pages: [
      {
        id: "tags-field",
        title: t("标签输入", "Tags field"),
        names: "TagsField",
        about: t(
          "一格里填好几个短词，粘贴一串会自动分开。从固定的列表里选时用多选。",
          "Several short words in one field; a list that is pasted splits by itself. To choose from a fixed list, use a multi-select.",
        ),
        states: ["words put in"],
        vars: ["--fld"],
      },
      {
        id: "color-field",
        title: t("颜色输入", "Colour field"),
        names: "ColorField",
        about: t(
          "可以打字、用系统自己的取色器，或者点一个准备好的颜色。",
          "Type a colour, use the system's picker, or press one that you prepared.",
        ),
        also: ["hexColor", "InputProps"],
        files: ["components/input"],
        states: ["a colour"],
      },
    ],
  },
  {
    part: "game",
    files: ["components/game"],
    shapes: ["game"],
    pages: [
      {
        id: "game-screen",
        size: "the menus of a game",
        title: t("游戏画面", "Game screen"),
        names: "GameScreen, GameTabs, GameBar, BarButton, BarGuest, KeyHint",
        about: t(
          "游戏里的一整屏菜单：标题、页签、内容和底部按键条。键盘、手柄和手指都能走到每一处，键位由游戏给。",
          "One whole screen of a game's menu: title, tabs, content and the bar of keys. A keyboard, a gamepad and a finger reach all of it, and the game says which keys.",
        ),
        states: ["a screen with its tabs and its bar", "the name of a key"],
        vars: ["--gm"],
        also: [
          "createGameMenu",
          "GameMenu",
          "GameMenuOptions",
          "GameInput",
          "GameBind",
          "GameDevice",
          "PartProps",
        ],
      },
      {
        id: "game-picks",
        size: null,
        title: t("选角色和地图", "Characters and maps"),
        names: "PickGrid, PickCards, PickPreview",
        about: t(
          "小格子选角色，卡片选地图。走到哪个就选中哪个，旁边的大图跟着换。",
          "Small cells for characters, cards for maps. Going to one chooses it, and the large picture beside them follows.",
        ),
        states: ["small pictures and the one that is chosen", "cards to choose one of"],
        vars: ["--gm-cell", "--gm-plate", "--gm-on"],
      },
      {
        id: "game-options",
        size: null,
        title: t("游戏选项", "Game options"),
        names: "OptionRow, NumberRow, SwitchRow",
        about: t(
          "一行一个选项：几个里选一个、加减数字、开和关。左右键改，数字的宽条能拖，也可以给一行设快捷键。",
          "One option in a line: one of a few, a number to raise and lower, on and off. Left and right change it, the bar of a number can be pulled, and a line may have a key of its own.",
        ),
        states: ["lines of options"],
        vars: ["--gm-plate", "--gm-key", "--gm-on", "--gm-rest"],
      },
      {
        id: "game-list",
        size: null,
        title: t("暂停和确认", "Pause and question"),
        names: "GameList, GameItem, GameAsk",
        about: t(
          "竖排的菜单，用在暂停和结束。不能反悔的那一项要按两次，或者先弹出一个问题。",
          "Things to do, one under the other, for a pause or an end. What cannot be undone takes two presses, or a question first.",
        ),
        states: ["one under the other, one pressed twice", "a question over the screen"],
        vars: ["--gm-plate", "--gm-go", "--gm-on"],
      },
      {
        id: "game-keys",
        size: null,
        title: t("改键", "Keys to change"),
        names: "KeyRow",
        about: t(
          "一个动作一行，按下去等玩家按新的键。等的时候菜单不响应，改键由游戏自己做。一行可以有几个键；不写 onClick 就是只给人看的。",
          "A line for each action: press it, then the new key. The menus hear nothing while it waits. Changing the key is the game's part. A line may have several keys, and one without onClick is only read.",
        ),
        states: ["keys to change"],
        also: ["KeyRowProps"],
        vars: ["--gm-cap", "--gm-plate"],
      },
      {
        id: "game-rooms",
        size: null,
        title: t("多人房间", "Rooms"),
        names: "RoomList, RoomPeople, CodePad",
        about: t(
          "附近的房间、房间码和房间里的人。上锁的、满了的看得出来；房间码用键盘、手柄或手指都能输。",
          "Rooms nearby, a room's code and who is in it. Locked and full ones can be told apart. The code is typed, or pressed with a gamepad or a finger.",
        ),
        states: ["rooms to join", "a code to type", "who is in the room"],
        vars: ["--gm-plate", "--gm-key", "--gm-on"],
        also: ["GameRoom"],
      },
    ],
  },
];

export const namesOf = (p: Pick<One, "names">) => p.names.split(", ");
export const PART_PAGES: PartPage[] = FAMILIES.flatMap(({ pages, ...family }) =>
  pages.map((p) => ({ ...family, ...p })),
).map((p, _, all) => ({
  ...p,
  others: all
    .filter((o) => o.id !== p.id && o.files.some((f) => p.files.includes(f)))
    .flatMap(namesOf),
}));
export const sizeOf = (p: PartPage) => (p.size === undefined ? namesOf(p)[0] : p.size);
/** The addresses of before, when a family had one page: each leads to the first of its pages. */
export const MOVED: [from: string, to: string][] = FAMILIES.filter(
  (f) => !PART_PAGES.some((p) => p.id === f.part),
).map((f) => [f.part, f.pages[0].id]);

/** The pages a state of the gallery is on. One that no page names (an older version had it) is on the first of its family. */
export function pagesOf(part: string, state: string): PartPage[] {
  const family = PART_PAGES.filter((p) => p.part === part),
    on = family.filter((p) => !p.states || p.states.includes(state));
  return on.length ? on : family.slice(0, 1);
}
/** The page that tells of an export: one that names it, or the first with its file. */
export const pageOf = (name: string, file?: string) =>
  PART_PAGES.find((p) => namesOf(p).includes(name)) ??
  PART_PAGES.find((p) => p.also?.includes(name)) ??
  (file ? PART_PAGES.find((p) => p.files.includes(file)) : undefined);

/** The pages in the list, by what one looks for. A page in none of them fails test/site.test.ts. */
export const PART_GROUPS: [name: string, ids: string[]][] = [
  [
    t("表格和筛选", "Tables and filters"),
    [
      "table",
      "edit-cell",
      "group-rows",
      "column-widths",
      "csv-button",
      "picked-bar",
      "table-filter",
      "text-filter",
      "number-range",
      "date-range",
      "multi-select",
      "autocomplete",
      "chips",
    ],
  ],
  [
    t("图表", "Charts"),
    [
      "line-chart",
      "area-chart",
      "bar-chart",
      "pie-chart",
      "scatter-chart",
      "heatmap",
      "gauge",
      "sparkline",
    ],
  ],
  [
    t("AI 对话", "AI chat"),
    [
      "chat",
      "message",
      "composer",
      "suggestions",
      "markdown",
      "sources",
      "thinking",
      "tool-call",
      "approval",
    ],
  ],
  [
    t("填写", "Input"),
    [
      "form",
      "text-field",
      "number-field",
      "password-field",
      "search-field",
      "date-field",
      "time-field",
      "date-time-field",
      "period-field",
      "code-field",
      "tags-field",
      "color-field",
      "file-field",
      "slider",
      "rating",
    ],
  ],
  [
    t("选择", "Choice"),
    ["select", "radio-group", "segmented", "tree-select", "cascader", "transfer"],
  ],
  [
    t("操作", "Actions"),
    ["button", "copy-button", "menu", "context-menu", "menubar", "toolbar", "palette"],
  ],
  [t("弹出", "Overlays"), ["dialog", "ask", "popup", "tip", "hover-card"]],
  [t("反馈", "Feedback"), ["toast", "alert", "progress", "spinner", "skeleton", "empty"]],
  [
    t("展示", "Display"),
    [
      "card",
      "stat-card",
      "list",
      "facts",
      "code-block",
      "badge",
      "avatar",
      "kbd",
      "timeline",
      "tree",
      "accordion",
      "prose",
      "qr-code",
    ],
  ],
  [t("导航", "Navigation"), ["tabs", "breadcrumbs", "pagination", "steps"]],
  [
    t("布局", "Layout"),
    ["shell", "page-head", "divider", "scroll-area", "ratio", "split", "sort-list"],
  ],
  [
    t("手机", "Phone"),
    [
      "screen",
      "nav-bar",
      "tab-bar",
      "fab",
      "sheet",
      "choose",
      "wheel",
      "keypad",
      "pull-refresh",
      "load-more",
      "swipe-actions",
      "press",
      "carousel",
      "view-images",
    ],
  ],
  [
    t("游戏菜单", "Menus of a game"),
    ["game-screen", "game-picks", "game-options", "game-list", "game-keys", "game-rooms"],
  ],
];

/** The names of states in examples/gallery/parts.tsx, in Chinese. */
const STATES: Record<string, string> = {
  "a screen with its tabs and its bar": "一屏，带页签和底部按键条",
  "the name of a key": "按键提示",
  "small pictures and the one that is chosen": "角色格子和大图",
  "cards to choose one of": "地图卡片",
  "lines of options": "选项行",
  "one under the other, one pressed twice": "竖排菜单，有一项要按两次",
  "a question over the screen": "确认弹窗",
  "keys to change": "改键",
  "rooms to join": "房间列表",
  "a code to type": "输入房间码",
  "who is in the room": "房间里的人",
  "columns to draw wider, a file to save": "调列宽、导出文件",
  "rows in groups with their sums": "分组和小计",
  "what to do with the picked rows": "选中后能做什么",
  "a talk": "一段对话",
  "text before and after": "前面和后面有字",
  "a choice before the text": "前面是一个选择",
  "a day and a time": "日期和时间",
  "a day and a time, not to be changed": "日期和时间，不能改",
  "a month": "月",
  "a quarter": "季度",
  "a year": "年",
  "code with its words in colour": "上了色的代码",
  "a file with numbers, two lines pointed out": "一个文件，有行号，指出两行",
  "what changed": "改动前后",
  "long lines go on in the next": "长行换行",
  "questions to begin with": "用来开头的问题",
  "still being written": "还在写",
  "an answer that broke off": "回答中断了",
  "a list, a table, code, a source": "列表、表格、代码和来源",
  "a chart in the text": "文字里的图表",
  "where to write, with files": "写问题，可以带文件",
  "an answer is on its way": "正在回答",
  "what it thought": "想了什么",
  "a tool, in every state": "工具的每种状态",
  "asks before it does something": "做之前先问",
  "it was answered": "已经回答",
  "where it comes from": "根据什么来的",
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
  "one of a few": "几个里选一个",
  "beside one another": "并排",
  "in one box": "并成一条",
  "a number": "数字",
  "a password": "密码",
  "words to look for": "搜索",
  "a day": "一天",
  "not to be changed": "不能改",
  "things to do": "要做的事，有子菜单",
  "a small box": "小盒子",
  "messages that stay": "留在页面上的消息",
  "how far it is": "进度条",
  "how far it is, in a ring": "进度环",
  "a moment": "正在等",
  "nothing yet": "还没有内容",
  "parts that open": "能展开的几段",
  "one at a time": "一次只开一段",
  "the way here": "面包屑",
  pages: "分页",
  "pages in a narrow place": "窄处的分页",
  "a list": "列表",
  faces: "头像",
  lines: "分隔线",
  keys: "按键",
  "one number": "一个数",
  "two ends": "两头",
  "stars to give, stars that were given": "打分，和已有的分",
  "a code from a message": "短信里的验证码",
  files: "文件",
  "a time": "时间",
  "the menus of an app": "应用的菜单",
  "tools over a text": "文字的工具",
  "a right press, or a finger held on it": "右键，或手指按住",
  "more about a link": "链接的更多内容",
  writing: "排版",
  "a box that scrolls": "滚动区",
  "a box of one shape": "固定比例",
  "text to take along": "复制",
  steps: "步骤",
  "steps under one another": "竖着的步骤",
  "an app on a phone": "手机上的应用",
  "a title too long for its bar": "标题太长",
  "from the foot of the page": "从底部出来",
  "one of a few things, from the foot": "挑一个动作",
  wheels: "滚轮",
  "numbers to press": "数字键盘",
  "pull it down, scroll on, push a row aside": "往下拉、往下滚、把一行推开",
  "it gives under the finger": "按下反馈",
  "a row to push through": "轮播",
  "the next one looks in": "露出下一张",
  "things within things": "一层套一层",
  "a box before each": "每项前面有勾选框",
  "names over several columns": "几列共用一个标题",
  "rows under rows": "行下面还有行",
  "two numbers of each thing": "每样东西的两个数",
  "a third number as the size": "第三个数用大小表示",
  "strong where there is much": "多的地方颜色深",
  "above and below zero, one missing": "有正有负，缺一个数",
  "how full it is, and what that means": "满到什么程度，意味着什么",
  "one of a tree": "从树里选一个",
  "several of a tree": "从树里选好几个",
  "level by level": "一层一层选",
  "from one list to the other": "从一边移到另一边",
  "cells that are changed where they stand": "直接在格子里改",
  "put in another order": "拖动排序",
  "two parts with a line that moves": "两栏",
  "one after another": "按先后",
  "an address for a phone": "二维码",
  "parts of a whole": "饼图",
  "a ring with the sum in it": "环图",
  "nothing in it yet": "还没有内容",
  "words put in": "标签",
  "a colour": "颜色",
};
/** A state as a page names it: in English as the gallery has it, in Chinese from the list above. One of an older version may be in neither. */
export const stateName = (name: string) =>
  t(STATES[name], undefined) ?? name[0].toUpperCase() + name.slice(1);
