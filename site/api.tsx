/** Every export of dicra, to search, and one of them. */
import { Badge, createTable, DataTable, localSource, notFound, PageHead, type Column } from "dicra";
import { KIND, Members, TABLE_WORDS } from "./lib";
import type { SiteData } from "./model";
import { PART_PAGES } from "./parts";

interface Row { name: string; kind: string; file: string; doc: string }
const columns: Column<Row>[] = [
  { key: "name", label: "名字", filter: "text", width: "15rem", cell: (r) => <a href={`/api/${r.name}`}><code>{r.name}</code></a> },
  { key: "kind", label: "种类", filter: "choice", width: "8rem" },
  { key: "file", label: "文件", filter: "text", width: "13rem" },
  { key: "doc", label: "说明", sort: false },
];

export function ApiList({ d }: { d: SiteData }) {
  const rows = Object.entries(d.api).map(([name, e]): Row => ({ name, kind: KIND[e.kind], file: e.file, doc: (e.doc ?? "").split(/(?<=\.)\s/)[0] }));
  const table = createTable({ columns, key: (r) => r.name, source: localSource(rows, columns), sort: { key: "name", dir: "asc" }, size: 50, url: true, words: TABLE_WORDS });
  return <><PageHead title="全部接口">从 <code>dicra</code> 能导入的所有东西，直接从源码读出来。</PageHead><DataTable table={table} label="全部接口" /></>;
}

export function ApiOne({ d, name }: { d: SiteData; name: string }) {
  const e = Object.hasOwn(d.api, name) ? d.api[name] : notFound(), page = PART_PAGES.find((p) => p.files.includes(e.file) || p.also?.includes(name));
  return <>
    <PageHead title={name} back={{ href: "/api", label: "全部接口" }}>{e.doc}</PageHead>
    <p class="row"><Badge>{KIND[e.kind]}</Badge><a href={`${d.repo}/blob/main/src/${e.file}.ts${/^components\/|headless\/virtual$/.test(e.file) ? "x" : ""}`}>src/{e.file}</a>{page && <a href={`/${page.id}`}>{page.title}</a>}</p>
    {e.members && !e.sig.startsWith("<") && <p><code>{e.sig}</code></p>}
    <Members of={e} />
  </>;
}
