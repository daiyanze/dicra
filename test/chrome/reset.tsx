/**
 * dicranum beside Tailwind CSS, or another page that resets every element: in the gallery nothing of dicranum's changes its place or size. The rules are those of Tailwind's
 * preflight.css that move something (tailwindcss 4.3.5, MIT), in a layer as there.
 */
import { expect, test } from "bun:test";

const RESET = `@layer base {
  *, ::after, ::before, ::backdrop, ::file-selector-button { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
  h1, h2, h3, h4, h5, h6 { font-size: inherit; font-weight: inherit; }
  a { color: inherit; text-decoration: inherit; }
  b, strong { font-weight: bolder; }
  code, kbd, samp, pre { font-size: 1em; }
  small { font-size: 80%; }
  table { text-indent: 0; border-color: inherit; border-collapse: collapse; }
  summary { display: list-item; }
  ol, ul, menu { list-style: none; }
  img, svg, video, canvas, audio, iframe, embed, object { display: block; vertical-align: middle; }
  img, video { max-width: 100%; height: auto; }
  button, input, select, optgroup, textarea, ::file-selector-button { font: inherit; letter-spacing: inherit; color: inherit; border-radius: 0; background-color: transparent; opacity: 1; }
  textarea { resize: vertical; }
  button, input:where([type="button"], [type="reset"], [type="submit"]), ::file-selector-button { appearance: button; }
  [hidden]:where(:not([hidden="until-found"])) { display: none !important; }
}`;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** The gallery, with the rules or without: where each element of each state is, and of what its buttons open. */
async function look(rules: string) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/?app=gallery";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!,
    all = (s: string, box: ParentNode = doc()) => [...box.querySelectorAll<HTMLElement>(s)];
  for (let i = 0; i < 250 && !(doc() && all(".state").length > 40); i++) await wait(20);
  const style = doc().createElement("style");
  // the gallery's own paragraphs and boxes stand still, so that what moves is dicranum's
  style.textContent = `${rules}
    *, ::before, ::after { animation: none !important; transition: none !important }
    .state p { margin: 0 !important } .state > div[style*=border] { box-sizing: border-box !important }`;
  doc().head.append(style);
  await wait(400);
  const places = (box: HTMLElement, at: { left: number; top: number }) =>
    [box, ...all("[class]", box)]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return {
          name: `${e.tagName} ${e.getAttribute("class")}`,
          at: [r.left - at.left, r.top - at.top, r.width, r.height],
        };
      });
  const out = new Map<string, ReturnType<typeof places>>(),
    open = "dialog[open], [popover]:popover-open:not(.toasts)";
  for (const s of all(".state"))
    out.set(
      `${s.closest(".part")!.id}: ${s.querySelector("figcaption")!.textContent}`,
      places(s, s.getBoundingClientRect()),
    );
  const buttons = all(
    ".state .sel button, .state .fld-btn, .state .selbtn, .state [aria-haspopup], #over .state .btn, #sheet .state .btn",
  ).filter((b) => !b.closest("[role=menu], [popover], dialog"));
  let n = 0;
  for (const b of buttons) {
    b.scrollIntoView({ block: "center", behavior: "instant" });
    await wait(20);
    b.click();
    await wait(60);
    out.set(
      `opened ${++n}, ${b.textContent}`,
      // from its button, or in the middle of the window
      all(open).flatMap((e) =>
        places(e, e.matches("dialog") ? { left: 0, top: 0 } : b.getBoundingClientRect()),
      ),
    );
    for (let i = 0; i < 3 && all(open).length; i++) {
      for (const d of all("dialog[open]"))
        d.dispatchEvent(new Event("cancel", { cancelable: true }));
      for (const p of all("[popover]:popover-open")) p.hidePopover();
      await wait(20);
    }
  }
  frame.remove();
  return out;
}

test("a reset such as Tailwind's moves nothing: every part, and what opens over the page", async () => {
  const before = await look(""),
    after = await look(RESET),
    moved: string[] = [];
  let shown = 0;
  for (const [where, was] of before) {
    const now = after.get(where)!;
    if (where.startsWith("opened") && was.length) shown++;
    if (was.length !== now.length) moved.push(`${where}: ${was.length} parts, then ${now.length}`);
    was.forEach((w, i) => {
      if (now[i] && w.at.some((v, k) => Math.abs(v - now[i].at[k]) > 2))
        moved.push(
          `${where}, ${w.name}: ${w.at.map(Math.round)}, then ${now[i].at.map(Math.round)}`,
        );
    });
  }
  expect(moved.slice(0, 12)).toEqual([]);
  expect(shown > 10 ? "some" : `${shown} opened`).toBe("some");
});
