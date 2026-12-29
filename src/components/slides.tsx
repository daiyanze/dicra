/**
 * Things side by side to push through, and pictures over the whole screen.
 *
 *   <Carousel label="Photos of the shop" slides={photos.map((p) => <Ratio of={4 / 3}><img src={p.src} alt={p.alt} /></Ratio>)} />
 *   await viewImages(photos, 2);                                                         photos = [{ src, alt }], from the third on
 *
 * Nothing moves by itself. What must be seen does not stand on the third of five. Looks: shapes/slides.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { effect, onCleanup, onMount, signal, type Signal } from "../reactive";
import { stepKey } from "../ui/dom";
import { TOUCH_WORDS, type TouchWords } from "../words";
import { Button } from "./button";
import { Dialog, once } from "./dialog";

export function Carousel({
  label,
  slides,
  at = signal(0),
  part = 1,
  words: said,
}: {
  label: string;
  slides: readonly Child[];
  /** The one on show, from 0. */
  at?: Signal<number>;
  /** How much of the width one takes: 0.85 lets the next one look in. */
  part?: number;
  words?: Partial<TouchWords>;
}) {
  const words = { ...TOUCH_WORDS, ...said },
    n = slides.length;
  let row!: HTMLElement,
    timer = 0;
  // where slide i stands when it is on show; the last one may stand further left than its own place
  const place = (i: number) => {
    const s = row.children[i] as HTMLElement | undefined;
    return s ? s.offsetLeft - (row.children[0] as HTMLElement).offsetLeft : 0;
  };
  const seen = () => {
    if (n < 2 || row.scrollLeft >= row.scrollWidth - row.clientWidth - 2) return n - 1;
    const step = place(1);
    return step ? Math.min(n - 1, Math.round(row.scrollLeft / step)) : 0;
  };
  const go = (i: number) => {
    at.value = Math.max(0, Math.min(n - 1, i));
  };
  onCleanup(() => clearTimeout(timer));
  return (
    <div
      class="slides"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      style={`--slides-part:${part}`}
    >
      <div
        class="slides-row"
        tabindex="0"
        role="group"
        aria-label={label}
        ref={(el) => {
          row = el;
          onMount(() => {
            let first = true;
            effect(() => {
              const i = at.value;
              if (first ? i : seen() !== i)
                row.scrollTo({ left: place(i), behavior: first ? "instant" : "smooth" });
              first = false;
            });
            // turned on its side the phone has other widths: the same one stays
            if (typeof ResizeObserver !== "function") return;
            const o = new ResizeObserver(() =>
              row.scrollTo({ left: place(at.peek()), behavior: "instant" }),
            );
            o.observe(row);
            onCleanup(() => o.disconnect());
          });
        }}
        onScroll={() => {
          clearTimeout(timer);
          timer = window.setTimeout(() => {
            if (seen() !== at.peek()) at.value = seen();
          }, 90);
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const i =
            { ArrowRight: at.peek() + 1, ArrowLeft: at.peek() - 1 }[e.key] ??
            (e.key.startsWith("Arrow") ? null : stepKey(e.key, at.peek(), n));
          if (i === null) return;
          e.preventDefault();
          go(i);
        }}
      >
        {slides.map((s, i) => (
          <div role="group" aria-roledescription="slide" aria-label={words.slide(i + 1, n)}>
            {s}
          </div>
        ))}
      </div>
      {n > 1 && (
        <div class="slides-foot">
          <Button
            kind="quiet"
            label={words.before}
            icon={<i class="slides-arrow" data-back />}
            disabled={() => at.value <= 0}
            onClick={() => go(at.peek() - 1)}
          />
          <span class="slides-dots" aria-hidden="true">
            {slides.length < 9
              ? slides.map((_, i) => <i data-on={() => at.value === i} />)
              : () => `${at.value + 1} / ${n}`}
          </span>
          <Button
            kind="quiet"
            label={words.next}
            icon={<i class="slides-arrow" />}
            disabled={() => at.value >= n - 1}
            onClick={() => go(at.peek() + 1)}
          />
          <span class="ui-sr" role="status">
            {() => words.slide(at.value + 1, n)}
          </span>
        </div>
      )}
    </div>
  );
}

