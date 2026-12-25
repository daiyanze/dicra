/** A component's page: every state of the gallery with its code, what it takes, its variables. */
import { Badge, PageHead } from "dicra";
import { PARTS, type State } from "../examples/gallery/parts";
import { Code, KIND, Members } from "./lib";
import type { Code as Source, SiteData } from "./model";
import type { PartPage } from "./parts";

const Shown = ({ s, code }: { s: State; code?: Source }) => (
  <figure class="state" data-wide={s.wide}>
    <figcaption>{s.name}</figcaption>
    {s.draw()}
    {code && <details class="code-under"><summary>代码</summary><Code>{code.code}</Code>{code.uses && <><p>其中用到的</p><Code>{code.uses}</Code></>}</details>}
  </figure>
);

/** Its exports: components first, then functions, then types. The props of a component are shown as the component's. */
export function exportsOf(p: PartPage, d: SiteData) {
  const order = ["component", "function", "value", "type"];
  return Object.entries(d.api).filter(([name, e]) => (p.files.includes(e.file) || p.also?.includes(name)) && !(name.endsWith("Props") && d.api[name.slice(0, -5)]?.kind === "component")).sort(([, a], [, b]) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

export function PartView({ p, d }: { p: PartPage; d: SiteData }) {
  const states = PARTS.find((x) => x.id === p.id)?.states ?? [], vars = p.shapes.flatMap((s) => d.vars[s] ?? []), heads = p.files.filter((f) => d.heads[f]);
  const changed = d.changes[0]?.api.filter((c) => exportsOf(p, d).some(([name]) => name === c.name)) ?? [];
  return <>
    <PageHead title={p.title}>{p.about}</PageHead>
    {changed.length > 0 && <p><Badge tone="warn">有改动</Badge> 这一版动了 {changed.map((c, i) => <>{i > 0 && "、"}<code>{c.name}</code></>)}，<a href={`/changes/${d.changes[0].version}`}>看改了什么</a></p>}
    {states.length > 0 && <div class="states">{states.map((s) => <Shown s={s} code={d.code[p.id]?.[s.name]} />)}</div>}
    {heads.map((f) => <><h2 class="sec">源码里的说明 <span class="quiet">src/{f}</span></h2><Code>{d.heads[f]}</Code></>)}
    <h2 class="sec">接口</h2>
    {exportsOf(p, d).map(([name, e]) => <section><h3 class="name-of" id={`api-${name}`}><code>{e.kind === "component" ? `<${name}>` : name}</code><Badge>{KIND[e.kind]}</Badge></h3>{e.doc && <p>{e.doc}</p>}<Members of={e} /></section>)}
    {vars.length > 0 && <><h2 class="sec">样式变量</h2><p class="quiet">只想改这一个组件时设置它们；没设置就用全局变量。用法见<a href="/themes">主题</a>。</p><p class="row">{vars.map((v) => <code>{v}</code>)}</p></>}
  </>;
}
