/** A component's page: an example to change with its code, every state of the gallery, how it is used, what it takes, its variables. */
import { signal, type Child } from "dicra";
import { PARTS, type State } from "../examples/gallery/parts";
import { pageForAI } from "./ai";
import { Code, ForAI, Head, KIND, Members, Page, Picks, Prose, Scale, Specimen, versionName, type Beside, type Part } from "./lib";
import type { Code as Source, SiteData } from "./model";
import { PART_PAGES, stateName, type PartPage } from "./parts";
import { PLAYS, type Play, type Values } from "./play";

const Plate = ({ s, code }: { s: State; code?: Source }) => (
  <figure class="plate" data-wide={s.wide}>
    <Specimen>{s.draw()}</Specimen>
    <figcaption>{code ? <details><summary><span>{stateName(s.name)}</span><span class="code-word">代码</span></summary><Code>{code.code}</Code>{code.uses && <><p>其中用到的</p><Code>{code.uses}</Code></>}</details> : stateName(s.name)}</figcaption>
  </figure>
);

/** Its exports: components first, then functions, then types. The props of a component are shown as the component's. */
export function exportsOf(p: PartPage, d: SiteData) {
  const order = ["component", "function", "value", "type"], named = p.names.split(", "), at = (name: string) => (named.includes(name) ? named.indexOf(name) : named.length);
  return Object.entries(d.api).filter(([name, e]) => (p.files.includes(e.file) || p.also?.includes(name)) && !(name.endsWith("Props") && d.api[name.slice(0, -5)]?.kind === "component")).sort(([x, a], [y, b]) => order.indexOf(a.kind) - order.indexOf(b.kind) || at(x) - at(y));
}
/** The components, those the newest version changed marked with its number. */
export function components(d: SiteData, open?: { p: PartPage; parts: Part[] }): { list: Beside[]; note: Child } {
  const c = d.changes[0], list = PART_PAGES.map((p): Beside => ({ href: `/${p.id}`, label: p.title, ...(exportsOf(p, d).some(([name]) => c?.api.some((a) => a.name === name)) ? { mark: versionName(c.version) } : {}), ...(open?.p === p ? { parts: open.parts } : {}) }));
  return { list, note: list.some((l) => l.mark) && <p class="d-note"><a href={`/changes/${c.version}`}>{versionName(c.version)}</a> 是这一版动过的</p> };
}

const Stage = ({ live, code, children, first }: { live: () => Child; code: () => Child; children: Child; /** The settings come before what they change, on a narrow screen. */ first?: boolean }) => (
  <section id="try" aria-label="试一试"><div class="d-stage" data-first={first}><Specimen>{live}</Specimen><div class="d-panel">{children}<div class="d-looks"><Picks /></div></div></div><div class="d-code">{code}</div></section>
);
/** One of several, side by side. */
const Choice = ({ label, of, now, set }: { label: string; of: readonly (readonly [string, string])[]; now: () => string; set: (v: string) => void }) => (
  <div class="d-choice" role="group" aria-label={label}><span>{label}</span><div>{of.map(([v, l]) => <button type="button" aria-pressed={() => String(now() === v)} onClick={() => set(v)}>{l}</button>)}</div></div>
);
function Try({ play }: { play: Play }) {
  const v = signal<Values>(play.first), set = (k: string, to: string) => { v.value = { ...v.peek(), [k]: to }; };
  return <Stage live={() => play.draw(v.value)} code={() => <Code>{play.code(v.value)}</Code>}>
    {play.settings.map((s) => "of" in s ? <Choice label={s.label} of={s.of} now={() => v.value[s.key]} set={(to) => set(s.key, to)} />
      : <label class="d-check"><input type="checkbox" checked={!!play.first[s.key]} onChange={(e) => set(s.key, e.currentTarget.checked ? "1" : "")} /><span>{s.label}<code>{s.code}</code></span></label>)}
  </Stage>;
}
/** A component without settings of its own here: its states, one at a time. */
function States({ states, code }: { states: State[]; code: Record<string, Source> }) {
  const at = signal(states[0]);
  return <Stage first live={() => at.value.draw()} code={() => { const c = code[at.value.name]; return c && <><Code>{c.code}</Code>{c.uses && <details><summary>其中用到的</summary><Code>{c.uses}</Code></details>}</>; }}>
    <div class="d-choice" data-long role="group" aria-label="状态"><span>状态</span><div>{states.map((s) => <button type="button" aria-pressed={() => String(at.value === s)} onClick={() => { at.value = s; }}>{stateName(s.name)}</button>)}</div></div>
  </Stage>;
}