export interface ViewImage {
  src: string;
  /** What is on it. */
  alt: string;
}
/** One picture that two fingers, a double press or the wheel with Ctrl make larger, and that is moved about then. */
function Zoom({ src, alt, down }: ViewImage & { down: () => void }) {
  let img!: HTMLImageElement,
    box!: HTMLElement,
    scale = 1,
    x = 0,
    y = 0;
  const set = (s: number, px = 0, py = 0) => {
    s = Math.max(1, Math.min(5, s));
    // the point under the fingers stays there
    x = px - ((px - x) * s) / scale;
    y = py - ((py - y) * s) / scale;
    scale = s;
    place();
  };
  const place = () => {
    const mx = Math.max(0, (img.offsetWidth * scale - box.clientWidth) / 2),
      my = Math.max(0, (img.offsetHeight * scale - box.clientHeight) / 2);
    x = Math.max(-mx, Math.min(mx, x));
    y = Math.max(-my, Math.min(my, y));
    img.style.transform = scale > 1 ? `translate(${x}px,${y}px) scale(${scale})` : "";
    // larger than the screen its fingers move it, not the row of pictures
    box.toggleAttribute("data-large", scale > 1);
  };
  /** From the middle of the box. */
  const from = (cx: number, cy: number) => {
    const r = box.getBoundingClientRect();
    return [cx - r.left - r.width / 2, cy - r.top - r.height / 2] as const;
  };
  const fingers = new Map<number, { x: number; y: number }>();
  let gap = 0,
    tapped = 0,
    moved = 0,
    pulled = 0;
  const span = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    img.style.translate = "";
    if (fingers.size) return;
    if (e.type === "pointerup" && pulled > 110) return down();
    if (e.type !== "pointerup" || moved > 8) return;
    if (e.timeStamp - tapped < 320) {
      set(scale > 1 ? 1 : 2.5, ...from(e.clientX, e.clientY));
      tapped = 0;
    } else tapped = e.timeStamp;
  };
  return (
    <div
      class="viewer-one"
      ref={(el) => {
        box = el;
        el.addEventListener(
          "wheel",
          (e) => {
            if (!e.ctrlKey) return;
            e.preventDefault();
            set(scale * Math.exp(-e.deltaY / 100), ...from(e.clientX, e.clientY));
          },
          { passive: false },
        );
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        if (!fingers.size) moved = pulled = 0;
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size === 2) {
          gap = span().d;
          moved = 99;
        }
        if (scale > 1) e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const f = fingers.get(e.pointerId);
        if (!f) return;
        const dx = e.clientX - f.x,
          dy = e.clientY - f.y;
        moved += Math.abs(dx) + Math.abs(dy);
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size === 2) {
          const s = span();
          if (gap) set((scale * s.d) / gap, ...from(s.x, s.y));
          gap = s.d;
          pulled = 0;
        } else if (scale > 1) {
          x += dx;
          y += dy;
          place();
        } else if (fingers.size === 1 && e.pointerType === "touch") {
          // pulled down it goes away
          pulled += dy;
          img.style.translate = `0 ${Math.max(0, pulled)}px`;
        }
      }}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <img
        src={src}
        alt={alt}
        draggable="false"
        ref={(el) => {
          img = el;
        }}
      />
    </div>
  );
}
/** Pictures over the whole screen, the one numbered at first. Ends when they are closed. */
export const viewImages = (
  images: readonly ViewImage[],
  at = 0,
  said?: Partial<TouchWords>,
): Promise<void> =>
  once<void>(undefined, (open, done) => {
    const words = { ...TOUCH_WORDS, ...said };
    return (
      <Dialog open={open} side="full" title={words.pictures}>
        {() => (
          <div class="viewer">
            <Carousel
              label={words.pictures}
              at={signal(at)}
              words={words}
              slides={images.map((i) => <Zoom {...i} down={() => done()} />)}
            />
          </div>
        )}
      </Dialog>
    );
  });
