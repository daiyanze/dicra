/** Sets: the pages of one kind of product that go together, with the parts they are made of. examples/sets/<id>, tried here in a frame, with its code. The frame is written once by the build, at ../sets/<id>/. */
import { effect, onCleanup, onMount, signal } from "dicranum";
import { t, zh } from "./lang";
import { Code, ForAI, Head, kb, Seg, Tray } from "./lib";
import type { SiteData } from "./model";
import { PART_PAGES } from "./parts";

/** The pages of the set: what the frame opens, its name, and the file it is in. */
export const GAME_PAGES: [page: string, name: string, file: string][] = [
  ["start", t("开始", "Start"), "start"],
  ["settings", t("设置", "Settings"), "settings"],
  ["rules", t("规则", "Rules"), "rules"],
  ["controls", t("操作", "Controls"), "controls"],
  ["pause", t("暂停", "Pause"), "pause"],
  ["confirm", t("确认", "Question"), "confirm"],
  ["end", t("结束", "End"), "end"],
  ["rooms", t("房间列表", "Rooms"), "rooms"],
  ["code", t("房间码", "Room code"), "rooms"],
  ["room", t("房间里", "In a room"), "rooms"],
];
/** Those to copy first: what each of the others is given. */
export const GAME_FILES: [file: string, says: string][] = [
  ["start", t("开始：角色、地图、对局", "Start: character, map, match")],
  ["settings", t("设置", "Settings")],
  ["rules", t("规则", "Rules")],
  ["controls", t("操作和改键", "Controls, and keys to change")],
  ["pause", t("暂停", "Pause")],
  ["confirm", t("确认弹窗", "Question before leaving")],
  ["end", t("结束", "End")],
  ["rooms", t("多人房间：列表、房间码、房间", "Rooms: the list, the code, the room")],
  ["input", t("用 syndroo 读键盘和手柄", "Keys and gamepad, read by syndroo")],
];
const SIZES = {
  wide: [1280, 720],
  lying: [844, 390],
  upright: [390, 740],
} as const;
type Size = keyof typeof SIZES;
const PARTS_OF = PART_PAGES.filter((p) => p.part === "game");
const TITLE = t("游戏菜单", "Menus of a game"),
  ABOUT = t(
    "从开始到结束的八个整页，键盘、手柄和手指都能用，带中英法德葡五种语言。零件可以单独拿，没用到的不会打包。",
    "Eight whole pages from the start to the end, for a keyboard, a gamepad and a finger, in five languages. The parts can be used alone, and what is not used is not bundled.",
  );

interface Shown {
  page: string;
  lang: string;
  hands: string;
  ground: string;
}
/** framed: it waits for the reader to press it, or it would take the focus from the page around it. */
const addressOf = (s: Shown, alone?: boolean) =>
  `../sets/game/index.html?${new URLSearchParams({ ...s, ...(alone ? {} : { framed: "1" }) }).toString()}`;

/** The pages at the size of that screen, drawn smaller where there is no room. */
function Frame({ shown, size, still }: { shown: () => Shown; size: () => Size; still?: boolean }) {
  return (
    <div
      class="s-frame"
      data-size={size}
      ref={(el) => {
        const fit = () => {
          const [w, h] = SIZES[size()],
            k = Math.min(1, el.clientWidth / w);
          el.style.setProperty("--s-w", `${w}px`);
          el.style.setProperty("--s-h", `${h}px`);
          el.style.setProperty("--s-k", String(k));
        };
        onMount(() => {
          effect(fit);
          const see = new ResizeObserver(fit);
          see.observe(el);
          onCleanup(() => see.disconnect());
        });
      }}
    >
      <iframe
        src={() => addressOf(shown())}
        title={TITLE}
        loading="lazy"
        tabindex={still ? -1 : undefined}
      />
    </div>
  );
}

export const Sets = () => (
  <div class="w d-one b-all">
    <Head title={t("成套组件", "Sets")}>
      {t(
        "为一类产品做的整页和零件，放在一起就是一套。每个整页是一个文件，复制进项目就能用。",
        "Whole pages and parts made for one kind of product, to be used together. Each page is one file to copy into your project.",
      )}
    </Head>
    <ul class="s-list">
      <li>
        <Tray
          bare
          foot={
            <div class="s-foot">
              <p class="tile-name">
                <a href="/sets/game">{TITLE}</a>
              </p>
              <p>{ABOUT}</p>
            </div>
          }
        >
          <div aria-hidden="true" inert>
            <Frame
              still
              shown={() => ({
                page: "start",
                lang: zh ? "zh" : "en",
                hands: "keys",
                ground: "dark",
              })}
              size={() => "wide"}
            />
          </div>
        </Tray>
      </li>
    </ul>
  </div>
);

