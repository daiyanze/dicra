/** What a version asks its reader to look at, one thing after another to tick off, and below that all it changed. */
import {
  address,
  effect,
  Html,
  listen,
  notFound,
  onCleanup,
  signal,
  store,
  untrack,
  type Child,
  type Signal,
} from "dicra";
import { lookAt, names, points } from "./diff";
import type { FrameSays, Print } from "./frame";
import { Head, KIND, Lines, look, Picks, read, Seg, Text, versionName, what } from "./lib";
import type { ApiChange, Change, SiteData } from "./model";
import { pageOf, pagesOf, PART_PAGES, stateName } from "./parts";

/** One thing to look at. key is what a tick is kept under: it has what changed in it, so a tick does not outlive the change it was for. */
export interface Task {
  key: string;
  /** The component's page. */ part?: string;
  name: string;
  says: string[];
  api?: ApiChange;
}
const mark = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};
/** What is known before the two versions are drawn: the points of CHANGES.md that ask for a look, and the exports whose types changed. */
export function tasks(c: Change): Task[] {
  const said = points(c.notes);
  return [
    ...lookAt(c.notes).map((text): Task => {
      const name = /`<?([\w$]+)[^`]*`/.exec(text)?.[1] ?? "";
      return { key: `say-${mark(text)}`, part: pageOf(name)?.id, name, says: [text] };
    }),
    ...c.api
      .filter((a) => a.care)
      .map(
        (a): Task => ({
          key: `api-${a.name}-${mark(JSON.stringify(a.lines))}`,
          name: a.name,
          says: said.filter((p) => names(p, a.name)),
          api: a,
        }),
      ),
  ];
}

/** A version's frame. The answer comes as a message: some hosts keep a frame's document out of reach. */
function hear(el: HTMLIFrameElement, fn: (m: FrameSays) => void) {
  listen(window, "message", (e) => {
    const m = (e as MessageEvent).data as FrameSays | null;
    if ((e as MessageEvent).source === el.contentWindow && m?.from === "dicra-frame") fn(m);
  });
}
/** The look to compare two versions in: the one that is chosen, or the first that both have. */
const worn = (c: Change) =>
  c.looks.includes(look.value.ui) ? look.value.ui : (c.looks[0] ?? look.value.ui);
const src = (version: string, ui: string, more: Record<string, string>) =>
  `./v/${version}/index.html#${new URLSearchParams({ ...look.peek(), ui, ...more })}`;

export interface Found {
  print: Print;
  how: string;
  /** It shows in a narrow place only. */ narrow?: true;
}
/** How wide the versions are drawn to be compared: a page, and a phone. */
const WIDTHS = [1240, 360];
const HOW = ["文字或结构", "位置或大小", "颜色或字体"];
const id = (p: Print) => `${p.part}/${p.state}`;
/** The states both have that do not look the same. */
function compare(was: Print[], now: Print[]): Found[] {
  const before = new Map(was.map((p) => [id(p), p]));
  return now.flatMap((p) => {
    const a = before.get(id(p)),
      how = a ? HOW.filter((_, i) => a.is[i] !== p.is[i]) : [];
    return how.length ? [{ print: p, how: how.join("、") }] : [];
  });
}

/** One version of a state, loaded when it is near the screen. */
const Drawn = ({
  version,
  ui,
  f,
}: {
  version: string;
  ui: string;
  f: Pick<Found, "print" | "narrow">;
}) => (
  <iframe
    loading="lazy"
    style={f.narrow && `max-width:${WIDTHS[1]}px`}
    title={`${versionName(version)}：${stateName(f.print.state)}`}
    ref={(el) =>
      hear(el, (m) => {
        if (m.height) el.style.height = `${m.height}px`;
      })
    }
    src={src(version, ui, { part: f.print.part, state: f.print.state })}
  />
);

/** The two versions of a state: beside one another, or the new one over the old with an edge to drag. */
function Two({ c, f }: { c: Change; f: Found }) {
  const at = signal(50),
    way = signal<"side" | "over">("side");
  const View = ({ version }: { version: string }) => (
    <figure>
      <figcaption>{versionName(version)}</figcaption>
      <Drawn version={version} ui={untrack(() => worn(c))} f={f} />
    </figure>
  );
  return (
    <>
      <div class="shown-head">
        <span class="quiet">
          {f.narrow && "窄的地方，"}不同的是{f.how}
        </span>
        <Seg
          label="怎么对比"
          of={[
            ["side", "并排"],
            ["over", "重叠"],
          ]}
          value={() => way.value}
          set={(w) => {
            way.value = w as "side";
          }}
        />
      </div>
      {() =>
        way.value === "over" ? (
          <div
            class="over"
            style={() => `--at:${at.value}%${f.narrow ? `;max-width:${WIDTHS[1]}px` : ""}`}
          >
            <div class="over-two">
              <Drawn version={c.from} ui={untrack(() => worn(c))} f={f} />
              <div class="over-new">
                <Drawn version={c.version} ui={untrack(() => worn(c))} f={f} />
              </div>
            </div>
            <label class="over-edge">
              <span>{versionName(c.version)}</span>
              <input
                type="range"
                min="0"
                max="100"
                value={at.peek()}
                aria-label={`露出多少“${versionName(c.version)}”`}
                onInput={(e) => {
                  at.value = Number(e.currentTarget.value);
                }}
              />
              <span>{versionName(c.from)}</span>
            </label>
          </div>
        ) : (
          <div class="pair" data-wide={f.print.wide && !f.narrow}>
            <View version={c.from} />
            <View version={c.version} />
          </div>
        )
      }
    </>
  );
}

/** Both versions draw every state out of sight, on a wide page and a narrow one, and send a print of each. */
function Scan({ c, done }: { c: Change; done: (found: Found[] | null) => void }) {
  const got = new Map<string, Print[]>(),
    timer = setTimeout(() => done(null), 20_000),
    all = WIDTHS.flatMap((w) => [c.from, c.version].map((v) => ({ v, w })));
  onCleanup(() => clearTimeout(timer));
  const take = (v: string, w: number, prints: Print[]) => {
    got.set(`${v} ${w}`, prints);
    if (got.size < all.length) return;
    clearTimeout(timer);
    const [wide, narrow] = WIDTHS.map((x) =>
        compare(got.get(`${c.from} ${x}`)!, got.get(`${c.version} ${x}`)!),
      ),
      seen = new Set(wide.map((f) => id(f.print)));
    done([
      ...wide,
      ...narrow.filter((f) => !seen.has(id(f.print))).map((f) => ({ ...f, narrow: true as const })),
    ]);
  };
  return (
    <>
      {all.map(({ v, w }) => (
        <iframe
          class="scan"
          style={`width:${w}px`}
          title=""
          aria-hidden="true"
          tabindex="-1"
          ref={(el) =>
            hear(el, (m) => {
              if (m.prints) take(v, w, m.prints);
            })
          }
          src={src(
            v,
            untrack(() => worn(c)),
            { all: "1" },
          )}
        />
      ))}
    </>
  );
}

const sign = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString("zh-CN")}`;
const One = ({ a }: { a: ApiChange }) => (
  <section class="export">
    <h3>
      {a.what === "removed" ? (
        <code>{a.name}</code>
      ) : (
        <a href={`/api/${a.name}`}>
          <code>{a.kind === "component" ? `<${a.name}>` : a.name}</code>
        </a>
      )}
      <span class="quiet">
        {what(a.what)}
        {KIND[a.kind]}
      </span>
    </h3>
    {a.lines.length > 0 && <Lines of={a.lines} />}
  </section>
);

export function ChangeOne({ d, version }: { d: SiteData; version: string }) {
  const c = d.changes.find((x) => x.version === version) ?? notFound(),
    all = c.sizes.find((s) => s.name === "everything"),
    rest = c.api.filter((a) => !a.care),
    untold = c.api.filter((a) => !a.told),
    can = d.frames.includes(c.from) && d.frames.includes(c.version);
  const known = tasks(c),
    look1 = known.filter((t) => !t.api),
    types = known.filter((t) => t.api),
    kept = `checked-${version}`;
  /** undefined while the two versions are being drawn, null when that did not work. */
  const found: Signal<Found[] | null | undefined> = signal(can ? undefined : null),
    done = signal(new Set((store.get(kept) ?? "").split(" ").filter(Boolean)));
  const changed = () => found.value ?? [];
  // a part that looks different and that no point of CHANGES.md names is a thing to look at too
  const seen = (): Task[] => [
    ...look1,
    ...[
      ...new Set(
        changed()
          .map((f) => pagesOf(f.print.part, f.print.state).map((p) => p.id))
          .filter((on) => !look1.some((t) => t.part && on.includes(t.part)))
          .map((on) => on[0] ?? ""),
      ),
    ]
      .filter(Boolean)
      .map(
        (id): Task => ({
          key: `look-${id}`,
          part: id,
          name: PART_PAGES.find((p) => p.id === id)?.title ?? id,
          says: ["样子和以前不一样，CHANGES.md 里没有写。"],
        }),
      ),
  ];
  const every = () => [...seen(), ...types],
    ticked = () => every().filter((t) => done.value.has(t.key)).length;
  const tick = (key: string, on: boolean) => {
    const next = new Set(done.peek());
    if (on) next.add(key);
    else next.delete(key);
    done.value = next;
    store.set(kept, [...next].join(" "));
  };
  // another look, and the versions are compared again in it
  let first = true;
  effect(() => {
    void look.value;
    if (first) first = false;
    else if (can) found.value = undefined;
  });
  const Item = ({ t, code, children }: { t: Task; code?: boolean; children?: Child }) => (
    <li class="d-item" data-done={() => String(done.value.has(t.key))}>
      <label>
        <input
          type="checkbox"
          checked={done.peek().has(t.key)}
          onChange={(e) => tick(t.key, e.currentTarget.checked)}
        />
        <b>{code ? <code>{t.name}</code> : t.name}</b>
      </label>
      <div class="d-says">
        {t.says.length ? (
          t.says.map((s) => <Html html={read(s, d.repo).html} />)
        ) : (
          <p>CHANGES.md 里没有写它。</p>
        )}
        {t.part && (
          <p>
            <a href={`/${t.part}`}>打开{PART_PAGES.find((p) => p.id === t.part)?.title}</a>
          </p>
        )}
      </div>
      {children && <div class="d-proof">{children}</div>}
    </li>
  );
  const Look = ({ t }: { t: Task }) => {
    const mine = changed().filter((f) =>
        pagesOf(f.print.part, f.print.state).some((p) => p.id === t.part),
      ),
      at = signal(0);
    return (
      mine.length > 0 && (
        <>
          {mine.length > 1 && (
            <label class="pick">
              <span>{mine.length} 个状态不一样</span>
              <select
                onChange={(e) => {
                  at.value = Number(e.currentTarget.value);
                }}
              >
                {mine.map((f, i) => (
                  <option value={String(i)}>{stateName(f.print.state)}</option>
                ))}
              </select>
            </label>
          )}
          {() => <Two c={c} f={mine[at.value]} />}
        </>
      )
    );
  };
  const name = versionName(version);
  return (
    <div class="w d-one d-changes">
      <label class="pick d-version">
        <span>版本</span>
        <select
          onChange={(e) => {
            location.href = address.href(`/changes/${e.currentTarget.value}`);
          }}
        >
          {d.changes.map((x) => (
            <option value={x.version} selected={x === c}>
              {versionName(x.version)}
            </option>
          ))}
        </select>
      </label>
      <Head
        title={() => {
          const n = every().length,
            left = n - ticked();
          return !n ? (
            <>
              <span>{name}，</span>
              <span class="dim">不用改旧代码。</span>
            </>
          ) : left ? (
            <>
              <span>{name}，</span>
              <span class="dim">还有 {left} 件事要核对。</span>
            </>
          ) : (
            <>
              <span>{name}，</span>
              <span class="dim">{n} 件事都核对过了。</span>
            </>
          );
        }}
      >
        {name} 和{versionName(c.from)}相比，
        {c.api.length
          ? `${c.api.length} 处接口有改动${types.length ? `，其中 ${types.length} 处可能要改代码` : ""}`
          : "接口没有改动"}
        。看过一条勾一条，在这个浏览器里下次打开还在。
        {c.pending && `${name} 还没打标签，内容可能还会变。`}
      </Head>
      <div class="d-progress">
        <div
          role="progressbar"
          aria-label="已核对"
          aria-valuemin="0"
          aria-valuemax={() => every().length}
          aria-valuenow={ticked}
        >
          <span
            style={() => `width:${every().length ? (ticked() / every().length) * 100 : 100}%`}
          />
        </div>
        <span>
          {ticked} / {() => every().length}
        </span>
      </div>
      {() =>
        found.value === undefined && (
          <Scan
            c={c}
            done={(f) => {
              found.value = f;
            }}
          />
        )
      }
      <section>
        <div class="sec-head">
          <h2 id="look">看得出来的</h2>
          {can && (
            <div class="picks">
              <Picks />
            </div>
          )}
        </div>
        {() =>
          can &&
          worn(c) !== look.value.ui && (
            <p>
              {versionName(c.from)}还没有 {look.value.ui} 这套主题，下面用两个版本都有的 {worn(c)}{" "}
              比。
            </p>
          )
        }
        <p class="d-state" role="status">
          {() => {
            const f = found.value;
            return f === undefined
              ? "正在比较两个版本的样子。"
              : f === null
                ? "两个版本没有都画出来，没法比较样子。刷新页面再试。"
                : changed().length
                  ? `两个版本都有的状态里，${changed().length} 个看起来不一样，电脑和手机的宽度都比过。`
                  : "两个版本都有的状态，在电脑和手机的宽度下看起来都一样。";
          }}
        </p>
        <ul class="d-items">
          {() =>
            seen().map((t) => (
              <Item t={t} code={!!look1.includes(t)}>
                {Look({ t })}
              </Item>
            ))
          }
        </ul>
      </section>
      {types.length > 0 && (
        <section>
          <h2 id="care">写代码时才看得出来的</h2>
          <p>
            删掉的、变成必填的和类型变了的。类型变了不一定要改旧代码，工具判断不了，所以列在这里。
          </p>
          <ul class="d-items">
            {types.map((t) => (
              <Item t={t} code>
                <Lines of={t.api!.lines} />
              </Item>
            ))}
          </ul>
        </section>
      )}
      {(c.states.length > 0 || rest.length > 0) && (
        <section>
          <h2 id="new">新增的，不用核对</h2>
          {c.states.length > 0 && can && (
            <ul class="d-new">
              {c.states.map((s) => {
                const [part, state] = [s.slice(0, s.indexOf("/")), s.slice(s.indexOf("/") + 1)];
                return (
                  <li>
                    <Drawn
                      version={c.version}
                      ui={untrack(() => look.value.ui)}
                      f={{ print: { part, state } as Print }}
                    />
                    <b>{stateName(state)}</b>
                    <a href={`/${part}`}>{PART_PAGES.find((p) => p.id === part)?.title}</a>
                  </li>
                );
              })}
            </ul>
          )}
          {rest.length > 0 && (
            <details class="d-fold">
              <summary>{rest.length} 处接口改动，不影响已经写好的代码</summary>
              {rest.map((a) => (
                <One a={a} />
              ))}
            </details>
          )}
        </section>
      )}
      <section>
        <h2 id="notes">这一版的说明</h2>
        {c.notes ? (
          <Text html={read(c.notes, d.repo).html} />
        ) : (
          <p>CHANGES.md 里还没有写这一版。</p>
        )}
        {untold.length > 0 && c.notes && (
          <p>
            说明里没写到：
            {untold.map((a, i) => (
              <>
                {i > 0 && "、"}
                <code>{a.name}</code>
              </>
            ))}
            。
          </p>
        )}
      </section>
      {(c.vars.length > 0 || c.sizes.length > 0 || c.pulls.length > 0) && (
        <section>
          <h2 id="rest">其他</h2>
          {c.vars.length > 0 && (
            <details class="d-fold">
              <summary>{c.vars.length} 个样式变量</summary>
              <Lines of={c.vars} />
            </details>
          )}
          {c.sizes.length > 0 && (
            <details class="d-fold">
              <summary>
                体积{all?.was && all.now ? `：全部打包 ${sign(all.now - all.was)} B（gzip）` : ""}
              </summary>
              <div class="scroll" tabindex="0" role="group" aria-label="体积">
                <table class="list">
                  <thead>
                    <tr>
                      <th>部分</th>
                      <th class="n">之前</th>
                      <th class="n">现在</th>
                      <th class="n">变化（字节）</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.sizes.map((s) => (
                      <tr>
                        <th scope="row">
                          {s.name === "everything" ? "全部" : <code>{s.name}</code>}
                        </th>
                        <td class="n">{s.was?.toLocaleString("zh-CN") ?? "–"}</td>
                        <td class="n">{s.now?.toLocaleString("zh-CN") ?? "–"}</td>
                        <td class="n">
                          {s.was === null ? "新增" : s.now === null ? "删掉" : sign(s.now - s.was)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          {c.pulls.length > 0 && (
            <details class="d-fold">
              <summary>{c.pulls.length} 个 PR</summary>
              <ul class="pulls">
                {c.pulls.map((p) => (
                  <li>
                    <a href={`${d.repo}/pull/${p.number}`}>#{p.number}</a> {p.title}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