export function PartView({ p, d }: { p: PartPage; d: SiteData }) {
  const states = PARTS.find((x) => x.id === p.id)?.states ?? [], play = PLAYS[p.id], vars = p.shapes.flatMap((s) => d.vars[s] ?? []), heads = p.files.filter((f) => d.heads[f]), all = exportsOf(p, d), c = d.changes[0];
  const label = (name: string) => (d.api[name].kind === "component" ? `<${name}>` : name), lines = (name: string) => c?.api.find((a) => a.name === name)?.lines, fresh = (name: string) => c?.api.find((a) => a.name === name)?.what === "added";
  const own = all.filter(([, e]) => e.kind === "component"), more = all.filter(([, e]) => e.kind !== "component"), added = (name: string) => fresh(name) && <a href={`/changes/${c.version}`}>{versionName(c.version)} 新增</a>;
  const parts: Part[] = [
    ...(states.length ? [{ id: "try", label: "试一试" }] : []), ...(play ? [{ id: "states", label: "每种状态" }] : []), ...(heads.length ? [{ id: "use", label: "用法" }] : []),
    ...(own.length ? [{ id: "api", label: "参数" }] : []), ...(more.length ? [{ id: "more", label: "一起用的" }] : []), ...(vars.length ? [{ id: "vars", label: "样式变量" }] : []),
  ];
  return <Page label="组件" {...components(d, { p, parts })}>
    <Head title={p.title} code={p.names.split(", ").map((n) => (d.api[n]?.kind === "component" ? `<${n}>` : n)).join(" ")} under={<ForAI text={() => pageForAI(p, d, all, stateName)} />} facts={<Scale p={p} d={d} />}>{p.about}</Head>
    {play ? <Try play={play} /> : states.length > 0 && <States states={states} code={d.code[p.id] ?? {}} />}
    {play && <><h2 id="states">每种状态</h2><div class="plates">{states.map((s) => <Plate s={s} code={d.code[p.id]?.[s.name]} />)}</div></>}
    {heads.length > 0 && <><h2 id="use">用法</h2>{heads.map((f) => <>{heads.length > 1 && <h3><code>{f}</code></h3>}<Prose text={d.heads[f]} /></>)}</>}
    {own.length > 0 && <><h2 id="api">参数</h2>{own.map(([name, e]) => <section class="export"><h3 id={`api-${name}`}><code>{label(name)}</code>{added(name)}</h3>{e.doc && <p lang="en">{e.doc}</p>}<Members of={e} lines={lines(name)} version={c?.version} /></section>)}</>}
    {more.length > 0 && <><h2 id="more">一起用的</h2><div class="d-more">{more.map(([name, e]) => <details id={`api-${name}`}><summary><code class="d-strong">{name}</code><span class="quiet">{KIND[e.kind]}</span>{added(name)}{e.doc && <span lang="en">{e.doc}</span>}</summary><Members of={e} lines={lines(name)} version={c?.version} /></details>)}</div></>}
    {vars.length > 0 && <><h2 id="vars">样式变量</h2><p>只改这一个组件时设置它们，没设置就用全局变量。写法见<a href="/themes">主题</a>。</p><ul class="names">{vars.map((v) => <li><code>{v}</code></li>)}</ul></>}
  </Page>;
}
