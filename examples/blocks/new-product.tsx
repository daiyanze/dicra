/** A long form in steps: each is checked before the next, what was typed stays on the way back, and the last one shows all of it. */
import {
  action,
  Alert,
  Button,
  Card,
  Check,
  Facts,
  Field,
  FileField,
  Form,
  go,
  NumberField,
  PageHead,
  signal,
  Steps,
  toast,
  type Values,
} from "dicranum";

const KINDS = [
  { value: "kitchen", label: "Kitchen" },
  { value: "home", label: "Home" },
  { value: "garden", label: "Garden" },
];
const STEPS = [
  { title: "Product" },
  { title: "Price and stock" },
  { title: "Photos" },
  { title: "Check" },
];
/** Your server's answer goes here. Files go by fetch with a FormData, the rest by send(). */
const wait = () => new Promise((ok) => setTimeout(ok, 700));

export default function NewProduct() {
  const at = signal(0),
    typed = signal<Values>({ kind: "kitchen", stock: "10", track: true }),
    photos = signal<File[]>([]);
  const to = (step: number) => {
    at.value = step;
  };
  // one action for every step: it keeps what was typed and goes on
  const next = action((v: Values) => {
    typed.value = { ...typed.value, ...v };
    to(at.value + 1);
  });
  const create = action(wait, {
    done: () => {
      toast(`${typed.value.name} is in the shop`);
      go("/products");
    },
  });
  const back = (
    <Button kind="quiet" onClick={() => to(at.value - 1)}>
      Back
    </Button>
  );
  const steps = [
    () => (
      <Form values={typed.peek()} action={next} submit="Next">
        <Field name="name" label="Name" maxlength={80} required />
        <Field name="kind" label="Kind" options={KINDS} />
        <Field
          name="about"
          label="Description"
          type="textarea"
          hint="The first sentence shows in lists."
        />
      </Form>
    ),
    () => (
      <Form
        values={typed.peek()}
        action={next}
        submit="Next"
        actions={back}
        rules={{
          price: (v) => !Number(v) && "Give a price above 0.",
        }}
      >
        <div class="form-row">
          <NumberField name="price" label="Price" unit="USD" min={0} step={0.5} required />
          <NumberField name="stock" label="In stock" min={0} />
        </div>
        <Check
          name="track"
          label="Count the stock"
          toggle
          hint="At 0 the product shows as sold out."
        />
      </Form>
    ),
    () => (
      <Form action={next} submit="Next" actions={back}>
        <FileField
          label="Photos"
          value={photos}
          accept="image/*"
          multiple
          maxSize={5e6}
          hint="Up to 5 MB each. The first one shows in lists."
        />
      </Form>
    ),
    () => {
      const v = typed.peek();
      return (
        <div class="stack">
          <Facts
            items={[
              ["Name", String(v.name)],
              ["Kind", KINDS.find((k) => k.value === v.kind)?.label],
              ["Price", `$${Number(v.price).toFixed(2)}`],
              ["In stock", v.track ? String(v.stock || 0) : "Not counted"],
              ["Photos", photos.peek().length || "None"],
              ["Description", String(v.about || "None")],
            ]}
          />
          {() => create.error.value && <Alert tone="bad">{create.error.value}</Alert>}
          <div class="row">
            <Button kind="main" busy={() => create.busy.value} onClick={() => create.run()}>
              Add to the shop
            </Button>
            {back}
          </div>
        </div>
      );
    },
  ];
  return (
    <div class="stack" style="max-width:640px;--form-w:none;margin:0 auto">
      <PageHead title="New product" back={{ href: "/products", label: "Products" }} />
      <Steps label="New product" now={() => at.value} items={STEPS} />
      <Card>{() => steps[at.value]()}</Card>
    </div>
  );
}