const SETUP = `import "dicranum/shapes/base.css";
import "dicranum/shapes/game.css"; // ${t("all.css 里没有它", "all.css does not have it")}
import "dicranum/themes/poster.css"; // <html data-ui="poster">
import { render, signal } from "dicranum";
import { createGameMenu } from "dicranum/game";
import { Controls } from "syndroo";
import { handsOf } from "./input";
import Pause from "./pause";

const controls = new Controls(actions, { on: () => playing });
const menu = createGameMenu({
  input: handsOf(controls),
  // ${t("名字随便起，零件用 hot 说自己是哪一个", "the names are yours: a part says which is its own with hot")}
  binds: {
    back: { key: "Escape", pad: "east" },
    anew: { key: "KeyR", pad: "west" },
    other: { key: "KeyT", pad: "l2" },
    settings: { key: "KeyU", pad: "view" },
    rules: { key: "KeyI" },
    controls: { key: "KeyO", pad: "north" },
    press: { key: ["Enter", "Space"], pad: "south" },
  },
});

const paused = signal(false);
// ${t("一个盖在画面上的 <div>，position: fixed; inset: 0", "a <div> over the picture of the game, position: fixed; inset: 0")}
render(document.querySelector("#menus"), () => () => paused.value && <Pause menu={menu} lang="${zh ? "zh" : "en"}" onResume={...} />);

function frame(dt) {
  controls.read();
  menu.read(dt); // ${t("没有菜单打开时什么都不做", "does nothing while no menu is open")}
  // ...
}`;
const LOOK = `:root {
  --gm-ground: #141c2e; /* ${t("底色", "the ground")} */
  --gm-go: #f0812a;     /* ${t("主按钮", "the main button")} */
  --gm-go-ink: #1d0f22;
  --gm-on: #ffd23f;     /* ${t("选中的", "what is chosen")} */
  --gm-on-ink: #1d0f22;
  --gm-r: 9px;
  --gm-font: "Smiley Sans", sans-serif;
  --gm-art: url("/menu.webp"); /* ${t("垫在下面的小图，先模糊好再给", "a small picture under it, blurred beforehand")} */
}`;

