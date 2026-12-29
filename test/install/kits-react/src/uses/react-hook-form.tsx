import { zodResolver } from "@hookform/resolvers/zod";
import { Autocomplete, DateRange, MultiSelect } from "dicranum/react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

const customers = ["Ada", "Bo", "Cy"].map((name) => ({ value: name, label: name }));
const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];

const Report = z.object({
  customer: z.string().min(1, "Choose a customer"),
  // the form keeps a plain list, and the field takes { in: [...] }
  status: z.array(z.string()).min(1, "Choose at least one"),
  days: z.object({ from: z.string().optional(), to: z.string().optional() })
    .refine((d) => d.from && d.to, "Choose the first and the last day"),
});
type Report = z.infer<typeof Report>;

export function ReportForm({ send }: { send: (report: Report) => void }) {
  const { control, handleSubmit, reset } = useForm<Report>({
    resolver: zodResolver(Report),
    mode: "onTouched",
    defaultValues: { customer: "", status: [], days: {} },
  });
  return (
    <form onSubmit={handleSubmit(send)}>
      <Controller control={control} name="customer" render={({ field, fieldState: { invalid, error } }) => (
        <div>
          <Autocomplete {...field} label="Customer" items={customers}
            aria-invalid={invalid} aria-describedby="customer-error" />
          <p id="customer-error" role="alert">{error?.message}</p>
        </div>
      )} />
      <Controller control={control} name="status" render={({ field, fieldState: { invalid, error } }) => (
        <div>
          <MultiSelect {...field} label="Status" items={kinds}
            value={{ in: field.value }} onChange={(f) => field.onChange(f.in ?? [])}
            aria-invalid={invalid} aria-describedby="status-error" />
          <p id="status-error" role="alert">{error?.message}</p>
        </div>
      )} />
      <Controller control={control} name="days" render={({ field, fieldState: { invalid, error } }) => (
        <div>
          <DateRange {...field} label="Days" aria-invalid={invalid} aria-describedby="days-error" />
          <p id="days-error" role="alert">{error?.message}</p>
        </div>
      )} />
      <button>Send</button>
      <button type="button" onClick={() => reset()}>Reset</button>
    </form>
  );
}
