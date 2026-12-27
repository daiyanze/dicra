/**
 * Where a page stands and what is next to it.
 *
 *   <Breadcrumbs items={[{ label: "Orders", href: "/orders" }, { label: "December", href: "/orders?m=12" }, { label: "1042" }]} />
 *   const page = signal(1);
 *   <Pagination page={page} pages={() => Math.ceil(total.value / 20)} />           cards or a list of your own; a <DataTable> has its own
 *   <Pagination page={() => ctx.page} pages={12} href={(n) => `/news?page=${n}`} />   each page with an address
 *
 * One level up is enough for most pages: <PageHead back>. Looks: shapes/ways.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { Child } from "../jsx-runtime";
import type { Signal } from "../reactive";
import { WAY_WORDS, type WayWords } from "../words";

/** The way from the first page to this one. The last is this page, and no link. */
export const Breadcrumbs = ({
  items,
  words,
}: {
  items: readonly { label: Child; href?: string }[];
  words?: Partial<WayWords>;
}) => (
  <nav class="crumbs" aria-label={words?.way ?? WAY_WORDS.way}>
    <ol>
      {items.map((x, i) => (
        <li>
          {i === items.length - 1 ? (
            <span aria-current="page">{x.label}</span>
          ) : x.href === undefined ? (
            <span>{x.label}</span>
          ) : (
            <a href={x.href}>{x.label}</a>
          )}
        </li>
      ))}
    </ol>
  </nav>
);

/** The numbers to show: the first, the last, the one on screen and those beside it. 0 stands for a gap. As many whichever page is on, so nothing jumps. */
export function pageNumbers(now: number, pages: number, beside = 1): number[] {
  const most = 2 * beside + 5;
  if (pages <= most) return Array.from({ length: pages }, (_, i) => i + 1);
  const from = Math.max(3, Math.min(now - beside, pages - 2 * beside - 2)),
    middle = Array.from({ length: 2 * beside + 1 }, (_, i) => from + i);
  return [1, from === 3 ? 2 : 0, ...middle, middle.at(-1) === pages - 2 ? pages - 1 : 0, pages];
}

export function Pagination({
  page,
  pages,
  href,
  beside,
  words: said,
}: {
  /** The page on screen, from 1. A signal is written to as well; with href a function will do. */
  page: Signal<number> | (() => number);
  pages: number | (() => number);
  /** The address of a page: they are links then. */
  href?: (page: number) => string;
  /** How many numbers on either side of the one on screen. */
  beside?: number;
  words?: Partial<WayWords>;
}) {
  const words = { ...WAY_WORDS, ...said },
    last = () => Math.max(1, typeof pages === "function" ? pages() : pages),
    now = () => Math.max(1, Math.min(typeof page === "function" ? page() : page.value, last()));
  let nav!: HTMLElement;
  const to = (n: number, text: Child, label: string, on = false, no = false) =>
    href ? (
      <a
        href={no ? undefined : href(n)}
        aria-label={label}
        aria-current={on ? "page" : undefined}
        aria-disabled={no || undefined}
      >
        {text}
      </a>
    ) : (
      <button
        type="button"
        aria-label={label}
        aria-current={on ? "page" : undefined}
        aria-disabled={no || undefined}
        data-to={label}
        onClick={() => {
          if (no || typeof page === "function") return;
          page.value = n;
          // the numbers were drawn anew: the focus stays with the one that was pressed
          (
            nav.querySelector<HTMLElement>(`[data-to="${CSS.escape(label)}"]`) ??
            nav.querySelector<HTMLElement>("[aria-current]")
          )?.focus();
        }}
      >
        {text}
      </button>
    );
  return (
    <nav
      class="pages"
      aria-label={words.pages}
      ref={(el) => {
        nav = el;
      }}
    >
      {() => {
        const n = now(),
          of = last();
        return (
          <>
            {to(n - 1, <span aria-hidden="true">‹</span>, words.before, false, n === 1)}
            {pageNumbers(n, of, beside).map((x) =>
              x ? (
                to(x, x, words.page(x), x === n)
              ) : (
                <span class="pages-gap" aria-hidden="true">
                  …
                </span>
              ),
            )}
            <span class="pages-short" aria-hidden="true">
              {n} / {of}
            </span>
            {to(n + 1, <span aria-hidden="true">›</span>, words.after, false, n === of)}
          </>
        );
      }}
    </nav>
  );
}
