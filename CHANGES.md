# 更改

每个版本一节，最新的在最上面，写给用 dicranum 的人看：改了什么，要不要改代码。提到组件、函数或类型时写它在代码里的名字，文档站点会拿这些名字和
两个版本的源码对照，没写到的会标出来。发布时把“未发布”改成版本号和日期，例如 `## 0.1.0 · 2027-01-05`，再在上面新开一节“未发布”。

## 未发布

游戏菜单的组件在真实游戏里试用过一次，补上了缺的地方：

- 要核对：快捷键的标记从 `data-hot` 改成 `data-gm-hot`。syndroo 0.8 起也认 `data-hot`，两边会同时动作。写 `hot="start"` 的地方不用改；自己的脚本、样式或测试里找过 `[data-hot=…]` 的要改名。
- `NumberRow` 的宽条可以用鼠标或手指拖。手指上下滑是滚动页面，不会改数字。
- `createGameMenu` 新增 `listen: false`：菜单自己不听键盘，由游戏用 `menu.key(event)` 交给它。`menu.key` 和 `menu.read` 返回这一下有没有被菜单用掉，返回键就不会让引擎和菜单各退一次。
- 长的内容能用 Page Up、Page Down 和右摇杆滚动：`GameInput` 新增 `scroll`，键位可以用 `pageUp`、`pageDown` 换掉。`gm-side` 里的长名单自己滚动，手机竖屏时不再把按钮挤出屏幕。
- `KeyRow` 的 `name` 可以是几个键；不写 `onClick` 就是不能改、只给人看的一行（`KeyRowProps`）。
- 新增 `BarGuest`：把别的库做好的按钮放进 `GameBar`，旁边带按键提示。
- 每个零件都可以写 `id`（`PartProps`）。
- 568 像素宽的横屏手机上，一排 12 个角色每格从 36 像素加宽到 40 像素。
- 样式换到新版的 rotalacss，多了 `arcade` 主题（照 Browsiege 的游戏菜单做，深色要写 `data-theme="dark"`）和变量 `--gm-mark`（页签下面那条线）。

## 0.3.0 · 2027-01-02

- 新增游戏菜单的一套组件，从 `"dicranum/game"` 引入，键盘、手柄和手指都能用：`createGameMenu` 管键位、焦点和手柄，`GameScreen`、`GameTabs`、`GameBar`、`BarButton` 搭一屏，`PickGrid`、`PickCards`、`PickPreview` 选角色和地图，`OptionRow`、`NumberRow`、`SwitchRow` 是选项行，`GameList`、`GameItem`、`GameAsk` 做暂停和确认，`KeyHint`、`KeyRow` 显示和更换按键，`RoomList`、`RoomPeople`、`CodePad` 做多人房间。键位由游戏传入，读手柄走 `GameInput` 接口，不带任何依赖。相关类型：`GameMenu`、`GameMenuOptions`、`GameBind`、`GameDevice`、`GameScreenProps`、`GameTabsProps`、`BarButtonProps`、`PickItem`、`PickProps`、`LineProps`、`OptionRowProps`、`NumberRowProps`、`GameItemProps`、`GameRoom`。
- 样式在 `shapes/game.css`，`all.css` 里没有它，要用的页面自己加载。变量以 `--gm-` 开头，`poster` 主题给了一套深色、金色选中的值。
- 文档站多了“成套组件”一栏，第一套是游戏菜单：八个整页，带中英法德葡五种语言，在 `examples/sets/game`。
- 要核对：删掉了 `ticket` 和 `newspaper` 主题，它们和 `blank` 太像。用到 `themes/ticket.css`、`themes/newspaper.css` 或 `data-ui="ticket"`、`data-ui="newspaper"` 的，换成别的主题；想保留原来样子的，把 0.2.2 里的那个文件复制到自己的项目。

## 0.2.2 · 2027-01-02

