/** The themes, side by side in time: the same states of the components in the theme that is chosen, how they move, and THEMES.md. */
import { PARTS } from "../examples/gallery/parts";
import { Pick, Tray, type Part } from "./lib";
import { PART_PAGES } from "./parts";

/** Of each part a few states, enough to see the look. */
const SHOWN: Record<string, string[]> = {
  button: ["kinds", "busy"],
  table: ["rows to pick, filters, chips, columns to choose"],
  tabs: ["one of them cannot be opened", "links to views with addresses, and a choice within one"],
  form: ["every kind of field"],
  filters: ["several of a list, chosen", "days, chosen"],
  cards: ["good news, with a line and a link", "up is bad news"],
  charts: ["areas on one another", "bars side by side"],
  over: ["a dialog", "a question"],
  page: ["the fields of one thing", "states in a word"],
};
const MOVES = [
  ["按钮", "按下缩到 97%，松手弹回", "--btn-press"],
  ["标签页", "白色底滑到新选中的那一项", "--tabs-pill"],
  ["下拉和日历", "从按钮那一侧长出来", "--ui-open"],
  ["对话框", "从 94% 放大到位", "--dlg-grow"],
  ["开关", "圆点滑过去，轻轻过冲", "--ui-spring"],
];
const titleOf = (id: string) => PART_PAGES.find((p) => p.id === id)!.title;

export const themeParts: Part[] = [
  ...Object.keys(SHOWN).map((id) => ({ id: `look-${id}`, label: titleOf(id) })),
  { id: "moves", label: "动效" },
];
export const Themes = () => (
  <>
    <div class="lookbar">
      <Pick k="ui" label="主题" />
      <Pick k="density" label="疏密" />
    </div>
    {Object.entries(SHOWN).map(([id, names]) => (
      <section class="look-sec">
        <h2 id={`look-${id}`}>{titleOf(id)}</h2>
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
      <h2 id="moves">动效</h2>
      <p>
        soft 会动，每一下不超过三分之一秒。quiet 和 ticket
        的列表直接出现。系统里关了动画的人，看到的都是直接换过去。
      </p>
      <div class="scroll" tabindex="0" role="group" aria-label="动效">
        <table class="list">
          <thead>
            <tr>
              <th>什么</th>
              <th>怎么动</th>
              <th>改它的变量</th>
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
