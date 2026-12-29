/**
 * The real page's server, played in memory over 20,000 made-up extensions: the same addresses and answers as nichedawn's src/boards.ts and
 * items.ts, without its database. ?n=1000 in the first address makes fewer, ?wait=400 makes every answer take that long.
 */
import { addDays, answerPage, appUrl, type DataColumn, type Net } from "dicranum";
import { RATE_FLOOR, SIZE, WINDOWS, type Answer, type Kind, type Row } from "./board";

const q = appUrl().searchParams,
  wait = Number(q.get("wait") ?? 0),
  LATEST = "2026-12-24";
const A = ["Quick", "Quiet", "Tiny", "Open", "Night", "Paper", "Focus", "Smart", "Daily", "Plain"],
  B = ["Tab", "Page", "Mail", "Note", "Price", "Video", "Link", "Colour", "Word", "Form"],
  D = [
    "Manager",
    "Saver",
    "Reader",
    "Finder",
    "Helper",
    "Blocker",
    "Picker",
    "Export",
    "Timer",
    "Notes",
  ];
const CATEGORY = [
  "productivity/tools",
  "productivity/workflow",
  "lifestyle/fun",
  "lifestyle/shopping",
  "make-chrome-yours/accessibility",
];

let seed = 11;
const next = (n: number) => {
  seed = Number((BigInt(seed) * 48271n) % 2147483647n);
  return seed % n;
};
const pick = <T>(list: readonly T[]) => list[next(list.length)];
type Full = Row & { listed: string };
const all: Full[] = Array.from({ length: Number(q.get("n") ?? 20_000) }, (_, i) => {
  const id = [...i.toString(16).padStart(32, "0")]
    .map((c) => String.fromCharCode(97 + parseInt(c, 16)))
    .join("");
  const age = next(20) ? next(4000) : next(90),
    created = addDays(LATEST, -age),
    read = addDays(LATEST, -next(age < 90 ? 7 : 30));
  const users = next(40) ? Math.round(10 ** (next(6500) / 1000)) : null,
    ratings = next(3) ? next(900) : 0,
    before = users === null ? 0 : Math.round((users * (60 + next(45))) / 100),
    before_day = addDays(read, -7 - next(20));
  const gain = users === null ? 0 : users - before;
  return {
    id,
    name: `${pick(A)} ${pick(B)} ${pick(D)}`,
    users,
    created,
    read,
    category: next(12) ? pick(CATEGORY) : null,
    updated: next(5) ? addDays(created, next(age + 1)) : null,
    rating: ratings ? 2 + next(31) / 10 : null,
    ratings,
    gone: next(25) ? null : addDays(LATEST, -next(60)),
    iap: pick(["yes", "no", "no", "unknown"] as const),
    listed: addDays(created, Math.min(age, next(4))),
    before,
    before_day,
    gain,
    growth: before ? Math.round((1000 * gain) / before) / 10 : null,
    pace: Math.round((10 * gain) / ((Date.parse(read) - Date.parse(before_day)) / 864e5)) / 10,
  };
});

const text = (key: string) => ({ key, filter: "text" as const }),
  number = (key: string) => ({ key, filter: "number" as const }),
  date = (key: string) => ({ key, filter: "date" as const }),
  choice = (key: string) => ({ key, filter: "choice" as const, one: true as const });
