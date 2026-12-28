/** What the DOM tests use of bun:test, in a browser (../chrome.ts). Only that: an unknown matcher is an error. */
type Fn = () => unknown;
declare const tell: (msg: string) => void;
const tests: { file: string; name: string; fn: Fn }[] = [],
  after: Fn[] = [];
let current = "";
export const file = (f: string) => {
  current = f;
};
export const test = (name: string, fn: Fn) => {
  tests.push({ file: current, name, fn });
};
export const afterAll = (fn: Fn) => {
  after.push(fn);
};
export const GlobalRegistrator = { register() {}, async unregister() {} };

let calls = 0;
const waits = new Map<number, (err: string | null) => void>();
(globalThis as unknown as { answer: unknown }).answer = (id: number, err: string | null) => {
  waits.get(id)?.(err);
  waits.delete(id);
};
/** Ask Chrome itself: Input.dispatchKeyEvent, Input.imeSetComposition ... */
export const chrome = (method: string, params: object = {}) =>
  new Promise<void>((ok, no) => {
    waits.set(++calls, (err) => (err ? no(new Error(`${method}: ${err}`)) : ok()));
    tell(JSON.stringify({ call: calls, method, params }));
  });

/** Whether a finger scrolls: a WebDriver's does not (../pages.ts says so). */
export const scrolls = !(globalThis as unknown as { still?: boolean }).still;

const show = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
};
function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    !a ||
    !b ||
    a instanceof Node ||
    b instanceof Node
  )
    return false;
  const x = Object.keys(a),
    y = Object.keys(b);
  return (
    Array.isArray(a) === Array.isArray(b) &&
    x.length === y.length &&
    x.every((k) => equal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}
export function expect(got: unknown) {
  const must = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`expected ${show(got)} ${what}`);
  };
  return {
    toBe: (v: unknown) => must(Object.is(got, v), `to be ${show(v)}`),
    toEqual: (v: unknown) => must(equal(got, v), `to equal ${show(v)}`),
    toContain: (v: string) => must(String(got).includes(v), `to contain ${show(v)}`),
    toThrow: (v: string) => {
      let err: unknown;
      try {
        (got as Fn)();
      } catch (e) {
        err = e;
      }
      must(err instanceof Error && err.message.includes(v), `to throw ${show(v)}, got ${err}`);
    },
  };
}

/** What the page was last told, for a test that fails in a browser that is not at hand. */
const seen: string[] = [];
for (const type of ["keydown", "keyup", "pointerdown", "click", "focusin", "scroll", "blur"])
  window.addEventListener(
    type,
    (e) => {
      const t = e.target as Element,
        k = (e as KeyboardEvent).key;
      seen.push(
        `${Math.round(e.timeStamp)} ${type}${k ? ` ${k === " " ? "Space" : k}` : ""} ${t.nodeName?.toLowerCase() ?? "window"}${t.id ? `#${t.id}` : ""}${e.defaultPrevented ? " (prevented)" : ""}`,
      );
    },
    true,
  );

export async function start() {
  let bad = 0,
    out = 0;
  const took: [ms: number, name: string][] = [];
  for (const t of tests) {
    document.body.replaceChildren();
    seen.length = 0;
    const began = performance.now(),
      // when the whole run gets no answer, this says where it stands
      late = setTimeout(() => tell(JSON.stringify({ say: `(still running) ${t.name}` })), 30_000);
    try {
      await t.fn();
    } catch (e) {
      // no input method can be driven there: said, not passed over
      if (String(e).includes("not in WebDriver")) {
        out++;
        tell(JSON.stringify({ say: `(left out) ${t.file}: ${t.name}\n  ${(e as Error).message}` }));
        continue;
      }
      bad++;
      tell(
        JSON.stringify({
          say: `(fail) ${t.file}: ${t.name}\n  ${e}\n  ${(e as Error).stack ?? ""}\n  at ${Math.round(performance.now())}, focus ${document.hasFocus()}, seen: ${seen.slice(-14).join("; ")}`,
        }),
      );
    } finally {
      clearTimeout(late);
      took.push([performance.now() - began, t.name]);
    }
  }
  took.sort((a, b) => b[0] - a[0]);
  tell(
    JSON.stringify({
      say: `slowest: ${took
        .slice(0, 5)
        .map(([ms, name]) => `${(ms / 1000).toFixed(1)} s ${name.slice(0, 60)}`)
        .join("; ")}`,
    }),
  );
  for (const f of after) await f();
  tell(
    JSON.stringify({
      say: `${navigator.userAgent.match(/(Chrome|Firefox|Version)\/[\d.]+/)?.[0].replace("Version", "Safari")}: ${tests.length - bad - out} pass, ${bad} fail${out ? `, ${out} left out` : ""}`,
    }),
  );
  tell(JSON.stringify({ end: bad }));
}
