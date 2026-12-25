/** A component's page: every state of the gallery with its code, how it is used, what it takes, its variables. */
import { PageHead } from "dicra";
import { PARTS, type State } from "../examples/gallery/parts";
import { Code, KIND, kb, Members, Page, Picks, Prose, Specimen, type Part } from "./lib";
import type { Code as Source, SiteData } from "./model";
import { PART_PAGES, stateName, type PartPage } from "./parts";

const Plate = ({ s, id, code }: { s: State; id: string; code?: Source }) => (
  <figure class="plate" id={id} data-wide={s.wide}>
    <Specimen>{s.draw()}</Specimen>
    <figcaption>{code ? <details><summary><span>{stateName(s.name)}</span><span class="code-word">代码</span></summary><Code>{code.code}</Code>{code.uses && <><p>其中用到的</p><Code>{code.uses}</Code></>}</details> : stateName(s.name)}</figcaption>
  </figure>
);

/** Its exports: components first, then functions, then types. The props of a component are shown as the component's. */
export function exportsOf(p: PartPage, d: SiteData) {
  const order = ["component", "function", "value", "type"];
  return Object.entries(d.api).filter(([name, e]) => (p.files.includes(e.file) || p.also?.includes(name)) && !(name.endsWith("Props") && d.api[name.slice(0, -5)]?.kind === "component")).sort(([, a], [, b]) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/** The size of a part as a scale bar: the same length for a byte on every page, so two of them can be compared by eye. */
export const Scale = ({ p, d }: { p: PartPage; d: SiteData }) => {
  const most = Math.max(...PART_PAGES.map((x) => d.sizes[x.size])), size = d.sizes[p.size];
  return <span class="scale"><i style={`width:${(size / most) * 100}%`} aria-hidden="true" /><span>{kb(size)}</span></span>;
};

export function PartView({ p, d }: { p: PartPage; d: SiteData }) {
  const states = PARTS.find((x) => x.id === p.id)?.states ?? [], vars = p.shapes.flatMap((s) => d.vars[s] ?? []), heads = p.files.filter((f) => d.heads[f]), all = exportsOf(p, d);
  const changed = d.changes[0]?.api.filter((c) => all.some(([name]) => name === c.name)) ?? [], label = (name: string) => (d.api[name].kind === "component" ? `<${name}>` : name);
  const parts: Part[] = [
    ...(states.length ? [{ id: "states", label: "状态", under: states.map((s, i) => ({ id: `state-${i}`, label: stateName(s.name) })) }] : []),
    ...(heads.length ? [{ id: "use", label: "用法" }] : []),
    { id: "api", label: "接口", under: all.map(([name]) => ({ id: `api-${name}`, label: <code>{label(name)}</code> })) },
    ...(vars.length ? [{ id: "vars", label: "样式变量" }] : []),
  ];
  return <Page parts={parts} head={<>
    <PageHead title={p.title}>{p.about}</PageHead>
    <dl class="label"><div><dt>单独打包（gzip，含核心）</dt><dd><Scale p={p} d={d} /></dd></div>{changed.length > 0 && <div><dt>{d.changes[0].version === "next" ? "还没发布的改动" : `${d.changes[0].version} 的改动`}</dt><dd><a href={`/changes/${d.changes[0].version}`}>{changed.length} 处接口</a></dd></div>}</dl>
  </>}>
    {states.length > 0 && <><div class="sec-head"><h2 id="states">状态</h2><Picks /></div><div class="plates">{states.map((s, i) => <Plate s={s} id={`state-${i}`} code={d.code[p.id]?.[s.name]} />)}</div></>}
    {heads.length > 0 && <><h2 id="use">用法</h2>{heads.map((f) => <>{heads.length > 1 && <h3><code>{f}</code></h3>}<Prose text={d.heads[f]} /></>)}</>}
    <h2 id="api">接口</h2>
    {all.map(([name, e]) => <section class="export"><h3 id={`api-${name}`}><code>{label(name)}</code><span class="quiet">{KIND[e.kind]}</span></h3>{e.doc && <p lang="en">{e.doc}</p>}<Members of={e} /></section>)}
    {vars.length > 0 && <><h2 id="vars">样式变量</h2><p>只改这一个组件时设置它们，没设置就用全局变量。写法见<a href="/themes">主题</a>。</p><ul class="names">{vars.map((v) => <li><code>{v}</code></li>)}</ul></>}
  </Page>;
}
