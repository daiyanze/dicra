import { useState } from "preact/hooks";
import { passes } from "dicranum";
import { DateRange, MultiSelect, TextFilter, type Filter } from "dicranum/preact";

interface Order { id: number; customer: string; status: string; day: string }
const states = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];

export function FindOrders({ orders }: { orders: Order[] }) {
  const [name, setName] = useState<Filter>({});
  const [state, setState] = useState<Filter>({ in: ["open"] });
  const [day, setDay] = useState<Filter>({});
  const found = orders.filter((r) =>
    passes("text", name)(r.customer) && passes("choice", state)(r.status)
    && passes("date", day)(r.day));
  return (
    <>
      <TextFilter label="Customer" value={name} onChange={setName} />
      <MultiSelect label="State" items={states} value={state} onChange={setState} />
      <DateRange label="Day" value={day} onChange={setDay} />
      <p>{found.length} found</p>
    </>
  );
}