- 样式和主题搬到了单独的设计系统 [rotalacss](https://github.com/daiyanze/rotalacss)，发布时仍打在 dicranum 的包里：`dicranum/shapes/*.css` 和 `dicranum/themes/*.css` 的地址和内容都不变，不用改代码，也不用多装一个包。只要样式、不用 dicranum 的页面可以单独装它。
- 新增 `poster` 主题（`dicranum/themes/poster.css`，`data-ui="poster"`），照 Browsiege 网站的样子做：纯色、粗墨线、直角，阴影只往正下方落，主按钮是黄色，选中的是蓝色，有浅色和深色。标题字体得意黑（Smiley Sans）由页面自己加载，`@font-face` 里写 `font-weight: 400 900`；没有它时用系统字体。
- 新增 `blank` 主题（`dicranum/themes/blank.css`，`data-ui="blank"`）：只有细线和文字，从这里开始做自己的样子。

## 0.2.1 · 2026-12-29

- 要核对：`newspaper` 主题改成和 Breaker Delta 的报纸版面一样：报纸灰底上是黑墨，夜里是近黑的底（以前是深蓝）；没有另一种底色，菜单和输入框都用纸的颜色。按钮和标签页的字是衬线体；按钮是 2px 的框，指着时反色，小按钮 1px 的框；标签页选中的一项是墨色底；控件高 44px，按钮高 48px；焦点环 3px；提示框是双线。中文字体先找 Noto Serif SC 和 Noto Sans SC。
- 主题新增全局变量 `--ui-ring`：焦点环多粗。自己写的主题不写也行，取 `soft` 的 2px。
- 按钮新增主题变量 `--btn-fg-on`、`--btn-main-bg-on`、`--btn-main-fg-on`（指着时的颜色）、`--btn-font`、`--btn-text`、`--btn-small-border`、`--btn-small-h`、`--btn-small-pad`、`--btn-small-text`、`--btn-wrap`（长的字折行）；标签页新增 `--tabs-font`、`--tabs-text`、`--tabs-weight`、`--tabs-group-fg`、`--tabs-edge`、`--tabs-group-h`、`--tabs-group-gap`、`--tabs-group-pad`、`--tabs-group-text`、`--tabs-item-pad`、`--tabs-wrap`（放不下时折行）。不写就和以前一样。
- `Button` 做成链接时可以写 `download`：点了存成这个名字的文件。
- 禁用的 `Button` 被指着时不再变色。

## 0.2.0 · 2026-12-29

- 新增 `DateTimeField`：日期和时间一起选，值是 `"2026-12-24T14:30"`。`step={900}` 只给整刻钟，`min` 和 `max` 可以带时间，手机上用系统自己的滚轮。
- 新增 `PeriodField`：按月、季度或年选，`by="month"`、`"quarter"`、`"year"`，值是 `"2026-12"`、`"2026-Q4"`、`"2026"`。`periodDays` 把它变成第一天和最后一天，用来筛选。
- 新增 `TextField`：一行文字，`before="https://"`、`after="元"` 写在框里，不算进值。`Field` 也可以写 `before` 和 `after`。整个网址贴进来时，前面重复的 `https://` 会自动去掉。
- 新增 `CodeBlock`：给代码上色，带复制按钮，可以标行号、指出几行、显示改动前后。没有依赖，认得 JavaScript、TypeScript、JSON、HTML、CSS、SQL、Python、Shell、YAML 等。`dicranum/react` 等四个入口里也有。
- 要核对：`Markdown` 里的代码现在用 `CodeBlock` 画，有颜色了，class 从 `chat-code` 换成 `codebox`。自己写过 `.chat-code` 样式的要改名。样式按文件引入的，`chat.css` 旁边要加 `code.css`；用 `ai.css` 或 `all.css` 的不用改。
- `createDateRange` 新增 `stay`（选了日期不关）和 `close`。`min` 在今天之后时，日历打开在 `min` 那个月，以前打开在今天，一天都选不了。
- 界面文字新增 `WHEN_WORDS`（`WhenWords`）。
- 表格新增四样，用到哪个才打包哪个，没用到的表格页面只多约 0.1 KB。说明在 `agents/table.md`，四个框架里的写法见 FRAMEWORKS.md：
  - 拖动调列宽：`<DataTable extras={[columnWidths({ keep: "orders" })]} />`（`WidthOptions`）。拖列名右边的线，或用方向键；双击或回车按内容调到合适；`keep` 让下次打开时还是这个宽度。
  - 导出 CSV：`extras={[csvButton({ name: "orders" })]}`（`CsvOptions`），导出筛选后的全部行，不只是这一页；列上的 `csv` 可以换掉或去掉一列。自己的按钮用 `saveCsv`；`csvOf`、`saveFile`、`allRows` 可以单独用。
  - 按列分组带小计：`createTable` 的 `groupBy: groupRows("status", { sums: { total: "sum" } })`（`GroupOptions`、`GroupRules`、`GroupKey`、`SumKind`、`SumValue`、`RowGroup`、`GroupPart`）。组可以收起，`whole` 加一行总计。数据在服务器上时，服务器用 `answerGroups` 回答（`GroupedPage`）。
  - 选中后的批量操作栏：`<PickedBar table={table} all>`（`PickedBarProps`），选中行时出现在屏幕底部，`all` 多一个“全选筛选结果”的按钮。
- `DataTable` 新增 `extras`（`TableExtra`），`TableOptions` 新增 `groupBy`，`Column` 新增 `csv`。文字在 `EXTRA_WORDS`（`ExtraWords`）里，可以换成别的语言。
- React、Preact、Vue 和 Svelte 里用这四样时，除了 `shapes/data.css` 还要引入 `shapes/extras.css`；用 `shapes/all.css` 的不用。

## 0.1.0 · 2026-12-29

第一个发布的版本，用 `npm install dicranum` 或 `bun add dicranum` 安装，没有运行时依赖。里面有路由和数据读取、信号和 JSX、数据表格、筛选、图表、表单、对话框、应用外框、手机页面用的组件，以及
soft、quiet、ticket 和 newspaper 四套主题。

- 要改代码：名字从 dicra 改成了 dicranum。发布之前就从 GitHub 拿过源码的，把引入的名字和 `jsxImportSource` 换成 `dicranum`；抄过 `DicraView.tsx` 的，换成新的 `DicranumView.tsx`，网页和应用传话用的键也改了。
- 包里是编译好的 JavaScript 和类型文件，Node 里可以直接 `import`。在 Vite 的 React、Preact、Vue、Svelte 模板里装上就能用，不用改设置。
- React、Preact、Vue 和 Svelte 的项目可以直接用 dicranum 的表格、筛选和图表：`dicranum/react`、`dicranum/preact`、`dicranum/vue` 和 `dicranum/svelte` 里有 `DataTable`、`TextFilter`、`NumberRange`、`DateRange`、`MultiSelect`、`Autocomplete`、`Chips` 和四种图表，写法和那个框架自己的组件一样，单元格里能放页面自己的组件。用法见 FRAMEWORKS.md。
- 在服务器上写 HTML 时，`localSource` 的 `DataTable` 会写出表格的行，浏览器直接接过来。以前只写出“载入中”。四个框架的入口也一样，Next.js、Nuxt 和 SvelteKit 里可用。
- `DataTable` 新增 `detail`：每一行多一个按钮，按下去在行下面展开更多内容。怎么展开写在 `TableOptions` 的 `expand`（`ExpandOptions`）里：一次只开一行、哪些行能开、一开始开着哪些。`Table` 因此多了 `expanded`、`expand` 和 `expander`，`TableWords` 多了 `details`。四个框架的入口里也有，写法见 FRAMEWORKS.md。
- `Column` 新增 `live`：单元格只画一次，行的数据变了也留着，适合放输入框或打开的菜单。
- `DataTable` 换页、勾选和第一次显示更快：新行整行复制，勾选一行只更新那一行，日历的文字格式只建一次；行变了时，文字没变的单元格不再重写。信号占的内存也少了。`dicranum/react` 里自己画的单元格，换页时接着用原来的位置，没变的行不再重画。不用改代码。
- 要改代码：表格的列写了 `filter`，或者 `DataTable` 用了 `chips`，要在入口文件加一行 `import "dicranum/filters";`。没有筛选的表格不再下载日历和选项列表，少约 5 KB。漏写时会报错，报错里写着要加哪一行。单独放的 `TextFilter`、`TableFilter` 等不用加。
- 要核对：正式版里，dicranum 的报错只写编号，例如 `dicranum: error 12`，编号的意思在 ERRORS.md；写错用法时的提醒不再出现在控制台。开发时还是完整的说明。Vite、webpack 按 `production` 条件选用，别的打包工具要自己加上这个条件，没加也能用，只是文件大一些。
- 接管服务器 HTML 的代码单独成一个文件（约 1.6 KB），`dicranum/react` 等四个入口只在页面带着服务器写的 HTML 时才下载它。不用改代码；这种页面上，表格要等它下载完才能操作，在那之前内容已经看得到。
- 表格换到另一页时，内容写进已有的行，不再拆掉重建（列里有 `live` 的表格照旧）。不用改代码；如果你自己的代码按行元素记东西，要改成按行的 id 记。自己写的列表可以用 `<For reuse>` 得到同样的效果，`table.row()` 和 `table.pick()` 也可以直接收行的 signal。
- 筛选的弹出面板第一次打开时才画。如果你的测试直接去点没打开的选项，要先点开它。
- 新增 `dicranum/webview`：页面放进原生应用的 WebView（包括 React Native）时，在最前面调用 `startWebview()`。手机的返回键先关掉打开的菜单和对话框，再退一页，最后才离开应用；地址放在 # 后面，不需要服务器；`tellApp` 和 `onApp` 和应用互相传话。应用那一边可以抄 `examples/react-native/native/DicranumView.tsx`。真手机上还没有试过。
- 新增 `hashAddress`：把地址放在 # 后面，交给 `setPlatform`，用于没有服务器的页面。
- `Shell`、`Dialog`、`toast` 和命令面板避开刘海、底部横条和键盘。页面的 viewport 写了 `viewport-fit=cover` 才会有变化。自己固定在边上的东西加上 `--safe-top`、`--safe-bottom` 等变量，见 THEMES.md。
- 新增一批基础组件，都是用到哪个才打包哪个，样式在 `shapes/all.css` 里：
  - 选择和输入：`RadioGroup`、`Segmented`、`NumberField`（加减按钮）、`PasswordField`（显示和隐藏）、`SearchField`（清空）、`DateField`（单个日期，和 `DateRange` 同样的日历）。放进 `Form` 写 `name`，单独用写 `value`。
  - 打开的东西：`Menu`（子菜单、勾选项、分组）、`Popup`。自己写菜单标签时用 `createMenu`。
  - 说明情况：`Alert`、`Progress`（条和环）、`Spinner`、`Empty`。
  - 内容：`List`、`Item`、`Avatar`、`Divider`、`Kbd`、`Accordion`、`Breadcrumbs`、`Pagination`。
- 新增表单和页面组件：
  - 输入：`Slider`（一个数或两头）、`TimeField`、`CodeField`（验证码）、`FileField`（选或拖文件，查类型和大小）、`Rating`。
  - 菜单和工具：`ContextMenu`（右键，手机上按住）、`Menubar`、`Toolbar`、`HoverCard`、`CopyButton`（函数是 `copyText`）。
  - 页面：`Steps`、`Prose`、`ScrollArea`、`Ratio`。
- 新增手机组件（说明在 `agents/touch.md`）：
  - 框架：`Screen`、`NavBar`、`TabBar`、`Fab`，会避开刘海、底部横条和键盘。
  - 弹出和选择：`Sheet`（底部弹层，可以往下拉关掉）、`choose()`（动作面板）、`Wheel`/`Wheels`（滚轮）、`Keypad`（数字键盘）。
  - 列表：`PullRefresh`、`LoadMore`、`SwipeActions`（`Item` 用 `swipe` 放）。
  - 图片：`Carousel`、`viewImages()`（全屏看图，双指放大）。
  - `data-press` 让自己的元素有按下反馈；`dicranum/webview` 的 `buzz()` 让手机轻震一下。
- 新增 `Tree`（树，可以打开时再取）、`SortList`（拖动排序）、`Split`（可拖动分栏）、`Timeline`、`QrCode`（函数是 `qrCode`，不请求外部服务）、`PieChart`（饼图和环图）、`TagsField`（标签输入）、`ColorField`（颜色）。
- 补上 9 个数据组件：
  - 树形表格：`createTable` 的 `tree`（`TreeOptions`），行下面还有行，可以打开时再取。排序只在同一层里排；筛选会自动打开到找着的那一行。四个框架的入口里是 `tree`、`branches` 和 `onBranch`。
  - 多级表头：列上写 `group`，相邻的几列共用一个标题，可以写几层（`columnGroups`、`ColumnGroup`、`nameOf`）。
  - 单元格编辑：`EditCell`，放在列的 `live` 里。保存失败时填的内容还在，并写出原因。
  - 选择：`Cascader`（级联选择）、`TreeSelect`（树形下拉，`many` 是多选）、`Transfer`（穿梭框）。`Tree` 新增 `checks`（勾选框）、`leaves`（只能选最末一层）和 `disabled`。
  - 图表：`ScatterChart`（散点图，点的大小可以是第三个数）、`Heatmap`（热力图）、`Gauge`（仪表盘）。
- 新增一组 AI 对话的组件，用来做“会给出表格和图表的 AI”。dicranum 不调用模型，也不碰密钥：页面向自己的服务器要回答，把收到的字写进 signal。说明在 `agents/chat.md`。
  - 对话：`Chat`（消息列表，新的字出来时停在最下面，往上翻就不再跟着走）、`Message`（单条消息，带复制和重试）、`Composer`（输入框，中文输入法选词时按回车不会误发，可以带文件）、`Suggestions`（推荐问题）。
  - 回答：`Markdown`（边收边画，只重画正在写的那一段，`draw` 把一段代码画成图表）、`Sources`（引用来源，文字里的 `[1]` 指向它）。模型写的 HTML 不会运行，图片变成链接。
  - 过程：`Thinking`（思考过程）、`ToolCall`（工具调用）、`Approval`（发送、付款、删除之前请人同意）。`toolState` 把 Vercel AI SDK 的状态换成 `ToolCall` 的。
  - 类型有 `MessageProps`、`ComposerProps`、`MarkdownProps`、`Suggestion`、`SourceItem`、`ToolState`，改文字用 `ChatWords`（默认的在 `CHAT_WORDS`）。
- `dicranum/react`、`dicranum/preact`、`dicranum/vue` 和 `dicranum/svelte` 里也有这 9 个组件，写法见 FRAMEWORKS.md。样式单独一份 `shapes/ai.css`（约 4.5 KB），和 `shapes/data.css` 一起引入；`shapes/all.css` 里也有。
- 新增 `markdownStream`：自己画还没写完的 Markdown 时用，它给出一段一段的 `MdBlock`（代码是 `MdCode`），已经写完的不会再变。
- 新增一个能直接抄的整页“问数据”（`examples/blocks/ask-data.tsx`）。回答由写好的脚本给出，换成你的服务器就能用。
- `createChart` 新增 `row`：格子排成行的图，方向键可以上下走。
- `Dialog` 的 `side` 多了 `bottom` 和 `full`（占满屏幕）。
- 新增 11 个能直接抄的整页，在文档站点的“区块”里：数据看板、订单列表、订单详情、分步新建、设置、成员管理、套餐和账单、登录、注册、应用外框、手机上的订单。每个是 `examples/blocks` 里的一个文件，只从 `dicranum` 引入，不用另写样式。
- 新增 `go`：`go("/orders/5")` 在应用的任何地方都能换页，不用再把 `startRouter` 返回的东西传来传去。
- 新增 `shapes/data.css`：只有表格、筛选、标签和图表的样式，约 5.9 KB，`shapes/all.css` 有全部组件，约 24 KB。在 React、Preact、Vue、Svelte 里只用表格和图表的页面，把 `dicranum/shapes/all.css` 换成 `dicranum/shapes/data.css`；不换也照常能用。
- 和 Tailwind CSS 一起用时，对话框仍在正中，箭头、转圈、文件框不会缩小，`Prose` 的列表和链接样子不变。怎么引入见 THEMES.md 的 “Beside Tailwind CSS”。
- 能和 Ant Design、shadcn、Element Plus 放在同一页，也能放进 React Hook Form、TanStack Form、Formik、VeeValidate 和 Ant Design、Element Plus 自己的表单。每种搭配有一个可以直接抄的例子，见 KITS.md。
- `TextFilter`、`NumberRange`、`DateRange`、`MultiSelect` 和 `Autocomplete` 新增 `disabled`、`onBlur`、`aria-invalid`、`aria-describedby` 和 `aria-required`，四个框架的入口里也有。`onBlur` 在字段自己的列表或日历开着时不会响。
- `dicranum/react` 的组件可以写 `ref`，`dicranum/vue` 的可以写模板 ref，拿到的 `PartHandle` 有 `focus()`。
- 要核对：四个框架的入口里，字段的值从有变成 `undefined` 或 `null` 时会清空，表单库重置时就靠它。以前 `undefined` 会留着旧的值，`null` 会报错。你的代码要是靠 `undefined` 留住旧的值，改成把旧的值传进去。
- 修好 shadcn（Radix）的对话框里，按 Escape 关掉 dicranum 的列表、日历或菜单时，对话框也一起关掉。
- 要核对：放在 `Popup` 或 `popover` 面板里的元素，自己监听 Escape 的不再收到这个键，面板先关掉。
- `NumberRange` 的 `id` 现在在第一个输入框上，`<label for>` 点得到它；以前在标签文字上。
- `dicranum/react`、`dicranum/preact`、`dicranum/vue` 和 `dicranum/svelte` 的 `DataTable`：列里有 `cells` 时，换页也写进已有的行，不再拆掉重建。每页 200 行、两列自己画，换页（脚本加排版）在 React 里从约 30 ms 降到 12 ms，Preact、Vue 和 Svelte 快两到三成。第一次显示没有变快。单元格里的组件换到另一行时从头开始，不会带着上一行的状态；同一行的数据变了，状态照旧留着。
- 有 `detail` 的表格换页也写进已有的行，展开按钮和展开的内容换行时重新建。要核对：你自己的代码按行元素（`tr`）记东西的，要改成按行的 id 记。
- 这四个入口的 `DataTable`，`rowKey` 可以直接写字段名：`rowKey="id"`，Vue 里是 `row-key="id"`。原来的函数写法不变。
- 自己写的 dicranum 组件里，`Slot` 新增 `who`：它的值变了，页面在那里画的东西就从头开始。
- `dicranum/svelte`：行的数据变了时，单元格里正在输入的框不再丢掉焦点。
- 还是 0.x：次版本号变了（0.1 到 0.2）就可能要改代码，改法写在这里。

以下是和第一阶段相比的改动，只有发布前就在用仓库代码的人需要看：

- 要核对：直接放在 `Card` 里的 `List` 现在左右贴到卡片的边，没有自己的左右边框和圆角，行里的文字和卡片标题对齐；它是卡片里最后一样东西时，下面也贴到边。以前是卡片里再套一个框。想要原来的样子，在外面包一层 `<div>`。
- 修好 `DataTable` 写了 `narrow="cards"` 时，窄屏上第一列的字被截断。
- 要核对：不写主题时的样子换成了 `soft`：圆按钮、更大的圆角、会滑动的选中项、有回弹的动效。页面要载入 `themes/soft.css`，它放着默认值。想保持原来的样子，再载入 `themes/quiet.css`，在 `<html>` 上写 `data-ui="quiet"`。
- 要核对：自己写的主题没写到的全局变量现在取 `soft` 的值，例如正文从 13px 变成 14px，控件高度从 32px 变成 36px。要取回原来的值，把 `quiet.css` 里的那几行抄进自己的主题。
- 主题新增两个全局变量：`--ui-spring` 是按下、滑动和打开时的曲线，`--ui-open` 是下拉和日历打开要多久。标签页、对话框、表格的按钮和输入框也多了几个自己的变量，见 THEMES.md。
- 修好窄屏上表格出错时，“再试一次”的按钮折成两行。
- 修好在 Vite 里打包：组件文件自己写明 JSX 用 dicranum 的，不再去找 React。
- 项目开着 `erasableSyntaxOnly`（Vite 的模板默认开）时，类型检查不再在 dicranum 的文件里报错。
- 修好 `writeRoutes` 和 `buildRoutes`：装成包之后，生成的路由文件用 `dicranum` 这个名字引用，Vite 开发时不会载入两份。
- 新增文档站点：`bun run site --serve`。
- 要核对：用了 `PageHead` 的页面会改浏览器标签页的标题。不想要就写 `tabTitle={false}`，想换个名字就把名字写给 `tabTitle`。
- 要核对：`DataTable` 里的日期列和数字列不再折行，窄的地方表格会更宽。其他列要这样，在 `Column`（`DataColumn` 也一样）上写 `nowrap`。
- 新增 `LinkTabs` 和它的 `LinkTab`：每一项有自己网址的标签页，`kind="group"` 是一排小按钮。
- 新增 `Chips`：列出选中的东西，逐个拿掉。`FilterChips` 改用它，用法不变。
- `createTable` 的 `select` 除了 `true` 还能写 `PickOptions`：`max` 最多勾几个，`value` 让勾选留在表格之外，`label` 给每个勾选框起名字。`TableWords` 的 `selected` 因此多收一个上限。
- `TableOptions` 新增 `at`：标出某一行，给了 `index` 就从它所在的页打开；`Table` 新增 `answer`，是数据源最近一次的完整回答。
- `Source`、`localSource`、`remoteSource`、`Table`、`TableOptions` 可以带上回答的类型，不写就和以前一样。
- `DataTable` 新增 `banner`：表格第一行之上的一行，不参加排序、筛选和计数。
- `MultiSelect`、`createMultiSelect` 和列上可以写 `one`，一次只选一个。
- `Card` 的 `title` 可以放链接。
- 修好 `<Shell>`：页面里的 `<nav>` 不再被套上侧栏链接的样子。
- 修好 `createPalette`：在应用画出来之前创建的命令面板，现在也能打开。它只在打开时才在页面里，所以一个页面可以有两个，`id` 不会重复；关着的时候用 `.pal` 找不到它。
- AGENTS.md 按组件拆开：AGENTS.md 只留每个页面都要知道的规则（37 KB 减到 16 KB），表格、筛选、图表、按钮和对话框、表单等各成一份，放在 `agents/`，包里也有。AI 先读 AGENTS.md，再按开头的表只读要用的那几份。内容没有改。如果你把 AGENTS.md 抄进了自己的项目，把 `agents/` 也抄过去。
- `toast` 可以带类型和一个按钮：`toast("Deleted", { action: { label: "Undo", run } })`，同时最多三条，指着它时不会消失。原来的写法照常能用。返回值从没有变成一个关掉它的函数。
- 要核对：自己给 `#toast` 写过样式的，改成 `.toast`；它现在放在 `#toasts` 里。
- `soft` 主题深色时，输入框和普通按钮的底色亮了一点，在对话框和弹出面板里看得清边界。
- `createDateRange` 新增 `one`：按一下就选定一天。
- 修好用 `bun build` 打包时，多行输入框上下没有留白。
- 新增 `newspaper` 主题：报纸灰的底，夜里是深蓝；直角、细线、衬线标题。字体 Fraunces 和 Instrument Sans 由页面自己加载，没有就用系统的衬线和无衬线字体。
- 主题可以给标题单独选字体：`--head-font`（页面标题）、`--card-font`、`--dlg-font`、`--prose-font` 和 `--cht-font`，不写就用 `--ui-font`。
- `dicranum/react`、`dicranum/preact`、`dicranum/vue` 和 `dicranum/svelte` 包在外面的元素改用 `ui-part` 类，不再写 `style` 属性，禁止行内样式（CSP 的 `style-src`）的网站也能用。样式在 `shapes/base.css` 里，`all.css` 和 `data.css` 已经带上；只引单个样式文件的页面要加上它。
- 在 Cloudflare Workers 里，`dicranum/react` 等四个入口也会写出服务器 HTML。以前 wrangler 按浏览器打包，只写出空的元素。
- 新增 `jsxAnywhere`（`dicranum/server`）：服务器启动时调用一次，之后在 `renderToString` 外面也能写 JSX，例如路由先读数据、再返回 `{ status, page: <Page /> }`。组件到写出页面时才运行。
- JSX 认识更多属性：页面 `<head>` 里用的 `charset`、`content`、`property`、`http-equiv`、`media`、`as`、`crossorigin`、`integrity`、`nonce`、`async`、`defer`，以及 `hreflang`、`enctype`、`formmethod`、`start` 和 SVG 的 `focusable`。
- `dicranum/preact` 不再加载 `preact/compat`。以前引入它以后，整个页面里 Preact 写出的元素都会把 `class` 挪到其他属性后面。Preact 10 和 11 都能用。
- 图表里的数都是整数时，坐标轴只写整数，不再出现 0.2、0.4 这样的刻度。
- `renderToString` 写的 HTML 短了一些：没有值的属性只写名字（`checked`，不是 `checked=""`），正文和属性里的 `>` 和 `'` 不再转义。浏览器读到的内容一样，不用改代码；测试里逐字对照 HTML 的，要更新对照的文字。
