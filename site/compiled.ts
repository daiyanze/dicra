/** One component as it is written, and what a bundler makes of it: test/site.test.ts compiles it again and compares. */
export const SOURCE = `import { signal } from "dicra";

const n = signal(0);
const Counter = () => (
  <button class="add" onClick={() => n.value++}>
    点了 {() => n.value} 次
  </button>
);
document.body.append(<Counter />);`;

export const COMPILED = `import { jsx, jsxs } from "dicra/jsx-runtime";
import { signal } from "dicra";

const n = signal(0);
const Counter = () => jsxs("button", {
  class: "add",
  onClick: () => n.value++,
  children: ["点了 ", () => n.value, " 次"],
});
document.body.append(jsx(Counter, {}));`;

/** What the project says once, so that its compiler takes dicra's jsx() and not React's. */
export const SETTINGS = `{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "dicra"
  }
}`;
