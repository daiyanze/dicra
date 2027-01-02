/** The themes, side by side in time: the same states of the components in the theme that is chosen, how they move, and THEMES.md. */
import { PARTS } from "../examples/gallery/parts";
import { t } from "./lang";
import { Pick, Tray, type Part } from "./lib";

/** Of each part a few states, enough to see the look. */
const SHOWN: [part: string, label: string, states: string[]][] = [
  ["button", t("按钮", "Buttons"), ["kinds", "busy"]],
  ["table", t("数据表格", "Data table"), ["rows to pick, filters, chips, columns to choose"]],
  [
    "tabs",
    t("标签页", "Tabs"),
    ["one of them cannot be opened", "links to views with addresses, and a choice within one"],
  ],
  ["form", t("表单", "Form"), ["every kind of field"]],
  ["filters", t("筛选", "Filters"), ["several of a list, chosen", "days, chosen"]],
  ["cards", t("数字卡片", "Stat cards"), ["good news, with a line and a link", "up is bad news"]],
  ["charts", t("图表", "Charts"), ["areas on one another", "bars side by side"]],
  ["over", t("对话框", "Dialogs"), ["a dialog", "a question"]],
  ["page", t("字段和状态", "Facts and states"), ["the fields of one thing", "states in a word"]],
];
const MOVES = [
  [
    t("按钮", "Buttons"),
    t("按下缩到 97%，松手弹回", "Shrink to 97% when pressed and spring back"),
    "--btn-press",
  ],
  [
    t("标签页", "Tabs"),
    t("白色底滑到新选中的那一项", "The white pill slides to the one that is chosen"),
    "--tabs-pill",
  ],
  [
    t("下拉和日历", "Lists and calendars"),
    t("从按钮那一侧长出来", "Grow out from the side of the button"),
    "--ui-open",
  ],
  [t("对话框", "Dialogs"), t("从 94% 放大到位", "Grow from 94% to full size"), "--dlg-grow"],
  [
    t("开关", "Switches"),
    t("圆点滑过去，轻轻过冲", "The knob slides over, a little too far, and settles"),
    "--ui-spring",
  ],
];

export const themeParts: Part[] = [
  ...SHOWN.map(([id, label]) => ({ id: `look-${id}`, label })),
  { id: "moves", label: t("动效", "Movement") },
];
export const Themes = () => (
  <>
    <div class="lookbar">
      <Pick k="ui" label={t("主题", "Theme")} />
      <Pick k="density" label={t("疏密", "Density")} />
    </div>
    {SHOWN.map(([id, label, names]) => (
      <section class="look-sec">
        <h2 id={`look-${id}`}>{label}</h2>
        <div class="plates">
          {names.map((name) => {
            const s = PARTS.find((p) => p.id === id)!.states.find((x) => x.name === name)!;
            return (
              <div class="plate" data-wide={s.wide || names.length === 1}>
                <Tray>{s.draw()}</Tray>
              </div>
            );
          })}
        </div>
      </section>
    ))}
    <section class="look-sec">
      <h2 id="moves">{t("动效", "Movement")}</h2>
      <p>
        {t(
          "soft 会动，每一下不超过三分之一秒。quiet、ticket、newspaper 和 poster 的列表直接出现。系统里关了动画的人，看到的都是直接换过去。",
          "soft moves, never for more than a third of a second at a time. In quiet, ticket, newspaper and poster, lists are simply there. Who has turned movement off in the system sees none of it.",
        )}
      </p>
      <div class="scroll" tabindex="0" role="group" aria-label={t("动效", "Movement")}>
        <table class="list">
          <thead>
            <tr>
              <th>{t("什么", "What")}</th>
              <th>{t("怎么动", "How it moves")}</th>
              <th>{t("改它的变量", "Its variable")}</th>
            </tr>
          </thead>
          <tbody>
            {MOVES.map(([a, b, c]) => (
              <tr>
                <th scope="row">{a}</th>
                <td>{b}</td>
                <td>
                  <code>{c}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </>
);
