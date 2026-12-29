/** What the pages of every framework share: a long talk, the words that come, and the clock. run.ts opens them. */
export interface Turn {
  id: number;
  from: "user" | "assistant";
  text: string;
  live: boolean;
}
/** Puts the talk into el. set gives it other turns, stop takes it away. */
export type Mount = (
  el: Element,
  turns: readonly Turn[],
) => { set: (turns: readonly Turn[]) => void; stop: () => void };

const ANSWER = `**7 orders** are late, worth $687.90 together. Three go to *Porto*, so it may be one carrier.

- Mio Jansen has waited for 9 days
- Omar Diaz has waited for 7 days

| Order | Days |
|---|---:|
| 1041 | 9 |
| 1036 | 7 |

\`\`\`sql
select * from orders where sent is null
\`\`\`

The two oldest have waited a week or more. I can write to both of them, if you want.`;
/** n messages, and the last of them an answer of this many characters that is still being written. */
const talk = (n: number, long: number): Turn[] =>
  Array.from({ length: n }, (_, i) => {
    const last = i === n - 1;
    return {
      id: i,
      from: i % 2 ? "assistant" : "user",
      text: last
        ? `${ANSWER}\n\n`.repeat(Math.ceil(long / ANSWER.length)).slice(0, long)
        : i % 2
          ? ANSWER
          : "Which orders are late?",
      live: last,
    };
  });
/** How many messages, and how long the answer is that is being written. */
export const CASES = [
  [20, 1_000],
  [200, 1_000],
  [1_000, 1_000],
  [20, 50_000],
] as const;

const task = () =>
  new Promise<void>((ok) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => ok();
    c.port2.postMessage(0);
  });
const middle = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

/** Of each case: ms to open it, then for one more word, scripts alone and with styles and layout, and the slowest word. */
export async function measure(mount: Mount) {
  // frames when the clock says so: a word is timed from when it comes until it is drawn, without the wait for the screen
  const frames = new Map<number, FrameRequestCallback>();
  let made = 0;
  window.requestAnimationFrame = (f) => {
    frames.set(++made, f);
    return made;
  };
  window.cancelAnimationFrame = (n) => void frames.delete(n);
  const frame = () => {
    const all = [...frames.values()];
    frames.clear();
    for (const f of all) f(performance.now());
  };
  const { words } = Object.fromEntries(new URLSearchParams(location.search)),
    out: Record<string, number[]> = {};
  for (const [n, long] of CASES) {
    const el = document.createElement("div");
    el.style.height = "600px";
    document.body.replaceChildren(el);
    let turns = talk(n, long);
    const has = () => el.querySelectorAll(".msg").length === n;
    const a = performance.now(),
      page = mount(el, turns);
    while (!has()) await task();
    void el.offsetHeight;
    const open = performance.now() - a;
    const js: number[] = [],
      both: number[] = [],
      last = el.querySelectorAll(".msg")[n - 1];
    for (let i = -10; i < Number(words); i++) {
      await task();
      const word = ` word${i + 10}`,
        t = turns[n - 1],
        a = performance.now();
      turns = [...turns.slice(0, -1), { ...t, text: t.text + word }];
      page.set(turns);
      // a framework draws in a microtask or in a task of its own, dicranum in the next frame
      for (let k = 0; !last.textContent!.includes(word); k++) {
        if (k > 100) throw new Error(`${n} messages: "${word}" is not there`);
        await (k < 5 ? null : task());
        frame();
      }
      const b = performance.now();
      void el.offsetHeight;
      if (i < 0) continue;
      js.push(b - a);
      both.push(performance.now() - a);
    }
    out[`${n} ${long}`] = [open, middle(js), middle(both), Math.max(...both)];
    page.stop();
  }
  return out;
}
export const go = (mount: Mount) =>
  void measure(mount)
    .catch((e: unknown) => ({ error: e instanceof Error ? e.stack : String(e) }))
    .then((r) => fetch("/done", { method: "POST", body: JSON.stringify(r) }));
