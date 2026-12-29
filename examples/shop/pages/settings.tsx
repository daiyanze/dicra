import { action, Card, Check, Field, Form, PageHead, signal, toast, type Values } from "dicranum";
import type { ShopSettings } from "../data";
import { load, send, show } from "../site";

export default async function settings() {
  const shop = await load<ShopSettings>("/api/shop");
  show(() => {
    const save = action((v: Values) => send("/api/shop", v, { clears: ["/api/shop"] }), {
        done: () => toast("Saved"),
      }),
      changed = signal(false);
    return (
      <div class="stack">
        <PageHead title="Settings">What customers see, and what is sent to you.</PageHead>
        <Card title="Shop">
          <Form
            values={shop}
            action={save}
            changed={changed}
            actions={<span role="status">{() => changed.value && "Not saved yet"}</span>}
            rules={{
              email: (v) => String(v).endsWith("@example.org") && "Use an address of your own.",
            }}
          >
            <Field
              name="name"
              label="Name"
              required
              maxlength={60}
              hint="On every receipt. The name Taken shows what a refusal looks like."
            />
            <Field name="email" label="Email" type="email" required autocomplete="email" />
            <div class="form-row">
              <Field
                name="currency"
                label="Currency"
                options={[
                  { value: "usd", label: "US dollar" },
                  { value: "eur", label: "Euro" },
                  { value: "jpy", label: "Yen" },
                ]}
              />
              <Field
                name="tax"
                label="Tax, percent"
                type="number"
                min={0}
                max={50}
                step={0.1}
                required
              />
            </div>
            <Field
              name="note"
              label="Note on the receipt"
              type="textarea"
              rows={3}
              maxlength={200}
            />
            <Check
              name="open"
              label="Open for orders"
              toggle
              hint="Off, the shop shows but takes no orders."
            />
            <Check name="weekly" label="Send me the week's numbers on Mondays" />
          </Form>
        </Card>
      </div>
    );
  });
}
