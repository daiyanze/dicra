/** Settings in tabs: a form that saves as a whole, switches that save by themselves, and what cannot be undone at the end. */
import {
  action,
  Alert,
  Badge,
  Button,
  Card,
  Check,
  Dialog,
  effect,
  Field,
  Form,
  go,
  Item,
  List,
  PageHead,
  PasswordField,
  appUrl,
  setParam,
  signal,
  Tabs,
  toast,
  type Values,
} from "dicranum";

const ME = {
  name: "Ada Holm",
  email: "ada@example.com",
  language: "en",
  zone: "Europe/Madrid",
};
const NEWS = [
  { name: "orders", label: "A new order", hint: "As soon as it is paid.", on: true },
  {
    name: "stock",
    label: "A product runs out",
    hint: "Once a day, all of them in one mail.",
    on: true,
  },
  { name: "week", label: "The week in numbers", hint: "Mondays at 8.", on: false },
];
const PLACES = [
  { id: 1, title: "Chrome on a Mac", note: "Madrid, active now", here: true },
  { id: 2, title: "Safari on an iPhone", note: "Madrid, yesterday", here: false },
  { id: 3, title: "Firefox on Windows", note: "Lisbon, 2 December", here: false },
];
/** Your server's answers go here: action((v: Values) => send("/api/account", v), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 500));

function Profile() {
  const changed = signal(false),
    save = action((_: Values) => wait(), { done: () => toast("Saved") });
  return (
    <Card>
      <Form
        values={ME}
        action={save}
        changed={changed}
        actions={<span role="status">{() => changed.value && "Not saved yet"}</span>}
      >
        <Field name="name" label="Name" autocomplete="name" required />
        <Field
          name="email"
          label="Email"
          type="email"
          autocomplete="email"
          hint="A new address counts once you open the mail we send there."
          required
        />
        <div class="form-row">
          <Field
            name="language"
            label="Language"
            options={[
              { value: "en", label: "English" },
              { value: "es", label: "Español" },
              { value: "zh", label: "中文" },
            ]}
          />
          <Field
            name="zone"
            label="Time zone"
            options={[
              { value: "Europe/Madrid", label: "Madrid" },
              { value: "Asia/Shanghai", label: "Shanghai" },
              { value: "America/New_York", label: "New York" },
            ]}
          />
        </div>
      </Form>
    </Card>
  );
}

function News() {
  const save = action((_name: string, _on: boolean) => wait(), {
    failed: (e) => {
      toast(e instanceof Error ? e.message : String(e), { tone: "bad" });
    },
  });
  return (
    <Card title="Send me a mail about">
      {/* a switch acts at once: no button to save */}
      <div
        class="stack"
        onChange={(e) => {
          const box = e.target as HTMLInputElement;
          void save.run(box.name, box.checked);
        }}
      >
        {NEWS.map((n) => (
          <Check name={n.name} label={n.label} hint={n.hint} checked={n.on} toggle />
        ))}
      </div>
    </Card>
  );
}

function Security() {
  const places = signal(PLACES),
    leaving = signal(false),
    word = signal("");
  const change = action((_: Values) => wait(), { done: () => toast("Password changed") }),
    end = action((_id: number) => wait(), {
      done: (_, id) => {
        places.value = places.value.filter((p) => p.id !== id);
        toast("Signed out there");
      },
    }),
    remove = action(wait, { done: () => go("/sign-in") });
  return (
    <div class="stack">
      <Card title="Password">
        <Form
          action={change}
          submit="Change the password"
          rules={{ next: (v, all) => v === all.now && "That is the password you have now." }}
        >
          <PasswordField name="now" label="Password now" autocomplete="current-password" required />
          <PasswordField
            name="next"
            label="New password"
            autocomplete="new-password"
            minlength={12}
            hint="At least 12 characters."
            required
          />
        </Form>
      </Card>
      <Card title="Where you are signed in">
        <List label="Where you are signed in">
          {() =>
            places.value.map((p) => (
              <Item
                title={p.title}
                note={p.note}
                end={
                  p.here ? (
                    <Badge tone="good">This one</Badge>
                  ) : (
                    <Button
                      size="small"
                      label={`Sign out ${p.title}`}
                      onClick={() => end.run(p.id)}
                    >
                      Sign out
                    </Button>
                  )
                }
              />
            ))
          }
        </List>
      </Card>
      <Card title="Delete the account">
        <p style="margin:0 0 var(--ui-space-4)">
          The shop closes, and its orders and products are gone after 30 days.
        </p>
        <Button
          kind="danger"
          onClick={() => {
            word.value = "";
            remove.clear();
            leaving.value = true;
          }}
        >
          Delete the account
        </Button>
      </Card>
      <Dialog
        open={leaving}
        title="Delete the account?"
        actions={
          <Button
            kind="danger"
            disabled={() => word.value !== ME.email}
            busy={() => remove.busy.value}
            onClick={() => remove.run()}
          >
            Delete it
          </Button>
        }
      >
        {() => (
          <div class="stack">
            <p style="margin:0">To be sure it is you, type {ME.email}.</p>
            <div class="fld" style="display:flex">
              <label for="leave-email">Email</label>
              <input
                id="leave-email"
                type="email"
                autocomplete="off"
                onInput={(e) => {
                  word.value = e.currentTarget.value.trim();
                }}
              />
            </div>
            {() => remove.error.value && <Alert tone="bad">{remove.error.value}</Alert>}
          </div>
        )}
      </Dialog>
    </div>
  );
}

export default function Settings() {
  // the tab is in the address: a link leads to it, and it is still open after a reload
  const tab = signal(appUrl().searchParams.get("tab") ?? "profile");
  effect(() => setParam("tab", tab.value === "profile" ? null : tab.value));
  return (
    <div style="max-width:640px;--form-w:none;margin:0 auto">
      <PageHead title="Settings" />
      <Tabs
        label="Settings"
        value={tab}
        items={[
          { value: "profile", label: "Profile", panel: () => <Profile /> },
          { value: "news", label: "Notifications", panel: () => <News /> },
          { value: "security", label: "Security", panel: () => <Security /> },
        ]}
      />
    </div>
  );
}
