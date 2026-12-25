/** What a version changed: its words in CHANGES.md, what looks different, the exports, variables and sizes. */
import { appUrl, effect, listen, notFound, onCleanup, PageHead, setParam, signal, Skeleton, type Signal } from "dicra";
import type { FrameSays, Print } from "./frame";
import { KIND, Lines, look, Page, Picks, read, Text, versionName, what, type Part } from "./lib";
import type { ApiChange, Change, SiteData } from "./model";
import { PART_PAGES, stateName } from "./parts";

const cares = (c: Change) => c.api.filter((a) => a.care);

export const ChangeList = ({ d }: { d: SiteData }) => <Page parts={[]} head={<PageHead title="更改">每个版本和上一个版本的对比，从两个版本的源码算出来。</PageHead>}>
  <div class="scroll" tabindex="0" role="group" aria-label="版本"><table class="list">
    <thead><tr><th>版本</th><th>日期</th><th class="n">要核对</th><th class="n">接口改动</th><th class="n">变量</th><th class="n">PR</th></tr></thead>
    <tbody>{d.changes.map((c) => <tr><th scope="row"><a href={`/changes/${c.version}`}>{versionName(c.version)}</a></th><td>{c.day}</td><td class="n">{cares(c).length}</td><td class="n">{c.api.length}</td><td class="n">{c.vars.length}</td><td class="n">{c.pulls.length}</td></tr>)}</tbody>
  </table></div>
</Page>;

/** A version's frame. The answer comes as a message: some hosts keep a frame's document out of reach. */
function hear(el: HTMLIFrameElement, fn: (m: FrameSays) => void) {
  listen(window, "message", (e) => { const m = (e as MessageEvent).data as FrameSays | null; if ((e as MessageEvent).source === el.contentWindow && m?.from === "dicra-frame") fn(m); });
}
const src = (version: string, more: Record<string, string>) => `./v/${version}/index.html#${new URLSearchParams({ ...look.peek(), ...more })}`;

interface Found { print: Print; what: Change["api"][number]["what"]; how: string }
const HOW = ["文字或结构", "位置或大小", "颜色或字体"];
const id = (p: Print) => `${p.part}/${p.state}`;
function compare(was: Print[], now: Print[]): Found[] {
  const before = new Map(was.map((p) => [id(p), p])), after = new Set(now.map(id));
  return [
    ...now.flatMap((p): Found[] => { const a = before.get(id(p)); if (!a) return [{ print: p, what: "added", how: "" }]; const how = HOW.filter((_, i) => a.is[i] !== p.is[i]); return how.length ? [{ print: p, what: "changed", how: how.join("、") }] : []; }),
    ...was.filter((p) => !after.has(id(p))).map((p): Found => ({ print: p, what: "removed", how: "" })),
  ];
}
const partName = (p: Print) => PART_PAGES.find((x) => x.id === p.part)?.title ?? p.title;

/** One version of a state. */
const Drawn = ({ version, f }: { version: string; f: Found }) => <iframe title={`${versionName(version)}：${stateName(f.print.state)}`} ref={(el) => hear(el, (m) => { if (m.height) el.style.height = `${m.height}px`; })} src={src(version, { part: f.print.part, state: f.print.state })} />;

