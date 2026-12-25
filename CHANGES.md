# 更改

每个版本一节，最新的在最上面，写给用 dicra 的人看：改了什么，要不要改代码。提到组件、函数或类型时写它在代码里的名字，文档站点会拿这些名字和
两个版本的源码对照，没写到的会标出来。发布时把“未发布”改成版本号和日期，例如 `## 0.1.0 · 2027-01-05`，再在上面新开一节“未发布”。

## 未发布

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
