/** The gallery in a frame that test/chrome.ts serves: every state is drawn in every look, what can be pressed or filled in has a name, and the variables change at once. */
import { expect, test } from "bun:test";

test("examples/gallery: every part draws, has names and ids of its own, and follows the theme", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/?app=gallery";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!,
    all = <E extends HTMLElement = HTMLElement>(s: string) => [...doc().querySelectorAll<E>(s)];
  const until = async (what: string, ok: () => unknown) => {
    for (let i = 0; i < 250; i++) {
      try {
        if (ok()) return;
      } catch {
        /* not drawn yet */
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`waited 5 seconds: ${what}`);
  };
  await until("the parts", () => all(".state").length > 40 && all(".tbl tbody th").length > 10);
  await until("the form that fails its check", () => all("[aria-invalid=true]").length === 1);
  const errors: string[] = [];
  frame.contentWindow!.addEventListener("error", (e) => errors.push(e.message));

  const text = (id: string) => doc().getElementById(id)?.textContent ?? "";
  const named = (e: HTMLElement) =>
    e.getAttribute("aria-label") ||
    e.textContent!.trim() ||
    [...((e as HTMLInputElement).labels ?? [])].map((l) => l.textContent).join("") ||
    (e.getAttribute("aria-labelledby") ?? "").split(" ").map(text).join("");
  const ids = all("[id]").map((e) => e.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  expect(
    all("main :is(button,a[href],input,select,textarea,[role=combobox],[role=listbox])")
      .filter((e) => !named(e))
      .map((e) => e.outerHTML.slice(0, 90)),
  ).toEqual([]);

  const root = doc().documentElement,
    Ev = (frame.contentWindow as unknown as typeof globalThis).Event,
    main = all(".state .btn[data-kind=main]")[0],
    css = () => frame.contentWindow!.getComputedStyle(main);
  const set = (name: string, v: string, type: string) => {
    const f = all<HTMLInputElement>(`[name="${name}"]`)[0];
    f.value = v;
    f.dispatchEvent(new Ev(type, { bubbles: true }));
  };
  const looks = new Set<string>();
  for (const ui of ["soft", "quiet", "ticket", "newspaper", "poster", "moss"])
    for (const theme of ["light", "dark"]) {
      set("ui", ui, "change");
      set("theme", theme, "change");
      await until(`${ui}, ${theme}`, () => root.dataset.ui === ui && root.dataset.theme === theme);
      await new Promise((r) => setTimeout(r, 200));
      looks.add(
        css().backgroundColor +
          css().fontFamily +
          frame.contentWindow!.getComputedStyle(doc().body).backgroundColor,
      );
      // nothing is wider than its place, in the page or in the list of links
      expect(
        all(".state,.shell-side")
          .filter((s) => s.scrollWidth > s.clientWidth + 1)
          .map((s) => {
            const edge = s.getBoundingClientRect().right + 1,
              wide = [...s.querySelectorAll("*")].filter(
                (e) => e.getBoundingClientRect().right > edge,
              );
            return `${ui}: ${s.querySelector("figcaption")?.textContent ?? s.className}, ${s.scrollWidth} in ${s.clientWidth}: ${wide.map((e) => `${e.tagName} ${e.className} ${e.getBoundingClientRect().right - edge + 1}`).join(", ")}`;
          }),
      ).toEqual([]);
    }
  expect(looks.size).toBe(12);
  expect(all(".state .btn[data-kind=main]")[0] === main).toBe(true);
  set("--ui-r-md", "3", "input");
  await until("the corners", () => css().borderTopLeftRadius === "3px");
  set("--ui-accent", "#ffee00", "input");
  await until(
    "the colour, and black on a light one",
    () => css().backgroundColor === "rgb(255, 238, 0)" && css().color === "rgb(0, 0, 0)",
  );
  all("button")
    .find((b) => b.textContent === "Back to the theme")!
    .click();
  await until(
    "the theme's own again",
    () => css().borderTopLeftRadius !== "3px" && !root.getAttribute("style"),
  );

  for (const a of all<HTMLAnchorElement>(".shell-side nav a")) {
    a.click();
    await until(
      a.textContent!,
      () =>
        a.getAttribute("aria-current") === "page" &&
        all(".state").length > 0 &&
        (a.textContent === "All of them" ||
          doc().querySelector("h1")!.textContent === a.textContent),
    );
  }
  expect(errors).toEqual([]);
  // the choices are kept in the store: the next test starts without them
  for (const k of ["ui", "theme", "density"]) localStorage.removeItem(k);
  frame.remove();
});
