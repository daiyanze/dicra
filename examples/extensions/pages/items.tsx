/** Every extension on four tabs (all, new, left, rising), the search over them, and the ones picked to compare. */
import "dicranum/filters";
import {
  Button,
  Chips,
  createTable,
  DataTable,
  Dialog,
  LinkTabs,
  localSource,
  PageHead,
  signal,
  TextFilter,
  viewToUrl,
  type Column,
  type Filter,
  type PageCtx,
} from "dicranum";
import {
  boardSource,
  COMPARE_MAX,
  RATE_FLOOR,
  SIZE,
  WINDOWS,
  type Board,
  type Kind,
  type Row,
} from "../board";
import { count, frame, IAP, load, picked, short, show } from "../site";

const TABS: [Kind, string][] = [
  ["all", "All"],
  ["new", "New listings"],
  ["gone", "Left the store"],
  ["rising", "Rising"],
];
const WINDOW: Record<number, string> = {
  1: "Latest scan",
  7: "7 days",
  30: "30 days",
  90: "90 days",
};
const RISING: [string, string][] = [
  ["gain", "Most users gained"],
  ["rate", "Fastest growth"],
];

const C = {
  name: {
    key: "name",
    label: "Extension",
    filter: "text",
    width: "16rem",
    cell: (x) => (
      <a href={`/item/${x.id}`} translate="no">
        {x.name}
      </a>
    ),
  },
  users: {
    key: "users",
    label: "Users",
    filter: "number",
    align: "end",
    cell: (x) => count(x.users),
  },
  rating: {
    key: "rating",
    label: "Rating",
    filter: "number",
    align: "end",
    cell: (x) => (x.rating && x.ratings ? x.rating.toFixed(1) : ""),
  },
  ratings: {
    key: "ratings",
    label: "Ratings",
    filter: "number",
    align: "end",
    cell: (x) => (x.ratings ? short(x.ratings) : ""),
  },
  category: { key: "category", label: "Category", filter: "choice", one: true },
  created: { key: "created", label: "Launched", filter: "date" },
  updated: { key: "updated", label: "Updated", filter: "date" },
  read: { key: "read", label: "Read on", nowrap: true },
  gone: { key: "gone", label: "Missing since", filter: "date" },
  iap: {
    key: "iap",
    label: "In-app purchases",
    filter: "choice",
    one: true,
    choice: (v) => IAP[v as "yes"] ?? v,
    cell: (x) => IAP[x.iap!],
  },
  gain: {
    key: "gain",
    label: "Gained",
    filter: "number",
    align: "end",
    cell: (x) => `+${count(x.gain)}`,
  },
  growth: {
    key: "growth",
    label: "Growth",
    filter: "number",
    align: "end",
    cell: (x) => (x.growth == null ? "" : `+${short(x.growth)}%`),
  },
  pace: {
    key: "pace",
    label: "A day",
    filter: "number",
    align: "end",
    cell: (x) => `+${short(x.pace!)}`,
  },
} satisfies Record<string, Column<Row>>;
const day = (label: string): Column<Row> => ({ key: "day", label, filter: "date" });
// the less asked-for dates sort but have no filter here, so that the names keep their room
const updated: Column<Row> = { key: "updated", label: "Updated", nowrap: true };
const COLUMNS: Record<Kind, Column<Row>[]> = {
  all: [
    C.name,
    C.users,
    C.rating,
    C.ratings,
    C.category,
    C.created,
    C.updated,
    C.read,
    C.gone,
    C.iap,
  ],
  new: [C.name, C.users, C.category, C.created, day("Listed"), C.read],
  gone: [C.name, C.users, C.category, C.created, updated, C.read, day("Missing since")],
  rising: [
    C.name,
    C.users,
    C.gain,
    C.growth,
    C.pace,
    { ...day("Between"), cell: (x) => `${x.before_day} → ${x.day}` },
    C.created,
  ],
};
const HITS = [C.name, C.users, C.rating, C.ratings, C.category, C.created, C.updated, C.read].map(
  ({ filter: _, ...c }: Column<Row>) => c,
);

const select = { max: COMPARE_MAX, value: picked, label: (x: Row) => `Compare ${x.name}` };
/** Over each table: the extensions picked so far, from any list, and the way to see them side by side. */
const Tray = () => (
  <>
    <Chips
      label="Extensions to compare"
      items={() => [...picked.value].map(([value, x]) => ({ value, label: x.name }))}
      remove={(id) => {
        const m = new Map(picked.peek());
        m.delete(id);
        picked.value = m;
      }}
      clear={() => {
        picked.value = new Map();
      }}
    />
    <Button
      disabled={() => picked.value.size < 2}
      onClick={() => frame.router!.go(`/compare?ids=${[...picked.peek().keys()].join(",")}`)}
    >
      {() =>
        picked.value.size < 2
          ? `Tick 2 to ${COMPARE_MAX} to compare`
          : `Compare ${picked.value.size}`
      }
    </Button>
  </>
);

const Search = ({ text = "" }: { text?: string }) => {
  const value = signal<Filter>(text ? { text } : {});
  return (
    <form
      class="row"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const t = value.peek().text?.trim();
        frame.router!.go(t ? `/items?q=${encodeURIComponent(t)}` : "/items");
      }}
    >
      <TextFilter label="Name, id or store address" value={value} placeholder="tab manager" />
      <Button type="submit">Search</Button>
    </form>
  );
};

