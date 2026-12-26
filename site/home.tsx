/** The first page: a page of orders taken apart, every component from the heaviest to the lightest, and what the newest version asks to look at. */
import { signal } from "dicra";
import { tasks } from "./changes";
import { Head, kb, Scale, Specimen } from "./lib";
import type { SiteData } from "./model";
import { board } from "./orders";
import { PART_PAGES } from "./parts";

const partOf = (id: string) => PART_PAGES.find((p) => p.id === id)!;

function Apart({ d }: { d: SiteData }) {
  const at = signal("DataTable");
  return <div class="d-apart">{board().map((b, i) => {
    const p = partOf(b.part), on = () => String(at.value === b.name);
    return <div class="d-piece" data-on={on}>
      <div class="d-shown" inert={b.still}><Specimen>{b.draw}</Specimen></div>
      <div class="d-tag"><button type="button" aria-pressed={on} onClick={() => { at.value = b.name; }}><span class="d-letter" aria-hidden="true">{"abcde"[i]}</span><span><b>{b.label}</b> <code>{b.name}</code></span><Scale p={p} d={d} /></button><p>{b.note}<a href={`/${p.id}`}>打开{p.title}</a></p></div>
    </div>;
  })}</div>;
}

export function Start({ d }: { d: SiteData }) {
  const c = d.changes[0], all = c?.sizes.find((s) => s.name === "everything"), most = Math.max(...PART_PAGES.map((p) => d.sizes[p.size])), n = c ? tasks(c).length : 0;
  return <>
    <div class="d-w">
      <Head title={<><span>做数据类网站的</span><span>前端框架</span></>} facts={<Install />}>JSX 直接生成 DOM，没有虚拟 DOM，也没有运行时依赖。全部打包 <span class="d-kbs">{kb(d.sizes.everything)}</span>（gzip）。</Head>
      <p class="d-lead">一张订单页，拆开看。每个部件都能用，旁边是单独打包它的体积（gzip，含核心）。</p>
      <Apart d={d} />
      <h2 id="components">组件，从重到轻</h2>
      <ul class="d-list">{[...PART_PAGES].sort((a, b) => d.sizes[b.size] - d.sizes[a.size]).map((p) => <li><a href={`/${p.id}`}><b>{p.title}</b><code>{p.names}</code><span class="d-brief">{p.brief}</span><i aria-hidden="true"><i style={`width:${(d.sizes[p.size] / most) * 100}%`} /></i><span class="d-kb">{kb(d.sizes[p.size])}</span></a></li>)}</ul>
    </div>
    {c && <section class="d-latest"><div class="d-w"><div><h2>{c.version === "next" ? "还没发布的更改" : `升到 ${c.version}`}，<br />{n ? `有 ${n} 件事要核对` : "不用改旧代码"}</h2><a class="d-main" href={`/changes/${c.version}`}>{n ? "逐条核对" : "看改了什么"}</a></div>
      <dl><div><dt>接口改动</dt><dd>{c.api.length}</dd></div><div><dt>新增的状态</dt><dd>{c.states.length}</dd></div>{all?.was && all.now ? <div><dt>全部打包（gzip）</dt><dd>{all.now > all.was ? "+" : ""}{all.now - all.was} B</dd></div> : null}</dl></div></section>}
  </>;
}

function Install() {
  const said = signal("复制"), line = "npm install dicra";
  const copy = async () => { try { await navigator.clipboard.writeText(line); said.value = "已复制"; } catch { said.value = "没能复制"; } setTimeout(() => { said.value = "复制"; }, 1600); };
  return <div class="d-install"><code>{line}</code><button type="button" onClick={copy}><span aria-live="polite">{() => said.value}</span></button></div>;
}
