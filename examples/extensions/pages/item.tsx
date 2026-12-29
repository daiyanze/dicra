/** One extension: only as much of it as the list needs at the other end of its links. */
import { Card, Facts, PageHead, type PageCtx } from "dicranum";
import type { Row } from "../board";
import { count, IAP, load, orNotFound, show } from "../site";

export default async function item({ params }: PageCtx) {
  const x = await load<Row & { rank: number | null }>(`/api/item?id=${params.id}`).catch(
    orNotFound,
  );
  show(() => (
    <div class="stack">
      <PageHead title={x.name} back={{ href: "/items", label: "Extensions" }}>
        {x.rank && <a href={`/items?at=${x.id}&rank=${x.rank}`}>{`#${count(x.rank)} by users`}</a>}
      </PageHead>
      <Card title="Details">
        <Facts
          items={[
            ["Users", x.users === null ? null : count(x.users)],
            ["Rating", x.rating?.toFixed(1)],
            ["Category", x.category],
            ["Launched", x.created],
            ["Updated", x.updated],
            ["In-app purchases", IAP[x.iap!]],
          ]}
        />
      </Card>
    </div>
  ));
}
