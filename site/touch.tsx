/** Shows what a change touched: the elements the browser was really told to change, counted with a MutationObserver, each lit for a moment. */
import { onCleanup, onMount, signal, type Child } from "dicranum";
import { t, zh } from "./lang";

export function Touched({
  children,
  note = true,
  label,
}: {
  children: Child;
  note?: boolean;
  label?: string;
}) {
  const last = signal<{ n: number; all: number } | null>(null),
    on = signal(true);
  let area!: HTMLElement,
    glass!: HTMLElement,
    watch: MutationObserver | undefined,
    hit = new Set<Element>(),
    roots = new Set<Element>(),
    timer = 0,
    used = -1e9;
  const flush = () => {
    timer = 0;
    const live = [...hit].filter((e) => area.contains(e)),
      at = area.getBoundingClientRect();
    if (!live.length) return;
    last.value = { n: live.length, all: area.querySelectorAll("*").length };
    if (on.peek())
      for (const e of [...roots].filter((x) => area.contains(x)).slice(0, 160)) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < at.top || r.top > at.bottom) continue;
        const box = document.createElement("i");
        box.style.cssText = `left:${r.left - at.left - 2}px;top:${r.top - at.top - 2}px;width:${r.width + 4}px;height:${r.height + 4}px`;
        box.addEventListener("animationend", () => box.remove());
        glass.append(box);
      }
    hit = new Set();
    roots = new Set();
  };
  onMount(() => {
    watch = new MutationObserver((list) => {
      if (performance.now() - used > 2500) return;
      for (const m of list) {
        if (m.type === "childList") {
          m.addedNodes.forEach((n) => {
            if (n instanceof Element) {
              roots.add(n);
              hit.add(n);
              n.querySelectorAll("*").forEach((x) => hit.add(x));
            } else {
              roots.add(m.target as Element);
              hit.add(m.target as Element);
            }
          });
          if (!m.addedNodes.length) {
            hit.add(m.target as Element);
          }
        } else {
          const e = (
            m.type === "characterData" ? m.target.parentElement : m.target
          ) as Element | null;
          if (e) {
            hit.add(e);
            roots.add(e);
          }
        }
      }
      if (hit.size && !timer) timer = window.setTimeout(flush, 60);
    });
    // only what somebody did here counts
    for (const t of ["pointerdown", "click", "keydown", "input"])
      area.addEventListener(
        t,
        () => {
          used = performance.now();
        },
        true,
      );
    watch.observe(area, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  onCleanup(() => watch?.disconnect());
  return (
    <div class="touched">
      <div class="touched-area">
        <div
          ref={(el) => {
            area = el;
          }}
        >
          {children}
        </div>
        <div
          class="touched-glass"
          aria-hidden="true"
          ref={(el) => {
            glass = el;
          }}
        />
      </div>
      {note && (
        <div class="touched-note">
          <p role="status">
            {() => {
              const l = last.value;
              if (!l)
                return (
                  label ??
                  t("点一下，看哪些元素被动过。", "Press something to see which elements change.")
                );
              return zh ? (
                <>
                  刚才那一下动了 <b>{l.n}</b> 个元素，这一块共 {l.all} 个。没动的原样留着。
                </>
              ) : (
                <>
                  That changed <b>{l.n}</b> of the {l.all} elements here. The others were left
                  alone.
                </>
              );
            }}
          </p>
          <label class="sw">
            <input
              type="checkbox"
              role="switch"
              checked
              onChange={(e) => {
                on.value = e.currentTarget.checked;
              }}
            />
            <span>{t("标出动过的地方", "Show what changed")}</span>
          </label>
        </div>
      )}
    </div>
  );
}
