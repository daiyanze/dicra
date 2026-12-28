/** A server whose routes make JSX first and write it afterwards: jsxAnywhere() (server.ts). No DOM here: a server has none. */
import { afterEach, expect, test } from "bun:test";
import { For } from "../src/list";
import { context } from "../src/parts";
import { onMount, signal } from "../src/reactive";
import { jsxAnywhere, renderToString } from "../src/server";
import { Catch } from "../src/jsx-runtime";

let undo = () => {};
afterEach(() => undo());
const Theme = context("none");
const Name = () => <b>{Theme.use()}</b>;
const Broken = (): never => {
  throw new Error("no");
};

test("without it JSX outside renderToString has nothing to make elements with; with it the page is what it would have been", async () => {
  if (typeof document !== "undefined") return; // in a browser it does nothing
  expect(() => <p>x</p>).toThrow();
  undo = jsxAnywhere();
  let ran = 0;
  const Page = (p: { names: string[] }) => {
    ran++;
    onMount(() => {
      throw new Error("not on a server");
    });
    return (
      <main class="a">
        <For each={signal(p.names)} key={(n) => n}>
          {(n) => <i>{() => n.value}</i>}
        </For>
      </main>
    );
  };
  const route = async () => {
    await null;
    return { status: 200, page: <Page names={["<x>", "y"]} /> };
  };
  const made = await route();
  expect(ran).toBe(0);
  const now = renderToString(() => <Page names={["<x>", "y"]} />);
  expect(renderToString(() => made.page)).toBe(now);
  expect(now).toContain("&lt;x");
  expect(ran).toBe(2);
});

test("a component made early still finds the context around it, and an error stays in its <Catch>", () => {
  if (typeof document !== "undefined") return;
  undo = jsxAnywhere();
  const early = <Name />;
  expect(renderToString(() => <Theme value="moss">{() => early}</Theme>)).toContain("<b>moss</b>");
  const caught = <Catch fallback={() => <em>sorry</em>}>{() => <Broken />}</Catch>;
  expect(renderToString(() => caught)).toContain("<em>sorry</em>");
});