type Way = "side" | "over";
/** The two versions of a state: beside one another, or the new one over the old with an edge to drag. */
function Two({ c, f, way }: { c: Change; f: Found; way: Signal<Way> }) {
  const both = f.what === "changed", at = signal(50);
  const View = ({ version, there }: { version: string; there: boolean }) => <figure><figcaption>{versionName(version)}</figcaption>{there ? <Drawn version={version} f={f} /> : <p class="none">这个版本没有它</p>}</figure>;
  return <>
    <div class="shown-head"><h3>{partName(f.print)}：{stateName(f.print.state)}</h3>
      {both && <div class="ways" role="group" aria-label="怎么对比">{(["side", "over"] as const).map((w) => <button type="button" aria-pressed={() => way.value === w} onClick={() => { way.value = w; setParam("way", w === "over" ? w : null); }}>{w === "side" ? "并排" : "重叠"}</button>)}</div>}</div>
    <p class="quiet">{both ? `不同的是${f.how}` : f.what === "added" ? "新增的状态" : "删掉的状态"}</p>
    {() => both && way.value === "over"
      ? <div class="over" style={() => `--at:${at.value}%`}><div class="over-two"><Drawn version={c.from} f={f} /><div class="over-new"><Drawn version={c.version} f={f} /></div></div>
        <label class="over-edge"><span>{versionName(c.version)}</span><input type="range" min="0" max="100" value={at.peek()} aria-label={`露出多少“${versionName(c.version)}”`} onInput={(e) => { at.value = Number(e.currentTarget.value); }} /><span>{versionName(c.from)}</span></label></div>
      : <div class="pair" data-wide={f.print.wide}><View version={c.from} there={f.what !== "added"} /><View version={c.version} there={f.what !== "removed"} /></div>}
  </>;
}

/** Both versions draw every state out of sight and send a print of each; those that differ can be looked at. */
function Seen({ c, tell }: { c: Change; tell: (n: number) => void }) {
  // the state being looked at is in the address, to come back to or to send
  const asked = appUrl().searchParams;
  const got = signal<Record<string, Print[]>>({}), late = signal(false), open: Signal<Found | null> = signal(null), found = signal<Found[] | null>(null), way = signal<Way>(asked.get("way") === "over" ? "over" : "side");
  const timer = setTimeout(() => { late.value = true; }, 20_000);
  onCleanup(() => clearTimeout(timer));
  effect(() => {
    const a = got.value[c.from], b = got.value[c.version];
    if (a && b) { found.value = compare(a, b); open.value = found.peek()!.find((f) => id(f.print) === asked.get("state")) ?? found.peek()![0] ?? null; tell(found.peek()!.length); }
  });
  const Scan = ({ version }: { version: string }) => <iframe class="scan" title="" aria-hidden="true" tabindex="-1" ref={(el) => hear(el, (m) => { if (m.prints) got.value = { ...got.peek(), [version]: m.prints }; })} src={src(version, { all: "1" })} />;
  return <>
    {() => !found.value && <><Scan version={c.from} /><Scan version={c.version} /></>}
    {() => {
      const list = found.value;
      if (!list) return late.value ? <p role="alert">两个版本没有都画出来，所以没法比较。刷新页面再试。</p> : <Skeleton lines={3} label="正在比较两个版本的样子" />;
      const all = got.peek()[c.version].length;
      if (!list.length) return <p class="compared">{all} 个状态，两个版本看起来都一样。</p>;
      return <div class="seen">
        <div><p class="compared">{all} 个状态里有 {list.length} 个不一样。</p><ul class="found">{list.map((f) => <li><button type="button" aria-pressed={() => open.value === f} onClick={() => { open.value = f; setParam("state", id(f.print)); }}><span>{stateName(f.print.state)}</span><small>{partName(f.print)}，{what(f.what)}</small></button></li>)}</ul></div>
        <div class="shown" aria-live="polite">{() => open.value && <Two c={c} f={open.value} way={way} />}</div>
      </div>;
    }}
  </>;
}

const One = ({ a, told }: { a: ApiChange; told: boolean }) => <section class="export">
  <h3 id={`api-${a.name}`}>{a.what === "removed" ? <code>{a.name}</code> : <a href={`/api/${a.name}`}><code>{a.kind === "component" ? `<${a.name}>` : a.name}</code></a>}<span class="quiet">{what(a.what)}{KIND[a.kind]}</span>{told && !a.told && <span class="quiet">说明里没写</span>}</h3>
  {a.lines.length > 0 && <Lines of={a.lines} />}
</section>;

