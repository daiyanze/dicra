import { Approval, CodeBlock, DataTable, Markdown, Message, Sources, Thinking, ToolCall, type TableColumn, type ToolState } from "dicranum/preact";

interface Order { id: number; customer: string; total: number }
interface Late { thought: string; tool: ToolState; rows?: Order[]; text: string; live: boolean; agreed: boolean | null }
const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
];
const sources = [{ title: "Orders", url: "/orders", note: "64 rows" }];

/** An answer, as far as it is. onAgree sends the emails; its promise keeps the button busy. */
export function LateOrders({ answer: a, onAgree }: { answer: Late; onAgree: (yes: boolean) => Promise<void> }) {
  return (
    <Message from="assistant" live={a.live} copy={a.text}>
      <Thinking text={a.thought} live={a.tool === "waiting"} />
      <ToolCall label="Look up the late orders" state={a.tool} note={a.rows && `${a.rows.length} orders`} input={{ sent: false }} />
      <CodeBlock lang="sql" code="select * from orders where sent is null" />
      <Markdown text={a.text} live={a.live} sources={sources} />
      {a.rows && <DataTable label="Late orders" rows={a.rows} columns={columns} rowKey="id" />}
      {!a.live && (
        <Approval title="Write to these customers?" yes="Send the emails" no="Not now" answer={a.agreed} onAnswer={onAgree}>
          Each is told that the order leaves tomorrow.
        </Approval>
      )}
      <Sources items={sources} />
    </Message>
  );
}
