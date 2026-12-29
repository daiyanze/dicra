/** Who is in the team: roles that change in the row, an invitation in a dialog, taking someone out after a question. */
import {
  action,
  ask,
  Avatar,
  Badge,
  Button,
  createTable,
  DataTable,
  Dialog,
  Field,
  Form,
  localSource,
  Menu,
  PageHead,
  RadioGroup,
  signal,
  TableFilter,
  toast,
  type Column,
  type Values,
} from "dicranum";

interface Member {
  email: string;
  /** "" until the invitation is taken. */
  name: string;
  role: string;
  since: string;
}
const ROLES = [
  { value: "owner", label: "Owner", hint: "Everything, bills too." },
  { value: "editor", label: "Editor", hint: "Orders and products." },
  { value: "viewer", label: "Viewer", hint: "Looks, and changes nothing." },
];
const FIRST: Member[] = [
  { email: "ada@example.com", name: "Ada Holm", role: "owner", since: "2024-03-04" },
  { email: "omar@example.com", name: "Omar Diaz", role: "editor", since: "2024-05-19" },
  { email: "lena@example.com", name: "Lena Frey", role: "editor", since: "2025-01-08" },
  { email: "kai@example.com", name: "Kai Endo", role: "viewer", since: "2025-09-30" },
  { email: "pia@example.com", name: "", role: "viewer", since: "2026-12-21" },
];
const ME = "ada@example.com";
/** Your server's answers go here: action((v: Values) => send("/api/members", v), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 500));

export default function Members() {
  const members = signal(FIRST),
    inviting = signal(false),
    nameOf = (m: Member) => m.name || m.email,
    set = (email: string, now: Partial<Member>) => {
      members.value = members.value.map((m) => (m.email === email ? { ...m, ...now } : m));
    },
    said = (e: unknown) => {
      toast(e instanceof Error ? e.message : String(e), { tone: "bad" });
    };
  const change = action((_m: Member, _role: string) => wait(), {
    done: (_, m, role) => {
      set(m.email, { role });
      toast(`${nameOf(m)}: ${ROLES.find((r) => r.value === role)!.label.toLowerCase()}`);
    },
    failed: said,
  });
  const again = action((_m: Member) => wait(), {
    done: (_, m) => toast(`Sent to ${m.email} once more`),
    failed: said,
  });
  const drop = action((_m: Member) => wait(), {
    done: (_, m) => {
      members.value = members.value.filter((x) => x.email !== m.email);
      toast(`${nameOf(m)} is out of the team`);
    },
    failed: said,
  });
  const invite = action((_: Values) => wait(), {
    done: (_, v) => {
      members.value = [
        ...members.value,
        {
          email: String(v.email),
          name: "",
          role: String(v.role),
          since: new Date().toISOString().slice(0, 10),
        },
      ];
      inviting.value = false;
      toast(`Invitation sent to ${v.email}`);
    },
  });
  const takeOut = async (m: Member) => {
    if (
      await ask({
        title: `Take ${nameOf(m)} out of the team?`,
        text: m.name
          ? "They are signed out at once. What they made stays."
          : "The link in the mail stops working.",
        yes: "Take out",
        danger: true,
      })
    )
      await drop.run(m);
  };
  const columns: Column<Member>[] = [
    {
      key: "name",
      label: "Name",
      filter: "text",
      value: (m) => `${m.name} ${m.email}`,
      cell: (m) => (
        <span style="display:flex;align-items:center;gap:var(--ui-space-3)">
          <Avatar quiet name={nameOf(m)} />
          <span>
            {nameOf(m)}
            {m.name && (
              <small style="display:block;color:var(--ui-muted);font-size:var(--ui-text-sm)">
                {m.email}
              </small>
            )}
          </span>
        </span>
      ),
    },
    {
      key: "role",
      label: "Role",
      cell: (m) => ROLES.find((r) => r.value === m.role)!.label,
    },
    {
      key: "since",
      label: "Since",
      cell: (m) => (m.name ? m.since : <Badge tone="warn">Invited</Badge>),
    },
    {
      key: "menu",
      label: "",
      sort: false,
      align: "end",
      cell: (m) =>
        m.email !== ME && (
          <Menu
            label={nameOf(m)}
            button={
              <Button
                kind="quiet"
                size="small"
                label={`Change ${nameOf(m)}`}
                icon={<span>⋯</span>}
              />
            }
            items={[
              { title: "Role" },
              ...ROLES.map((r) => ({
                label: r.label,
                one: true,
                on: () => m.role === r.value,
                run: () => void change.run(m, r.value),
              })),
              "-" as const,
              ...(m.name ? [] : [{ label: "Send the mail again", run: () => void again.run(m) }]),
              { label: "Take out of the team", danger: true, run: () => void takeOut(m) },
            ]}
          />
        ),
    },
  ];
  const table = createTable({
    columns,
    key: (m) => m.email,
    source: localSource(() => members.value, columns),
    sort: { key: "since", dir: "asc" },
    size: 20,
  });
  return (
    <>
      <PageHead
        title="Team"
        actions={
          <Button
            kind="main"
            onClick={() => {
              invite.clear();
              inviting.value = true;
            }}
          >
            Invite
          </Button>
        }
      />
      <div class="row" style="margin-bottom:var(--ui-space-4)">
        <TableFilter table={table} column="name" />
      </div>
      <DataTable table={table} label="Team" filters="none" narrow="cards" />
      <Dialog
        open={inviting}
        title="Invite to the team"
        actions={
          <Button kind="main" type="submit" form="invite" busy={() => invite.busy.value}>
            Send the invitation
          </Button>
        }
      >
        {() => (
          <Form
            id="invite"
            values={{ role: "editor" }}
            action={invite}
            actions="none"
            rules={{
              email: (v) =>
                members.peek().some((m) => m.email === v) && "This person is in the team already.",
            }}
          >
            <Field name="email" label="Email" type="email" required />
            <RadioGroup name="role" label="Role" options={ROLES} />
          </Form>
        )}
      </Dialog>
    </>
  );
}
