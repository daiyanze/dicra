/** What a version changed: its words in CHANGES.md, what looks different, the exports, variables and sizes. */
import { Badge, Button, Card, effect, listen, notFound, onCleanup, PageHead, signal, Skeleton, StatCard, type Signal } from "dicra";
import type { FrameSays, Print } from "./frame";
import { KIND, Lines, look, Text, versionName, what } from "./lib";
import type { ApiChange, Change, SiteData } from "./model";

export const ChangeList = ({ d }: { d: SiteData }) => <>
  <PageHead title="更改">每个版本和上一个版本的对比。接口、变量和体积是从两个版本的源码算出来的，说明来自 CHANGES.md。</PageHead>
  <div class="scroll"><table class="list">
    <thead><tr><th>版本</th><th>日期</th><th>接口</th><th>请核对</th><th>变量</th><th>PR</th></tr></thead>
    <tbody>{d.changes.map((c) => <tr><th scope="row"><a href={`/changes/${c.version}`}>{versionName(c.version)}</a></th><td>{c.day}</td><td>{c.api.length}</td><td>{c.api.filter((a) => a.care).length}</td><td>{c.vars.length}</td><td>{c.pulls.length}</td></tr>)}</tbody>
  </table></div>
</>;

/** A version's frame. The answer comes as a message: some hosts keep a frame's document out of reach. */
function hear(el: HTMLIFrameElement, fn: (m: FrameSays) => void) {
  listen(window, "message", (e) => { const m = (e as MessageEvent).data as FrameSays | null; if ((e as MessageEvent).source === el.contentWindow && m?.from === "dicra-frame") fn(m); });
}
const src = (version: string, more: Record<string, string>) => `./v/${version}/index.html#${new URLSearchParams({ ...look.peek(), ...more })}`;

interface Found { print: Print; what: Change["api"][number]["what"]; how: string }
const HOW = ["文字或结构", "位置或大小", "颜色或字体"];
function compare(was: Print[], now: Print[]): Found[] {
  const id = (p: Print) => `${p.part}/${p.state}`, before = new Map(was.map((p) => [id(p), p])), after = new Set(now.map(id));
  return [
    ...now.flatMap((p): Found[] => { const a = before.get(id(p)); if (!a) return [{ print: p, what: "added", how: "" }]; const how = HOW.filter((_, i) => a.is[i] !== p.is[i]); return how.length ? [{ print: p, what: "changed", how: how.join("、") }] : []; }),
    ...was.filter((p) => !after.has(id(p))).map((p): Found => ({ print: p, what: "removed", how: "" })),
  ];
}

const View = ({ version, f, there }: { version: string; f: Found; there: boolean }) => (
  <figure><figcaption>{versionName(version)}</figcaption>
    {there ? <iframe title={`${versionName(version)}：${f.print.state}`} ref={(el) => hear(el, (m) => { if (m.height) el.style.height = `${m.height + 2}px`; })} src={src(version, { part: f.print.part, state: f.print.state })} /> : <div class="none">这个版本没有它</div>}
  </figure>
);

/** Both versions draw every state out of sight and send a print of each; those that differ can be looked at side by side. */
function Seen({ c }: { c: Change }) {
  const got = signal<Record<string, Print[]>>({}), late = signal(false), open: Signal<Found | null> = signal(null), found = signal<Found[] | null>(null);
  const timer = setTimeout(() => { late.value = true; }, 20_000);
  onCleanup(() => clearTimeout(timer));
  effect(() => {
    const a = got.value[c.from], b = got.value[c.version];
    if (a && b) { found.value = compare(a, b); open.value = found.peek()![0] ?? null; }
  });
  const Scan = ({ version }: { version: string }) => <iframe class="scan" title="" aria-hidden="true" tabindex="-1" ref={(el) => hear(el, (m) => { if (m.prints) got.value = { ...got.peek(), [version]: m.prints }; })} src={src(version, { all: "1" })} />;
  return <>
    {() => !found.value && <><Scan version={c.from} /><Scan version={c.version} /></>}
    {() => {
      const list = found.value;
      if (!list) return late.value ? <p role="alert">两个版本没有都画出来，所以没法比较。刷新页面再试。</p> : <Skeleton lines={2} label="正在比较两个版本的样子" />;
      if (!list.length) return <p>组件展示页的 {got.peek()[c.version].length} 个状态，两个版本看起来都一样。</p>;
      return <>
        <p>组件展示页共 {got.peek()[c.version].length} 个状态，{list.length} 个有变化。点一个看新旧对比。</p>
        <ul class="found">{list.map((f) => <li><Button size="small" aria-pressed={() => open.value === f} onClick={() => { open.value = f; }}>{f.print.title}：{f.print.state}</Button></li>)}</ul>
      </>;
    }}
    <div aria-live="polite">{() => { const f = open.value; return f && <>
      <p class="row"><b>{f.print.title}：{f.print.state}</b><Badge tone={f.what === "added" ? "good" : "warn"}>{what(f.what)}</Badge>{f.how && <span class="quiet">不同的是{f.how}</span>}</p>
      <div class="pair" data-wide={f.print.wide}><View version={c.from} f={f} there={f.what !== "added"} /><View version={c.version} f={f} there={f.what !== "removed"} /></div>
    </>; }}</div>
  </>;
}

