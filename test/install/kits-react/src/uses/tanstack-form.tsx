import { useForm } from "@tanstack/react-form";
import { MultiSelect, type Filter } from "dicranum/react";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
const some = ({ value }: { value: Filter }) => (value.in ? undefined : "Choose at least one");

export function StatusForm({ send }: { send: (v: { status: Filter }) => void }) {
  const form = useForm({
    defaultValues: { status: {} as Filter },
    onSubmit: ({ value }) => send(value),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }}>
      <form.Field name="status" validators={{ onChange: some }}>
        {({ state, handleChange, handleBlur }) => (
          <div>
            <MultiSelect label="Status" items={kinds}
              value={state.value} onChange={handleChange} onBlur={handleBlur}
              aria-invalid={state.meta.isTouched && !state.meta.isValid} aria-describedby="kinds-error" />
            <p id="kinds-error" role="alert">{state.meta.isTouched && state.meta.errors[0]}</p>
          </div>
        )}
      </form.Field>
      <button>Send</button>
      <button type="button" onClick={() => form.reset()}>Reset</button>
    </form>
  );
}
