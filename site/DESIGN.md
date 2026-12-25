# 文档站点的设计

改站点的样子之前先看这一页。改完按 `.claude/skills/design-pages/SKILL.md` 自审。

## 方向

- **产品**：给用 dicra 写页面的人查组件，发版后核对改了什么。
- **性格**：精确、安静、像一张标本。
- **世界**：dicra 是苔藓 Dicranum（曲尾藓）的简称。站点像标本馆的台纸：台纸安静，标本是彩色的。
- **亮点**：活的组件（开始页和组件页），和两个版本的对比（更改页）。颜色只出现在这两处。
- **标志**：体积比例尺。每个组件旁边一段带刻度的线，同样的字节在同一页里总是一样长，说的是这个框架最在意的事：轻。只用在组件的体积上。

## 规则

- 站点外框有自己的样子（`data-ui="docs"`，值在 `site.css` 开头），不跟着主题变。组件放在 `<Specimen>` 里，跟着选中的主题和疏密变。
- 中性色带一点绿，三种文字色只用 `--ui-fg`、`--ui-muted` 和 `--moss`。苔绿只表示“选中”“链接”和这一页最重要的那个数。
- 红和绿只表示删掉和新增。
- 西文 IBM Plex Sans，代码 IBM Plex Mono，中文用系统字体（苹方、思源黑体、微软雅黑）。字重只有 400 和 600，不用斜体，不用全大写。
- 间距是 4 的倍数：组内 8 到 16，组件之间 16，节与节之间 56。
- 正文最宽 44em。代码、表格和组件可以更宽。
- 控件放在它改变的东西旁边：主题和疏密在“状态”“样子”标题的右边，明暗影响整个站点，在侧栏。
- 每页只有一个最重要的东西。更改页是“要核对的接口”那个数。
- 没有循环动画、没有渐变、没有阴影，标题上面不放小标签。
- 每个中文名字写在 `parts.ts`，新状态没有中文名时 `test/site.test.ts` 会失败。

## 参考

2026-12-25 在 recent.design 上看的。只取做法，不照搬样子。

| 参考 | 取了什么 |
| --- | --- |
| [glimm 文档](https://recent.design/i/oobmd44-glimm-documentation-site) | 窄目录加一列内容，先看效果再读文字 |
| [Wireframe 工作室](https://recent.design/i/ebs7osa-wireframe-studio-about-page) | 细线分栏，层次靠字号，不靠底色 |
| [数据树](https://recent.design/i/97iqamt-data-tree-component) | 目录每一级的文字都对齐在同一条线上 |
| [Linear 界面部件](https://recent.design/i/e58rcty-linear-ui-components) | 用 +/− 和红绿说增删，对比方式做成一组切换 |
| [Paper Mono](https://recent.design/i/mi01tni-paper-mono-font-site) | 把尺寸标注当作画面的一部分，变成了体积比例尺 |

ui-ux-pro-max 给的结论：瑞士风格的极简、中等密度、很少的动效、先搜索再按层级浏览、正文每行 65 到 75 个字符。它推荐的靛蓝配色没有用，因为和这个产品没有关系；IBM Plex Sans 用了，标题用的 JetBrains Mono 没有用。
