/** examples/blocks, as the documentation serves them: each one drawn, and walked through as somebody would who tries it before copying. */
import { expect, test } from "bun:test";

const frame = document.createElement("iframe");
const doc = () => frame.contentDocument!,
  all = <E extends HTMLElement = HTMLElement>(s: string) => [...doc().querySelectorAll<E>(s)],
  text = () => doc().body.textContent!,
  h1 = () => doc().querySelector("h1")?.textContent?.trim();
const until = async (what: string, ok: () => unknown) => {
  for (let i = 0; i < 400; i++) {
    try {
      if (ok()) return;
    } catch {
      /* not drawn yet */
    }
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`waited 8 seconds: ${what}`);
};
/** The last one with these words: a dialog stands after the page. */
const button = (words: string) =>
  all("button, a")
    .filter((b) => (b.getAttribute("aria-label") ?? b.textContent!.trim()) === words)
    .at(-1)!;
const press = async (words: string) => {
  await until(
    `a button "${words}"`,
    () => button(words) && !(button(words) as HTMLButtonElement).disabled,
  );
  button(words).click();
};
const type = (name: string, value: string) => {
  const el = all<HTMLInputElement>(`[name="${name}"]`)[0];
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
const errors: string[] = [];
async function open(id: string, title: string, width = 1200) {
  errors.length = 0;
  frame.style.cssText = `width:${width}px;height:800px`;
  frame.src = `/site/blocks/index.html?block=${id}&n=${Math.random()}`;
  document.body.replaceChildren(frame);
  await until(
    `${id} drawn`,
    () => frame.contentWindow!.location.search.includes(id) && h1() === title,
  );
  frame.contentWindow!.addEventListener("error", (e) => errors.push(e.message));
}

const TITLES: Record<string, string> = {
  dashboard: "Overview",
  "order-list": "Orders",
  "order-detail": "Order 1047 Paid",
  "new-product": "New product",
  settings: "Settings",
  members: "Team",
  billing: "Plan and bills",
  "sign-in": "Sign in to Corner shop",
  "sign-up": "Create an account",
  "app-frame": "Overview",
  "phone-orders": "Orders",
  "ask-data": "Ask the shop",
};
test("blocks: each fits a phone, with one <main>, one <h1> and no id twice", async () => {
  for (const [id, title] of Object.entries(TITLES)) {
    await open(id, title, 360);
    const root = doc().documentElement,
      ids = all("[id]").map((e) => e.id);
    expect([id, root.scrollWidth <= root.clientWidth]).toEqual([id, true]);
    expect([id, all("main").length, all("h1").length]).toEqual([id, 1, 1]);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    expect(errors).toEqual([]);
  }
});

test("blocks: the span of the dashboard, orders shipped together, one order refunded", async () => {
  await open("dashboard", "Overview");
  const sales = () => doc().querySelector(".stat-value")!.textContent!;
  await until("the numbers", () => /^\$\d/.test(sales()));
  const was = sales();
  all<HTMLInputElement>('input[type="radio"]')
    .find((r) => r.value === "90")!
    .click();
  await until("other numbers", () => /^\$\d/.test(sales()) && sales() !== was);

  await open("order-list", "Orders");
  await until("rows", () => all("tbody tr").length === 12);
  const state = (row: number) => all("tbody tr")[row].querySelector(".badge")!.textContent;
  expect(state(0)).toBe("Open");
  all("tbody tr input")[0].click();
  await press("Mark as shipped");
  await until("the state in the row", () => state(0) === "Shipped");
  expect(all("tbody tr input:checked").length).toBe(0);
  all("tbody tr input")[1].click();
  await press("Refund");
  await until("the question", () => /Refund order 1047\?/.test(text()));
  await press("Refund");
  await until("refunded", () => state(1) === "Refunded");

  await open("order-detail", "Order 1047 Paid");
  await press("Mark as shipped");
  await until(
    "the state and the history",
    () => /Shipped/.test(h1()!) && /Handed to the carrier/.test(text()),
  );
  await press("More");
  await press("Refund");
  await until("the question", () => /Refund \$142\.50\?/.test(text()));
  await press("Refund");
  await until("refunded", () => /Refunded/.test(h1()!));
  expect(errors).toEqual([]);
});

test("blocks: a form in steps keeps what was typed, on the way back too", async () => {
  await open("new-product", "New product");
  await press("Next");
  await until("a message", () => all("[aria-invalid=true]").length === 1);
  type("name", "Tea towel");
  await press("Next");
  await until("the second step", () => all('[name="price"]').length);
  type("price", "0");
  await press("Next");
  await until("the price is asked for", () => /above 0/.test(text()));
  type("price", "12.5");
  await press("Next");
  await until("the third step", () => all('input[type="file"]').length);
  await press("Back");
  await until(
    "the price is still there",
    () => all<HTMLInputElement>('[name="price"]')[0]?.value === "12.5",
  );
  await press("Next");
  await until("the third step again", () => all('input[type="file"]').length);
  await press("Next");
  await until("all of it", () => /Tea towel/.test(text()) && /\$12\.50/.test(text()));
  await press("Add to the shop");
  await until("done", () => /Tea towel is in the shop/.test(text()));
  expect(errors).toEqual([]);
});

test("blocks: settings, the team, the plan", async () => {
  await open("settings", "Settings");
  await until("the values", () => all<HTMLInputElement>('[name="name"]')[0]?.value === "Ada Holm");
  type("name", "Ada H");
  await until("not saved", () => /Not saved yet/.test(text()));
  await press("Save");
  await until("saved", () => !/Not saved yet/.test(text()));
  await press("Security");
  await press("Sign out Safari on an iPhone");
  await until("one place less", () => !/Safari on an iPhone/.test(text()));
  expect(frame.contentWindow!.location.hash).toContain("tab=security");
  await press("Delete the account");
  await until("the dialog", () => button("Delete it"));
  expect((button("Delete it") as HTMLButtonElement).disabled).toBe(true);
  const mail = doc().querySelector<HTMLInputElement>("#leave-email")!;
  mail.value = "ada@example.com";
  mail.dispatchEvent(new Event("input", { bubbles: true }));
  await press("Delete it");
  await until("away", () => /This leads to \/sign-in/.test(text()));

  await open("members", "Team");
  await until("the team", () => all("tbody tr").length === 5);
  await press("Invite");
  await until("the dialog", () => all('[name="email"]').length);
  type("email", "omar@example.com");
  await press("Send the invitation");
  await until("known already", () => /in the team already/.test(text()));
  type("email", "new@example.com");
  await press("Send the invitation");
  await until("one more", () => all("tbody tr").length === 6);
  await press("Change Omar Diaz");
  await press("Viewer");
  await until("another role", () => /Omar Diaz.*Viewer/.test(all("tbody tr")[1].textContent!));

  await open("billing", "Plan and bills");
  await press("Move to Chain");
  await until("the question", () => /\$99 a month\?/.test(text()));
  await press("Move to Chain");
  await until("moved", () => button("Move to Shop"));
  expect(errors).toEqual([]);
});

test("blocks: sign in, sign up, the frame of an app, orders on a phone", async () => {
  await open("sign-in", "Sign in to Corner shop");
  type("email", "ada@example.com");
  type("password", "wrong");
  await press("Sign in");
  await until("refused", () => /do not belong together/.test(text()));
  type("password", "right");
  await press("Sign in");
  await until("no message", () => !/do not belong together/.test(text()));

  await open("sign-up", "Create an account");
  type("name", "Ada");
  type("email", "ada@example.com");
  type("password", "a long password");
  await press("Create account");
  await until("the code", () => h1() === "Type the code");
  const code = () => doc().querySelector<HTMLInputElement>("main input")!;
  code().value = "000000";
  code().dispatchEvent(new Event("input", { bubbles: true }));
  await until("not that one", () => /not the code we sent/.test(text()) && code().value === "");
  await press("Use another email");
  await until(
    "the address is still there",
    () => all<HTMLInputElement>('[name="email"]')[0]?.value === "ada@example.com",
  );

  await open("app-frame", "Overview");
  await until("a place", () => all(".shell-side nav a").length === 5);
  all(".shell-side nav a")[1].click();
  await until("another page", () => h1() === "Orders");
  expect(all(".shell-side [aria-current]").map((a) => a.getAttribute("aria-current"))).toEqual([
    "page",
  ]);

  await open("phone-orders", "Orders", 390);
  await until("orders", () => all("button.item").length > 3);
  const first = all("button.item")[0].textContent!;
  all("button.item")[0].click();
  await press("Mark as shipped");
  await until(
    "it is no longer to ship",
    () => !all("button.item").some((b) => b.textContent === first),
  );
  expect(errors).toEqual([]);
  frame.remove();
});

test("blocks: the shop asked, two emails agreed to, an answer stopped, one that fails and is asked again", async () => {
  await open("ask-data", "Ask the shop");
  const over = () => !all(".msg[aria-busy=true]").length && !button("Stop");
  await press("Which orders are late?");
  await until("a tool at work", () => all(".tool details[data-state=running]").length === 1);
  await until("the question", () => button("Send 2 emails"));
  await until("the answer", over);
  expect(all(".tbl-box>table>tbody>tr").length).toBe(7);
  await press("Send 2 emails");
  await until("what came of it", () => /Both emails are out/.test(text()) && over());
  expect(all(".approve-said").length).toBe(1);

  const field = all<HTMLTextAreaElement>("textarea")[0];
  field.value = "Hello";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await press("Send");
  await until("some words", () => /This page has/.test(text()));
  await press("Stop");
  await until("stopped", over);
  expect(/it answers anything/.test(text())).toBe(false);

  await press("New chat");
  await press("What is low in stock?");
  await until("why not", () => all(".msg-error").length === 1 && over());
  expect(all(".tool-error").length).toBe(1);
  await press("Try again");
  await until("the same answer once more, in its place", () => !all(".msg-error").length);
  expect(all(".msg").length).toBe(2);
  expect(errors).toEqual([]);
  frame.remove();
});