export function ChangeOne({ d, version }: { d: SiteData; version: string }) {
  const c = d.changes.find((x) => x.version === version) ?? notFound(), all = c.sizes.find((s) => s.name === "everything"), care = cares(c), rest = c.api.filter((a) => !a.care), untold = c.api.filter((a) => !a.told).length;
  const seen = signal<string>("比较中"), can = d.frames.includes(c.from) && d.frames.includes(c.version), sign = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString("zh-CN")}`;
  const under = (list: ApiChange[]) => list.map((a) => ({ id: `api-${a.name}`, label: <code>{a.name}</code> }));
  const parts: Part[] = [
    { id: "notes", label: "说明" }, { id: "look", label: "样子" },
    ...(care.length ? [{ id: "care", label: "要核对的接口", under: under(care) }] : []), ...(rest.length ? [{ id: "rest", label: "其他接口改动", under: under(rest) }] : []),
    ...(c.vars.length ? [{ id: "vars", label: "样式变量" }] : []), ...(c.sizes.length ? [{ id: "sizes", label: "体积" }] : []), ...(c.pulls.length ? [{ id: "pulls", label: "PR" }] : []),
  ];
  return <Page parts={parts} head={<>
    <PageHead title={version === "next" ? "还没发布的更改" : `${version} 的更改`} back={{ href: "/changes", label: "更改" }}>和“{versionName(c.from)}”相比，截至 {c.day}</PageHead>
    <dl class="sums">
      <div data-lead><dt>要核对的接口</dt><dd>{care.length ? <a href="#care">{care.length}</a> : "0"}</dd></div>
      <div><dt>其他接口改动</dt><dd>{rest.length ? <a href="#rest">{rest.length}</a> : "0"}</dd></div>
      <div><dt>样子不同的状态</dt><dd>{can ? <a href="#look">{() => seen.value}</a> : "没法比较"}</dd></div>
      <div><dt>全部打包（gzip）</dt><dd>{all?.now && all.was ? <a href="#sizes">{sign(all.now - all.was)} B</a> : "没有变"}</dd></div>
    </dl>
  </>}>
    <h2 id="notes">说明</h2>
    {c.notes ? <Text html={read(c.notes, d.repo).html} /> : <p>CHANGES.md 里还没有写这一版。</p>}
    {untold > 0 && <p class="untold">{untold === c.api.length ? `${untold} 处接口改动，说明里都没写。` : `有 ${untold} 处接口改动说明里没写，下面标了出来。`}</p>}
    <div class="sec-head"><h2 id="look">样子</h2>{can && <Picks />}</div>
    {can ? () => { void look.value; seen.value = "比较中"; return <Seen c={c} tell={(n) => { seen.value = String(n); }} />; } : <p>有一个版本没有组件展示页，没法比较。</p>}
    {care.length > 0 && <><h2 id="care">要核对的接口</h2><p>删掉的、变成必填的和类型变了的。类型变了不一定要改旧代码，工具判断不了，所以列在这里。</p>{care.map((a) => <One a={a} told={untold < c.api.length} />)}</>}
    {rest.length > 0 && <><h2 id="rest">其他接口改动</h2><p>不影响已经写好的代码。</p>{rest.map((a) => <One a={a} told={untold < c.api.length} />)}</>}
    {!c.api.length && <><h2>接口</h2><p>没有改动。</p></>}
    {c.vars.length > 0 && <><h2 id="vars">样式变量</h2><Lines of={c.vars} /></>}
    {c.sizes.length > 0 && <><h2 id="sizes">体积</h2><div class="scroll" tabindex="0" role="group" aria-label="体积"><table class="list"><thead><tr><th>部分</th><th class="n">之前</th><th class="n">现在</th><th class="n">变化（字节）</th></tr></thead>
      <tbody>{c.sizes.map((s) => <tr><th scope="row">{s.name === "everything" ? "全部" : <code>{s.name}</code>}</th><td class="n">{s.was?.toLocaleString("zh-CN") ?? "–"}</td><td class="n">{s.now?.toLocaleString("zh-CN") ?? "–"}</td><td class="n">{s.was === null ? "新增" : s.now === null ? "删掉" : sign(s.now - s.was)}</td></tr>)}</tbody></table></div></>}
    {c.pulls.length > 0 && <><h2 id="pulls">PR</h2><ul class="pulls">{c.pulls.map((p) => <li><a href={`${d.repo}/pull/${p.number}`}>#{p.number}</a> {p.title}</li>)}</ul></>}
  </Page>;
}
