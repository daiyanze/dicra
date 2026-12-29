/** The picked ones side by side. */
import { Card, Facts, PageHead, type PageCtx } from "dicranum";
import type { Row } from "../board";
import { count, load, orNotFound, show } from "../site";

export default async function compare({ query }: PageCtx) {
  const list = await Promise.all(
    (query.get("ids") ?? "")
      .split(",")
      .filter(Boolean)
      .map((id) => load<Row>(`/api/item?id=${id}`).catch(orNotFound)),
  );
  show(() => (
    <div class="stack">
      <PageHead title="Side by side" back={{ href: "/items", label: "Extensions" }}>
        {list.length ? null : "Tick some extensions in the list first."}
      </PageHead>
      <div class="cards">
        {list.map((x) => (
          <Card title={<a href={`/item/${x.id}`}>{x.name}</a>}>
            <Facts
              items={[
                ["Users", count(x.users)],
                ["Rating", x.rating?.toFixed(1)],
                ["Launched", x.created],
                ["Updated", x.updated],
              ]}
            />
          </Card>
        ))}
      </div>
    </div>
  ));
}
