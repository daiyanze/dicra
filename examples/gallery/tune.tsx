/** Changes the page's variables while you look: the theme, light and dark, how tight things sit, and a few values of the theme itself. */
import { Button, effect, Field, onCleanup, signal, store, toast } from "dicranum";

const root = document.documentElement,
  LOOKS = ["soft", "quiet", "ticket", "newspaper", "poster", "moss"];
/** The variables that can be moved, with what an <input> needs and what the number means. */
const KNOBS: {
  name: string;
  label: string;
  type: "color" | "range";
  min?: number;
  max?: number;
  unit?: string;
  more?: (v: string) => Record<string, string>;
}[] = [
  {
    name: "--ui-accent",
    label: "Main colour",
    type: "color",
    more: (v) => ({ "--ui-on-accent": light(v) ? "#000000" : "#ffffff" }),
  },
  { name: "--ui-r-md", label: "Corners of a control", type: "range", min: 0, max: 20, unit: "px" },
  { name: "--ui-r-lg", label: "Corners of a box", type: "range", min: 0, max: 28, unit: "px" },
  { name: "--ui-text-md", label: "Text", type: "range", min: 11, max: 18, unit: "px" },
  {
    name: "--ui-control-h",
    label: "Height of a control",
    type: "range",
    min: 26,
    max: 48,
    unit: "px",
  },
];
/** Whether black is easier to read on it than white, by the contrast rule of WCAG. */
function light(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
}
/** What the theme says now, as the input writes it. */
function now(name: string, type: string) {
  const probe = document.createElement("i");
  probe.style.cssText =
    type === "color" ? `color:var(${name})` : `width:var(${name});position:absolute`;
  document.body.append(probe);
  const s = getComputedStyle(probe),
    v =
      type === "color"
        ? `#${(s.color.match(/\d+/g) ?? [])
            .slice(0, 3)
            .map((n) => Number(n).toString(16).padStart(2, "0"))
            .join("")}`
        : String(parseFloat(s.width));
  probe.remove();
  return v;
}

/** The look, light or dark, and the density: three attributes on <html>. */
export function Looks() {
  const pick = (
    label: string,
    key: "ui" | "theme" | "density",
    options: { value: string; label: string }[],
    first: string,
  ) => {
    const value = signal(store.get(key) || first);
    effect(() => {
      if (value.value) root.dataset[key] = value.value;
      else delete root.dataset[key];
    });
    return (
      <Field
        name={key}
        label={label}
        options={options}
        ref={(el: HTMLInputElement) => {
          queueMicrotask(() => {
            el.value = value.value;
          });
        }}
        onChange={(e) => {
          value.value = e.currentTarget.value;
          store.set(key, value.value);
        }}
      />
    );
  };
  return (
    <>
      {pick(
        "Look",
        "ui",
        LOOKS.map((v) => ({ value: v, label: v })),
        "soft",
      )}
      {pick(
        "Light or dark",
        "theme",
        [
          { value: "", label: "as the system" },
          { value: "light", label: "light" },
          { value: "dark", label: "dark" },
        ],
        "",
      )}
      {pick(
        "Density",
        "density",
        ["compact", "normal", "roomy"].map((v) => ({ value: v, label: v })),
        "normal",
      )}
    </>
  );
}

/** The variables: set on <html>, over what the theme says. */
export function Knobs() {
  const set = signal<Record<string, string>>({}),
    inputs = new Map<string, HTMLInputElement>();
  const show = () => {
    for (const k of KNOBS)
      if (!(k.name in set.peek())) inputs.get(k.name)!.value = now(k.name, k.type);
  };
  effect(() => {
    const all = Object.entries(set.value);
    for (const [k, v] of all) root.style.setProperty(k, v);
    onCleanup(() => {
      for (const [k] of all) root.style.removeProperty(k);
    });
  });
  // another look has other values: the inputs that were not moved follow it
  const look = new MutationObserver(show);
  look.observe(root, { attributeFilter: ["data-ui", "data-theme"] });
  onCleanup(() => look.disconnect());
  queueMicrotask(show);
  const css = () =>
      `[data-ui=mine]{\n${Object.entries(set.value)
        .map(([k, v]) => `  ${k}:${v};`)
        .join("\n")}\n}`,
    none = () => !Object.keys(set.value).length;
  return (
    <>
      {KNOBS.map((k) => (
        <Field
          name={k.name}
          label={k.label}
          type={k.type}
          min={k.min}
          max={k.max}
          ref={(el: HTMLInputElement) => {
            inputs.set(k.name, el);
          }}
          onInput={(e) => {
            const v = e.currentTarget.value;
            set.value = { ...set.value, [k.name]: v + (k.unit ?? ""), ...k.more?.(v) };
          }}
        />
      ))}
      <Button
        size="small"
        disabled={none}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(css());
            toast("Copied");
          } catch {
            toast("The browser did not allow copying");
          }
        }}
      >
        Copy as a theme
      </Button>
      <Button
        size="small"
        kind="quiet"
        disabled={none}
        onClick={() => {
          set.value = {};
          show();
        }}
      >
        Back to the theme
      </Button>
    </>
  );
}
