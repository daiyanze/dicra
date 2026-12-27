/** Every export of dicra, to search, and one of them. */
import { createTable, DataTable, localSource, notFound, type Column } from "dicra";
import { Head, KIND, Members, TABLE_WORDS } from "./lib";
import type { SiteData } from "./model";
import { PART_PAGES } from "./parts";

interface Row {
  name: string;
  kind: string;
  file: string;
  doc: string;
}
const columns: Column<Row>[] = [
  {
    key: "name",
    label: "名字",
    filter: "text",
    width: "15rem",
    cell: (r) => (
      <a href={`/api/${r.name}`}>
        <code>{r.name}</code>
      </a>
    ),
  },
  { key: "kind", label: "种类", filter: "choice", width: "8rem" },
  { key: "file", label: "文件", filter: "text", width: "13rem" },
  {
    key: "doc",
    label: "说明",
    sort: false,
    width: "26rem",
    cell: (r) => <span lang="en">{r.doc}</span>,
  },
];

export function ApiList({ d }: { d: SiteData }) {
  const rows = Object.entries(d.api).map(
    ([name, e]): Row => ({
      name,
      kind: KIND[e.kind],
      file: e.file,
      doc: (e.doc ?? "").split(/(?<=\.)\s/)[0],
    }),
  );
  const table = createTable({
    columns,
    key: (r) => r.name,
    source: localSource(rows, columns),
    sort: { key: "name", dir: "asc" },
    size: 50,
    url: true,
    words: TABLE_WORDS,
  });
  return (
    <div class="w d-one">
      <Head title="全部接口" back={{ href: "/framework", label: "框架" }}>
        能从 <code>dicra</code> 导入的所有东西，从源码读出来，所以说明是英文。
      </Head>
      <DataTable table={table} label="全部接口" />
    </div>
  );
}

export function ApiOne({ d, name }: { d: SiteData; name: string }) {
  const e = Object.hasOwn(d.api, name) ? d.api[name] : notFound(),
    page = PART_PAGES.find((p) => p.files.includes(e.file) || p.also?.includes(name));
  return (
    <div class="w d-one">
      <Head
        title={<code>{name}</code>}
        back={{ href: "/api", label: "全部接口" }}
        facts={
          <dl class="d-dl">
            <div>
              <dt>种类</dt>
              <dd>{KIND[e.kind]}</dd>
            </div>
            <div>
              <dt>源码</dt>
              <dd>
                <a
                  href={`${d.repo}/blob/main/src/${e.file}.ts${/^components\/|headless\/virtual$/.test(e.file) ? "x" : ""}`}
                >
                  src/{e.file}
                </a>
              </dd>
            </div>
            {page && (
              <div>
                <dt>组件页</dt>
                <dd>
                  <a href={`/${page.id}`}>{page.title}</a>
                </dd>
              </div>
            )}
          </dl>
        }
      >
        {e.doc && <span lang="en">{e.doc}</span>}
      </Head>
      {e.members && !e.sig.startsWith("<") && (
        <p>
          <code>{e.sig}</code>
        </p>
      )}
      <Members of={e} />
    </div>
  );
}