const COLS: Record<Kind, DataColumn<Row>[]> = {
  new: [
    text("name"),
    number("users"),
    choice("category"),
    date("created"),
    date("day"),
    date("read"),
  ],
  gone: [
    text("name"),
    number("users"),
    choice("category"),
    date("created"),
    date("updated"),
    date("read"),
    date("day"),
  ],
  rising: [
    text("name"),
    number("users"),
    number("gain"),
    number("growth"),
    number("pace"),
    date("before_day"),
    date("day"),
    date("created"),
  ],
  all: [
    text("name"),
    number("users"),
    number("rating"),
    number("ratings"),
    choice("category"),
    date("created"),
    date("updated"),
    date("read"),
    date("gone"),
    choice("iap"),
  ],
};
const kept = new Map<string, { rows: Row[]; total: number; from: string | null }>();
function windowOf(kind: Kind, days: number, sort: string) {
  const key = `${kind} ${days} ${sort}`,
    from = addDays(LATEST, 1 - (kind === "rising" ? 8 : days));
  let had = kept.get(key);
  if (!had) {
    const rows: Row[] =
      kind === "all"
        ? all
        : kind === "new"
          ? all
              .filter((x) => (days > 30 ? x.created! : x.listed) >= from && !(days > 30 && x.gone))
              .map((x) => ({ ...x, day: days > 30 ? x.created! : x.listed }))
          : kind === "gone"
            ? all.filter((x) => x.gone && x.gone >= from).map((x) => ({ ...x, day: x.gone! }))
            : all
                .filter(
                  (x) =>
                    x.read! >= from && x.gain! > 0 && (sort !== "rate" || x.before! >= RATE_FLOOR),
                )
                .map((x) => ({ ...x, day: x.read }));
    // the store lists more that left than the scan ever read
    kept.set(
      key,
      (had = {
        rows,
        total: kind === "gone" ? Math.round(rows.length * 1.4) : rows.length,
        from: kind === "all" ? null : from,
      }),
    );
  }
  return had;
}

function board(p: URLSearchParams): [number, unknown] {
  const kind = p.get("kind") as Kind,
    days = Number(p.get("days") ?? 7);
  if (!(kind in COLS)) return [400, { error: "The board is new, gone, rising or all." }];
  if (!WINDOWS.includes(days)) return [400, { error: `The window is ${WINDOWS.join(", ")} days.` }];
  const { rows, total, from } = windowOf(kind, days, p.get("sort") ?? "gain"),
    ask = new URLSearchParams(p);
  ask.set("page", String(Number(p.get("page") ?? 0) + 1));
  const {
    choices = {},
    page,
    ...a
  } = answerPage(rows, COLS[kind], ask, { size: SIZE, maxSize: SIZE });
  return [
    200,
    {
      ...a,
      page: page - 1,
      facets: choices,
      all: rows.length,
      total,
      from,
      latest: LATEST,
    } satisfies Omit<Answer, "rows"> & { rows: readonly Row[] },
  ];
}
function answer(url: URL): [number, unknown] {
  const p = url.searchParams;
  if (url.pathname === "/api/board") return board(p);
  if (url.pathname === "/api/items") {
    const words = (p.get("q") ?? "").toLowerCase(),
      id = /[a-p]{32}/.exec(words)?.[0];
    if (words.trim().length < 2)
      return [
        400,
        { error: "Type at least two characters of a name, or paste an id or a store address." },
      ];
    return [
      200,
      {
        items: (id
          ? all.filter((x) => x.id === id)
          : all
              .filter((x) => words.split(/\s+/).every((w) => x.name.toLowerCase().includes(w)))
              .sort((x, y) => (y.users ?? -1) - (x.users ?? -1))
        ).slice(0, 50),
      },
    ];
  }
  const x = url.pathname === "/api/item" && all.find((y) => y.id === p.get("id"));
  if (!x) return [404, { error: "The scan has not read this extension." }];
  // the same tie rule as the list: users first, then its place
  const at = all.indexOf(x);
  return [
    200,
    {
      ...x,
      rank:
        x.users === null
          ? null
          : 1 +
            all.filter(
              (y, i) => y.users !== null && (y.users > x.users! || (y.users === x.users && i < at)),
            ).length,
    },
  ];
}

export const server: Net = {
  async fetch(url, init) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    init?.signal?.throwIfAborted();
    const [status, body] = answer(new URL(url, "http://store"));
    return Response.json(body, { status });
  },
};
