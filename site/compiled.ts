/** One component as it is written, and what a bundler makes of it: test/site.test.ts compiles it again and compares. */
import { t } from "./lang";

const BEFORE = t("点了", "Pressed"),
  AFTER = t("次", "times");
export const SOURCE = `import { signal } from "dicranum";

const n = signal(0);
const Counter = () => (
  <button class="add" onClick={() => n.value++}>
    ${BEFORE} {() => n.value} ${AFTER}
  </button>
);
document.body.append(<Counter />);`;

export const COMPILED = `import { jsx, jsxs } from "dicranum/jsx-runtime";
import { signal } from "dicranum";

const n = signal(0);
const Counter = () => jsxs("button", {
  class: "add",
  onClick: () => n.value++,
  children: ["${BEFORE} ", () => n.value, " ${AFTER}"],
});
document.body.append(jsx(Counter, {}));`;

/** What the project says once, so that its compiler takes dicranum's jsx() and not React's. */
export const SETTINGS = `{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "dicranum"
  }
}`;