export function GameSet({ d }: { d: SiteData }) {
  const phone = matchMedia("(max-width: 640px)").matches,
    shown = signal<Shown>({
      page: "start",
      lang: zh ? "zh" : "en",
      hands: phone ? "touch" : "keys",
      ground: "dark",
    }),
    size = signal<Size>(phone ? "upright" : "wide"),
    file = signal("start");
  const set = (v: Partial<Shown>) => {
    shown.value = { ...shown.peek(), ...v };
  };
  const files = d.sets.game;
  const knob = (
    label: string,
    k: keyof Shown,
    of: readonly (readonly [value: string, label: string])[],
  ) => (
    <div class="knob">
      <span>{label}</span>
      <Seg label={label} value={() => shown.value[k]} of={of} set={(v) => set({ [k]: v })} />
    </div>
  );
  const forAI = () =>
    `# ${TITLE}\n\n${ABOUT}\n\n${t("规则在", "The rules:")} ${d.repo}/blob/main/agents/game.md\n\n\`\`\`tsx\n${SETUP}\n\`\`\`\n\n${GAME_FILES.map(([f]) => `## ${f}.ts${f === "input" ? "" : "x"}\n\n\`\`\`tsx\n${files[f]}\n\`\`\``).join("\n\n")}\n`;
  return (
    <div class="w d-one b-one">
      <Head title={TITLE} back={{ href: "/sets", label: t("全部成套组件", "All sets") }}>
        {ABOUT}
      </Head>
      <ForAI text={forAI} />
      <section aria-label={t("预览", "Preview")}>
        <Tray
          bare
          class="b-tray"
          foot={
            <p class="b-try">
              {t(
                "先点一下菜单，再用方向键、回车和按钮上写的键走一遍，接上手柄也行。按“开打”后点画面就暂停。",
                "Press the menu once, then go through it with the arrows, Enter and the keys written on the buttons, or connect a gamepad. After Play, press the picture to pause.",
              )}{" "}
              <a href={() => addressOf(shown.value, true)} target="_blank" rel="noopener">
                {t("单独打开", "Open it alone")}
              </a>
            </p>
          }
        >
          <div class="knobs">
            {knob(
              t("页面", "Page"),
              "page",
              GAME_PAGES.map(([id, name]) => [id, name]),
            )}
            {knob(t("玩家用的", "Played with"), "hands", [
              ["keys", t("键盘", "Keyboard")],
              ["pad", "Xbox"],
              ["ps", "PlayStation"],
              ["touch", t("触屏", "Touch")],
            ])}
            <div class="knob">
              <span>{t("屏幕", "Screen")}</span>
              <Seg
                label={t("屏幕", "Screen")}
                value={() => size.value}
                of={[
                  ["wide", t("电脑", "Computer")],
                  ["lying", t("手机横屏", "Phone, lying")],
                  ["upright", t("手机竖屏", "Phone, upright")],
                ]}
                set={(v) => {
                  size.value = v as Size;
                  if (v !== "wide") set({ hands: "touch" });
                  else if (shown.peek().hands === "touch") set({ hands: "keys" });
                }}
              />
            </div>
            {knob(t("语言", "Language"), "lang", [
              ["zh", "中文"],
              ["en", "English"],
              ["fr", "Français"],
              ["de", "Deutsch"],
              ["pt", "Português"],
            ])}
            {knob(t("底色", "Ground"), "ground", [
              ["dark", t("深", "Dark")],
              ["light", t("浅", "Light")],
            ])}
          </div>
          <Frame shown={() => shown.value} size={() => size.value} />
        </Tray>
      </section>

      <h2 id="start">{t("接到游戏里", "Put it into a game")}</h2>
      <p>
        {t(
          "键位由游戏给，零件里没有写死任何一个。手柄由 syndroo 读，中间只有 input.ts 这一小段；用别的库，照着写那七个回答就行。",
          "The game says which keys: none is written in the parts. syndroo reads the gamepad, and input.ts is all there is between. With another library, write the same seven answers.",
        )}
      </p>
      <Tray bare class="use">
        <Code>{SETUP}</Code>
      </Tray>

      <h2 id="code">{t("代码", "Code")}</h2>
      <p>
        {t(
          "每个整页一个文件，五种语言的字都在里面。要保存的东西和按下去之后做什么，由你从参数里给。",
          "One file for each page, with its words in five languages. What is kept and what a press does come from you, as props.",
        )}
      </p>
      <Tray bare class="b-code">
        <div class="knobs">
          <label class="s-file">
            <span>{t("文件", "File")}</span>
            <select
              onChange={(e) => {
                file.value = e.currentTarget.value;
              }}
            >
              {GAME_FILES.map(([f, says]) => (
                <option value={f}>{says}</option>
              ))}
            </select>
          </label>
        </div>
        {() => <Code>{files[file.value]}</Code>}
      </Tray>

      <h2 id="look">{t("换成你的样子", "Make it look like your game")}</h2>
      <p>
        {t(
          "颜色、字体、间距和圆角都是变量。不写就跟着主题走；poster 主题给了现在这一套深底金色。下面几个最常改，全部的在",
          "Colours, type, spacing and corners are variables. Left out, they follow the theme; poster has the dark and gold you see here. These are changed most often. All of them:",
        )}
        <a href="/game-screen">{t("游戏画面", "Game screen")}</a>
        {t("。", ".")}
      </p>
      <Tray bare class="use">
        <Code>{LOOK}</Code>
      </Tray>

      <h2 id="parts">{t("零件", "Parts")}</h2>
      <p>
        {t(
          `全部零件压缩后 ${kb(d.sizes["the menus of a game"] ?? 0)}，样式 ${kb(d.sizes["shapes/game.css"] ?? 0)}，只打包用到的。`,
          `All of them come to ${kb(d.sizes["the menus of a game"] ?? 0)} gzipped, the styles to ${kb(d.sizes["shapes/game.css"] ?? 0)}. Only what you use is bundled.`,
        )}
      </p>
      <dl class="s-parts">
        {PARTS_OF.map((p) => (
          <>
            <dt>
              <a href={`/${p.id}`}>{p.title}</a>
            </dt>
            <dd>{p.about}</dd>
          </>
        ))}
      </dl>
    </div>
  );
}
