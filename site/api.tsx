/** Every export of dicranum, to search, and one of them. */
import { createTable, DataTable, localSource, notFound, type Column } from "dicranum";
import { Head, KIND, Members, TABLE_WORDS } from "./lib";
import { t } from "./lang";
import type { SiteData } from "./model";
import { pageOf } from "./parts";

interface Row {
  name: string;
  kind: string;
  file: string;
  doc: string;
}
const columns: Column<Row>[] = [
  {
    key: "name",
    label: t("名字", "Name"),
    filter: "text",
    width: "15rem",
    cell: (r) => (
      <a href={`/api/${r.name}`}>
        <code>{r.name}</code>
      </a>
    ),
  },
  { key: "kind", label: t("种类", "Kind"), filter: "choice", width: "8rem" },
  { key: "file", label: t("文件", "File"), filter: "text", width: "13rem" },
  {
    key: "doc",
    label: t("说明", "What it is"),
    sort: false,
    width: "26rem",
    cell: (r) => <span class="d-doc">{r.doc}</span>,
  },
];

export function ApiList({ d }: { d: SiteData }) {
  const rows = Object.entries(d.api).map(
    ([name, e]): Row => ({
      name,
      kind: KIND[e.kind],
      file: e.file,
      doc: (e.doc ?? "").split(/(?<=\.)\s|(?<=。)/)[0],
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
      <Head
        title={t("全部接口", "Every export")}
        back={{ href: "/framework", label: t("框架", "Framework") }}
      >
        {t(
          "能从 dicranum 导入的所有东西，从源码读出来。",
          "Everything that can be imported from dicranum, read from the source.",
        )}
      </Head>
      <DataTable table={table} label={t("全部接口", "Every export")} />
    </div>
  );
}

export function ApiOne({ d, name }: { d: SiteData; name: string }) {
  const e = Object.hasOwn(d.api, name) ? d.api[name] : notFound(),
    page = pageOf(name, e.file);
  return (
    <div class="w d-one">
      <Head
        title={<code>{name}</code>}
        back={{ href: "/api", label: t("全部接口", "Every export") }}
        facts={
          <dl class="d-dl">
            <div>
              <dt>{t("种类", "Kind")}</dt>
              <dd>{KIND[e.kind]}</dd>
            </div>
            <div>
              <dt>{t("源码", "Source")}</dt>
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
                <dt>{t("组件页", "Component")}</dt>
                <dd>
                  <a href={`/${page.id}`}>{page.title}</a>
                </dd>
              </div>
            )}
          </dl>
        }
      >
        {e.doc}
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
