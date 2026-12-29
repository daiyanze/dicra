import { TextFilter, type Filter } from "dicranum/react";
import { useFormik } from "formik";

export function NameForm({ send }: { send: (v: { name: Filter }) => void }) {
  const f = useFormik({
    initialValues: { name: {} as Filter },
    validate: (v) => (v.name.text ? {} : { name: "Write a name" }),
    onSubmit: send,
  });
  const error = f.touched.name ? (f.errors.name as string | undefined) : undefined;
  return (
    <form onSubmit={f.handleSubmit}>
      <TextFilter label="Name" value={f.values.name}
        onChange={(v) => void f.setFieldValue("name", v)} onBlur={() => void f.setFieldTouched("name")}
        aria-invalid={!!error} aria-describedby="name-error" />
      <p id="name-error" role="alert">{error}</p>
      <button>Send</button>
      <button type="button" onClick={() => f.resetForm()}>Reset</button>
    </form>
  );
}