const help = signal(false);
const Help = () => (
  <>
    <Button
      label="About these lists"
      icon="?"
      onClick={() => {
        help.value = true;
      }}
    />
    <Dialog open={help} side="right" title="About these lists">
      {() => (
        <div class="stack">
          <p>
            <b>All</b>: every extension the scan has read, the biggest first. A number can be a
            month old: <b>Read on</b> says when.
          </p>
          <p>
            <b>New listings</b>: extensions that joined the store's public list. The 90-day window
            goes by launch date and leaves out ones that have left.
          </p>
          <p>
            <b>Left the store</b>: extensions missing from the list. Only ones the scan had read
            have a name to show.
          </p>
          <p>
            <b>Rising</b>: the latest user count against the one before it. Fastest growth counts
            extensions that had {RATE_FLOOR} users or more.
          </p>
          <p>
            <b>In-app purchases</b>: what the developer declares. Not declared does not mean free.
          </p>
        </div>
      )}
    </Dialog>
  </>
);

const Sponsor = () => (
  <a href="https://example.com" target="_blank" rel="sponsored nofollow noopener">
    <b>Example Co.</b> A made-up sponsor, in the row over the others <small>Sponsor</small>
  </a>
);

export default async function items({ query }: PageCtx) {
  const q = query.get("q")?.trim();
  if (q) return found(q);
  const kind = TABS.find(([k]) => k === query.get("b"))?.[0] ?? "all";
  const days = WINDOWS.includes(Number(query.get("d"))) ? Number(query.get("d")) : 7,
    by = query.get("s") === "rate" ? "rate" : "gain";
  const at = query.get("at"),
    rank = Number(query.get("rank"));

  show(() => {
    const sort = {
        key: kind === "rising" ? (by === "rate" ? "growth" : "gain") : "users",
        dir: "desc",
      } as const,
      columns = COLUMNS[kind];
    const table = createTable<Row, Board>({
      columns,
      key: (x) => x.id,
      sort,
      size: SIZE,
      url: true,
      select,
      source: boardSource(
        `/api/board?kind=${kind}${kind === "rising" ? `&sort=${by}` : kind === "all" ? "" : `&days=${days}`}`,
      ),
      at: kind === "all" && at ? { key: at, index: rank > 0 ? rank - 1 : undefined } : undefined,
      words: { none: "No extension passes these filters." },
    });
    /** Another tab starts afresh; another window or order of the same one keeps the filters, and the order somebody chose. */
    const address = (b: Kind, set: Record<string, string> = {}) =>
      `/items${b === "all" ? "" : `?${new URLSearchParams({ b, ...set })}`}`;
    const same = (set: Record<string, string>) => () =>
      `/items?${viewToUrl({ ...table.view.value, page: 1 }, new URLSearchParams({ b: kind, ...set }), { sort, size: SIZE })}`;
    const says = () => {
      const a = table.answer.value;
      if (!a) return "";
      return table.filtered.value
        ? `${short(a.matched)} of ${short(a.total)} match`
        : a.total > a.all
          ? `${short(a.all)} of ${short(a.total)} have a name`
          : `${short(a.total)} in all`;
    };
    const nothing = () => {
      const a = table.answer.value;
      if (!a?.latest) return "No finished scan yet.";
      if (kind === "all") return "The scan has not read any extension yet.";
      if (kind === "rising") return "No extension has two readings close enough to compare yet.";
      return a.total
        ? `${short(a.total)} left the list from ${a.from} to ${a.latest}, none of which the scan had read.`
        : `Nothing from ${a.from} to ${a.latest}.`;
    };
    return (
      <div class="stack">
        <PageHead
          title="Extensions"
          tabTitle={
            kind === "all"
              ? "Extensions"
              : `Extensions, ${TABS.find(([k]) => k === kind)![1].toLowerCase()}`
          }
          actions={<Help />}
        >
          {says}
        </PageHead>
        <LinkTabs
          label="Lists"
          now={kind}
          items={TABS.map(([value, label]) => ({ value, label, href: address(value) }))}
        />
        {kind === "all" ? (
          <Search />
        ) : kind === "rising" ? (
          <LinkTabs
            kind="group"
            label="Order"
            now={by}
            items={RISING.map(([value, label]) => ({ value, label, href: same({ s: value }) }))}
          />
        ) : (
          <LinkTabs
            kind="group"
            label="Window"
            now={String(days)}
            items={WINDOWS.map((d) => ({
              value: String(d),
              label: WINDOW[d],
              href: same({ d: String(d) }),
            }))}
          />
        )}
        <DataTable
          table={table}
          label="Extensions"
          tools={<Tray />}
          chips
          narrow="cards"
          empty={nothing}
          banner={() => (table.answer.value?.all ? <Sponsor /> : null)}
        />
      </div>
    );
  });
}

async function found(q: string) {
  const { items } = await load<{ items: Row[] }>(`/api/items?q=${encodeURIComponent(q)}`);
  show(() => {
    const table = createTable({
      columns: HITS,
      key: (x) => x.id,
      source: localSource(items, HITS),
      size: SIZE,
      sort: { key: "users", dir: "desc" },
      select,
    });
    return (
      <div class="stack">
        <PageHead
          title={`Extensions named “${q}”`}
          back={{ href: "/items", label: "Every extension" }}
          actions={<Help />}
        />
        <Search text={q} />
        <DataTable
          table={table}
          label="Extensions found"
          tools={<Tray />}
          narrow="cards"
          empty="No extension the scan has read has these words in its name."
        />
      </div>
    );
  });
}
