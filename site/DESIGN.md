# 文档站点的设计

改站点的样子之前先看这一页。改完按 `.claude/skills/design-pages/SKILL.md` 自审。

## 方向

2026-12-26 改过一版：先出设计稿，对比了 12 个组件库的文档，定下“白底，更像工具书”。

- **产品**：给用 dicra 写页面的人查组件，发版后逐条核对改了什么。
- **性格**：一本查得快的工具书。白纸、黑字、细线，标题很重。
- **亮点**：能动的组件。首页把一张订单页拆开，组件页有一个能调的例子，代码跟着变。
- **标志**：体积比例尺。同样的字节在同一页里总是一样长，说的是这个框架最在意的事：轻。只用在组件的体积上。

## 每页最重要的一件事

| 页面 | 最重要的 |
| --- | --- |
| 首页 | 拆开的订单页，每个部件标着体积 |
| 组件页 | “试一试”：改设置，看样子和代码一起变 |
| 更改页 | 核对清单。标题就是还剩几件，勾选记在这个浏览器里 |
| 接口页 | 能筛的表格 |
| 主题页 | 同一张订单页换主题 |

## 规则

- 站点外框有自己的样子（`data-ui="docs"`，值在 `site.css` 开头），不跟着主题变。组件放在 `<Specimen>` 里，跟着选中的主题和疏密变。
- 底色是白的，深色时是近黑。`--rust` 只表示两件事：这一版动过的、现在选中的那一个。别处不用。
- 改动前后的代码用红底和蓝底，前面还有 − 和 +，不只靠颜色。
- 标题用 Titles（思源黑体 900 的子集），其他中文用系统字体。西文 IBM Plex Sans，代码 IBM Plex Mono。正文字重只有 400 和 600，不用斜体，不用全大写。
- 间距是 4 的倍数。正文最宽 44em，代码、表格和组件可以更宽。
- 线是一条细线，圆角是 4px。没有阴影、渐变和循环动画，标题上面不放小标签。
- 控件放在它改变的东西旁边。明暗影响整个站点，在页脚。
- 更改页的核对项有两个来源：CHANGES.md 里“要核对：”后面的要点，和删掉、变成必填、类型变了的接口。看得出来的排在前面。两个版本在 1240 和 360 两种宽度下比。
- 组件的可调例子写在 `play.tsx`，没有写的组件在它的几种状态之间切换。
- 每个中文名字写在 `parts.ts`，新状态没有中文名时 `test/site.test.ts` 会失败。

## 标题字体

`fonts/noto-sans-sc-titles-900.woff2` 只有 `fonts/titles.txt` 里的字，所以很小。标题用了新字时 `test/site.test.ts` 会失败，把字加进 titles.txt，再用 fonttools 从 google/fonts 的 `NotoSansSC[wght].ttf` 重做：

```sh
fonttools varLib.instancer 'NotoSansSC[wght].ttf' wght=900 -o /tmp/900.ttf
pyftsubset /tmp/900.ttf --text-file=site/fonts/titles.txt --flavor=woff2 --layout-features=kern,palt --output-file=site/fonts/noto-sans-sc-titles-900.woff2
```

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

这一版另外比较了 12 个组件库的文档界面，取了三样：组件页的“复制给 AI”、左边列表里的版本标记、例子旁边直接能改的设置。