const One = ({ a }: { a: ApiChange }) => <section>
  <h3 class="name-of"><code>{a.kind === "component" ? `<${a.name}>` : a.name}</code><Badge tone={a.what === "added" ? "good" : a.what === "removed" ? "bad" : undefined}>{what(a.what)}{KIND[a.kind]}</Badge>{a.care && <Badge tone="warn">请核对</Badge>}{!a.told && <Badge>说明里没提到</Badge>}{a.what !== "removed" && <a href={`/api/${a.name}`}>现在的接口</a>}</h3>
  {a.lines.length > 0 && <Lines of={a.lines} first="名字" />}
</section>;

export function ChangeOne({ d, version }: { d: SiteData; version: string }) {
  const c = d.changes.find((x) => x.version === version) ?? notFound(), all = c.sizes.find((s) => s.name === "everything"), care = c.api.filter((a) => a.care).length;
  return <div class="stack">
    <PageHead title={version === "next" ? "还没发布的更改" : `${version} 的更改`} back={{ href: "/changes", label: "更改" }}>和“{versionName(c.from)}”相比，截至 {c.day}</PageHead>
    <div class="cards">
      <StatCard label="接口改动" value={String(c.api.length)} note={care ? `${care} 处请核对旧代码` : "旧代码不用改"} />
      <StatCard label="说明里没提到" value={String(c.api.filter((a) => !a.told).length)} note="接口改动里" />
      <StatCard label="全部打包（gzip）" value={all?.now ? `${all.now.toLocaleString("zh-CN")} B` : "没有变"} note={all?.now && all.was ? `${all.now > all.was ? "+" : ""}${(all.now - all.was).toLocaleString("zh-CN")} B` : undefined} />
    </div>
    <Card title="说明">{c.notes ? <Text md={c.notes} repo={d.repo} /> : <p class="quiet">CHANGES.md 里还没有写这一版。</p>}</Card>
    <Card title="看起来不同的地方">{d.frames.includes(c.from) && d.frames.includes(c.version) ? () => { void look.value; return <Seen c={c} />; } : <p>有一个版本没有组件展示页，没法比较。</p>}</Card>
    <Card title="接口">{c.api.length ? <><p class="quiet">“请核对”是删掉的、变成必填的，或者类型变了的。类型变了不一定要改代码，只是工具判断不了。</p>{c.api.map((a) => <One a={a} />)}</> : <p>没有改动。</p>}</Card>
    {c.vars.length > 0 && <Card title="样式变量"><Lines of={c.vars} first="变量" /></Card>}
    {c.sizes.length > 0 && <Card title="体积（gzip，字节）"><div class="scroll"><table class="list"><thead><tr><th>部分</th><th class="n">之前</th><th class="n">现在</th><th class="n">变化</th></tr></thead>
      <tbody>{c.sizes.map((s) => <tr><th scope="row">{s.name}</th><td class="n">{s.was ?? "–"}</td><td class="n">{s.now ?? "–"}</td><td class="n">{s.was === null ? "新增" : s.now === null ? "删掉" : `${s.now > s.was ? "+" : ""}${s.now - s.was}`}</td></tr>)}</tbody></table></div></Card>}
    {c.pulls.length > 0 && <Card title="包含的 PR"><ul>{c.pulls.map((p) => <li><a href={`${d.repo}/pull/${p.number}`}>#{p.number}</a> {p.title}</li>)}</ul></Card>}
  </div>;
}
