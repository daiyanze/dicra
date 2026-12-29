# dicranum beside Ant Design, shadcn/ui, Element Plus and form libraries

A page that has a component library keeps it, and takes its table, filters and charts from dicranum ([FRAMEWORKS.md](FRAMEWORKS.md)). This page is what to write so that the two look like one, and how
dicranum's fields go into a form library. Every sample is a file of `test/install/kits-react` or `kits-vue`, checked and used in Chrome by `bun run test:package`.

| Tried with | What to add |
| --- | --- |
| Ant Design 6.7 | [`<DicranumColours>`](#ant-design); its `<Form>`: [below](#the-form-of-ant-design) |
| shadcn/ui, on Base UI and on Radix | [a style sheet](#shadcnui) |
| Element Plus 2.14 | [a style sheet](#element-plus); its `<ElForm>`: [below](#the-form-of-element-plus) |
| React Hook Form 7.94 with Zod 4 | [`<Controller>`](#react-hook-form), nothing of ours |
| TanStack Form 1.33, Formik 2.4, VeeValidate 4.15 | [the same way](#other-form-libraries) |

## What needs nothing

- Style sheets: neither side has a class or a variable of the other, and the order does not count unless this page says so. Ant Design's `reset.css` and Tailwind's change nothing in dicranum ([THEMES.md](THEMES.md#beside-tailwind-css)).
- dicranum's fields and tables in a dialog, a drawer or a popover of the library: lists and calendars lie over it and are not cut off, a press in them does not close it, and Escape closes the list first, then the dialog.
- The library's components in a table: selects, tooltips and buttons in `cells`, and a button in `detail` that opens a dialog.

## Ant Design

Ant Design keeps its colours in JavaScript, so a component hands them on:

```tsx
import { theme } from "antd";
import { useLayoutEffect } from "react";

/** dicranum in the colours of the antd theme around it. Put it once in the page, inside <ConfigProvider>: <DicranumColours dark={dark} /> */
export function DicranumColours({ dark = false }: { dark?: boolean }) {
  const { token: t } = theme.useToken();
  useLayoutEffect(() => {
    const px = (n: number) => `${n}px`;
    const set: Record<string, string> = {
      "--ui-bg": t.colorBgContainer,
      "--ui-surface": t.colorFillAlter,
      "--ui-raised": t.colorBgElevated,
      "--ui-field": t.colorBgContainer,
      "--ui-field-hover": t.colorFillTertiary,
      "--ui-fg": t.colorText,
      "--ui-muted": t.colorTextSecondary,
      "--ui-line": t.colorBorderSecondary,
      "--ui-edge": `1px solid ${t.colorBorder}`,
      "--ui-accent": t.colorPrimary,
      "--ui-on-accent": t.colorTextLightSolid,
      "--ui-focus": t.colorPrimary,
      "--ui-hover": t.colorFillTertiary,
      "--ui-selected": t.colorPrimaryBg,
      "--ui-bad": t.colorError,
      "--ui-font": t.fontFamily,
      "--ui-text-md": px(t.fontSize),
      "--ui-control-h": px(t.controlHeight),
      "--ui-r-sm": px(t.borderRadiusSM),
      "--ui-r-md": px(t.borderRadius),
      "--ui-r-lg": px(t.borderRadiusLG),
      "--cmb-r": px(t.borderRadiusLG),
      "--chip-r": px(t.borderRadiusSM),
      "--tbl-r": px(t.borderRadiusLG),
      "--tbl-btn-r": px(t.borderRadius),
      "--tbl-field-border": `1px solid ${t.colorBorder}`,
    };
    const { style, dataset } = document.documentElement;
    dataset.theme = dark ? "dark" : "light";
    for (const [k, v] of Object.entries(set)) style.setProperty(k, v);
    return () => {
      delete dataset.theme;
      for (const k of Object.keys(set)) style.removeProperty(k);
    };
  }, [t, dark]);
  return null;
}
```

```tsx
<ConfigProvider theme={{ algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm }}>
  <DicranumColours dark={dark} />
  <App />
</ConfigProvider>
```

## shadcn/ui

After dicranum's own style sheets:

```css
/* dicranum in the colours of shadcn/ui: it takes shadcn's own variables, so a change of those, or class="dark" on <html>, reaches both. */
:root {
  color-scheme: light;
  --ui-bg: var(--background);
  --ui-surface: var(--muted);
  --ui-raised: var(--popover);
  --ui-field: var(--background);
  --ui-field-hover: var(--muted);
  --ui-fg: var(--foreground);
  --ui-muted: var(--muted-foreground);
  --ui-line: var(--border);
  --ui-edge: 1px solid var(--input);
  --ui-accent: var(--primary);
  --ui-on-accent: var(--primary-foreground);
  --ui-focus: var(--ring);
  --ui-hover: var(--muted);
  --ui-selected: var(--accent);
  --ui-bad: var(--destructive);
  --ui-font: var(--font-sans);
  --ui-control-h: 32px;
  --ui-r-sm: calc(var(--radius) * 0.6);
  --ui-r-md: var(--radius);
  --ui-r-lg: var(--radius);
  --cmb-r: var(--radius);
  --chip-r: var(--radius);
  --tbl-r: var(--radius);
  --tbl-btn-r: var(--radius);
  --tbl-field-border: 1px solid var(--input);
}
.dark {
  color-scheme: dark;
}
```

The charts keep dicranum's colours: shadcn's first set for charts is five greys, which nobody can tell apart in a line chart. With a set of your own, add `--ui-chart-1: var(--chart-1);` and so on.

## Element Plus

After dicranum's own style sheets. `element-plus/theme-chalk/dark/css-vars.css` has its dark colours, for `<html class="dark">`:

```css
/* dicranum in the colours of Element Plus: it takes its variables, so a theme of yours, or class="dark" on <html>, reaches both. */
:root {
  color-scheme: light;
  --ui-bg: var(--el-bg-color);
  --ui-surface: var(--el-fill-color-light);
  --ui-raised: var(--el-bg-color-overlay);
  --ui-field: var(--el-fill-color-blank);
  --ui-field-hover: var(--el-fill-color-light);
  --ui-fg: var(--el-text-color-primary);
  --ui-muted: var(--el-text-color-regular);
  --ui-line: var(--el-border-color-lighter);
  --ui-edge: 1px solid var(--el-border-color);
  --ui-accent: var(--el-color-primary);
  --ui-on-accent: var(--el-color-white);
  --ui-focus: var(--el-color-primary);
  --ui-hover: var(--el-fill-color-light);
  --ui-selected: var(--el-color-primary-light-9);
  --ui-bad: var(--el-color-danger);
  --ui-font: var(--el-font-family);
  --ui-text-md: var(--el-font-size-base);
  --ui-control-h: var(--el-component-size);
  --ui-r-sm: var(--el-border-radius-small);
  --ui-r-md: var(--el-border-radius-base);
  --ui-r-lg: var(--el-border-radius-base);
  --cmb-r: var(--el-border-radius-base);
  --chip-r: var(--el-border-radius-base);
  --tbl-r: var(--el-border-radius-base);
  --tbl-btn-r: var(--el-border-radius-base);
  --tbl-field-border: 1px solid var(--el-border-color);
}
.dark {
  color-scheme: dark;
}
```

## Light and dark

- Without one of the three above, dicranum follows the system while the library follows your switch: a dark table on a light page. Then write `<html data-theme="light">`, or set it to `dark` together with the library's switch.
- `color-scheme` in a `style` attribute, as next-themes sets it, is not enough after a build with Vite: that rewrites `light-dark()` for older browsers, and then only rules in style sheets count. `.dark` in the style sheets above, and `data-theme`, are such rules.

## React Hook Form

```tsx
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
```

`{...field}` is `value`, `onChange`, `onBlur`, `disabled` and `ref`. When sending fails, the first wrong field gets the focus. With shadcn's `<Field data-invalid={invalid}>` and `<FieldError>` around it, nothing of this changes.

## The form of Ant Design

```tsx
import { Button, Form } from "antd";
import { DateRange, MultiSelect, type Filter } from "dicranum/react";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
interface Report { status: string[]; days: Filter }

export function AntdReportForm({ send }: { send: (report: Report) => void }) {
  const [form] = Form.useForm<Report>();
  return (
    <Form form={form} name="report" onFinish={send} scrollToFirstError={{ focus: true }}>
      {/* the form keeps a plain list, and the field takes { in: [...] } */}
      <Form.Item name="status" label="Status" rules={[{ required: true, message: "Choose at least one" }]}
        getValueProps={(list?: string[]) => ({ value: { in: list } })} getValueFromEvent={(f: Filter) => f.in}>
        <MultiSelect label="Status" hideLabel items={kinds} />
      </Form.Item>
      {/* required alone lets {} pass: that is what the field gives once it was cleared */}
      <Form.Item name="days" label="Days" required rules={[{
        validator: (_, d?: Filter) => d?.from && d.to ? Promise.resolve() : Promise.reject(new Error("Choose the first and the last day")),
      }]}>
        <DateRange label="Days" hideLabel />
      </Form.Item>
      <Button type="primary" htmlType="submit">Send</Button>
      <Button onClick={() => form.resetFields()}>Reset</Button>
    </Form>
  );
}
```

`<Form.Item>` hands its field the id and what is wrong with it. `hideLabel` because it draws the label. `<Form disabled>` and `<ConfigProvider componentDisabled>` reach Ant Design's own fields only: give dicranum's `disabled` yourself.

## The form of Element Plus

```vue
<script setup lang="ts">
import { MultiSelect, type Filter } from "dicranum/vue";
import { ElButton, ElForm, ElFormItem, type FormInstance, type FormRules } from "element-plus";
import { reactive, useTemplateRef } from "vue";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
const emit = defineEmits<{ send: [status: string[]] }>();
const report = reactive<{ status: Filter }>({ status: {} });
const form = useTemplateRef<FormInstance>("form");
const rules: FormRules = {
  status: { validator: (_, f: Filter, done) => done(f.in ? undefined : new Error("Choose at least one")) },
};
// ElFormItem hears only Element's own fields: tell it when the value changed. A failed check rejects, and has shown its words
const check = () => form.value?.validateField("status").catch(() => {});
const send = () => form.value?.validate((ok) => { if (ok) emit("send", [...(report.status.in ?? [])]); }).catch(() => {});
</script>

<template>
  <ElForm ref="form" :model="report" :rules="rules" @submit.prevent="send">
    <ElFormItem prop="status" label="Status">
      <MultiSelect label="Status" hide-label :items="kinds" v-model="report.status" @update:model-value="check" />
    </ElFormItem>
    <ElButton native-type="submit" type="primary">Send</ElButton>
    <ElButton @click="form?.resetFields()">Reset</ElButton>
  </ElForm>
</template>
```

## Other form libraries

TanStack Form:

```tsx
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
```

Formik:

```tsx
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
```

VeeValidate:

```vue
<script setup lang="ts">
import { Autocomplete, MultiSelect, type Filter } from "dicranum/vue";
import { useForm } from "vee-validate";
import { computed } from "vue";

const customers = ["Ada", "Bo", "Cy"].map((name) => ({ value: name, label: name }));
const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
interface Report { customer: string; status: string[] }
const emit = defineEmits<{ send: [report: Report] }>();

const { defineField, errors, handleSubmit, resetForm } = useForm<Report>({
  initialValues: { customer: "", status: [] },
  validationSchema: {
    customer: (v?: string) => !!v || "Choose a customer",
    status: (v?: string[]) => !!v?.length || "Choose at least one",
  },
});
const [customer, customerProps] = defineField("customer");
// the form keeps a plain list, and the field takes { in: [...] }
const [status, statusProps] = defineField("status");
const chosen = computed<Filter>({
  get: () => ({ in: status.value }),
  set: (f) => { status.value = [...(f.in ?? [])]; },
});
const send = handleSubmit((report) => emit("send", report));
</script>

<template>
  <form @submit="send">
    <Autocomplete label="Customer" :items="customers" v-model="customer" v-bind="customerProps"
      :aria-invalid="!!errors.customer" aria-describedby="customer-error" />
    <p id="customer-error" role="alert">{{ errors.customer }}</p>
    <MultiSelect label="Status" :items="kinds" v-model="chosen" v-bind="statusProps"
      :aria-invalid="!!errors.status" aria-describedby="status-error" />
    <p id="status-error" role="alert">{{ errors.status }}</p>
    <button>Send</button>
    <button type="button" @click="resetForm()">Reset</button>
  </form>
</template>
```

## Any other form

What a field takes and tells, in React, Preact, Vue and Svelte:

| Prop | |
| --- | --- |
| `value`, `onChange`; `v-model`; `bind:value` | a [`Filter`](FRAMEWORKS.md#the-components), and a string for `Autocomplete`. `null` is none. `undefined` is none too once there was a value: so a form resets it |
| `onBlur`, `@blur` | the focus left the field, and not into its own list or calendar |
| `disabled` | |
| `aria-invalid` | the red edge, and what a screen reader says |
| `aria-describedby`, `aria-required` | the id of the message, and that it must be filled |
| `id` | of the field itself: `<label for>` and `document.getElementById(id).focus()` |
| `ref` in React, a template ref in Vue | `ref.current.focus()` |

- An empty field gives `{}`, which "required" takes for a value. Check what is in it, `f.in`, `f.from`, or keep a plain list or string in the form, as above.
- There is no `name`: a form that the browser sends by itself (`FormData`, a server action) does not see these fields. Add `<input type="hidden" name="status" value={status.in?.join()} />`.
- Space them with `gap`, not with a margin on the children (Tailwind's `space-y-4`): each part stands in an element that has no box.

## Not tried

Ant Design 5 and Ant Design Vue, Material UI, Naive UI, a component library with Svelte or Preact, Superforms; these samples in Safari and Firefox.
