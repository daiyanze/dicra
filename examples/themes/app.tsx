/** One component, three themes, light and dark: only the attributes on the section around it differ. */
import { createSelect, render, signal, type SelectItem, type Signal } from "dicranum";

const SORTS: SelectItem[] = [
  { value: "new", label: "Newest" },
  { value: "users", label: "Most users" },
  { value: "growth", label: "Fastest growth" },
  { value: "rating", label: "Best rated" },
  { value: "revenue", label: "Revenue", disabled: true },
  { value: "name", label: "Name" },
];

/** What an app writes once, with its own markup: the select it uses everywhere. */
function Select(p: {
  id: string;
  label: string;
  items: SelectItem[];
  value: Signal<string>;
  placeholder?: string;
  disabled?: () => boolean;
}) {
  const s = createSelect(p);
  return (
    <div class="sel">
      <label {...s.label}>{p.label}</label>
      <button {...s.trigger}>
        <span>{() => s.selected.value?.label ?? p.placeholder ?? "Choose"}</span>
      </button>
      <div {...s.list}>
        {p.items.map((x) => (
          <div {...s.option(x)}>{x.label}</div>
        ))}
      </div>
    </div>
  );
}

const Panel = ({ ui, theme, density }: { ui: string; theme: string; density?: string }) => {
  const sort = signal("users"),
    none = signal(""),
    id = `${ui}-${theme}-${density ?? "normal"}`;
  return (
    <section class="ui-page" data-ui={ui} data-theme={theme} data-density={density}>
      <b>
        {ui}, {theme}
        {density ? `, ${density}` : ""}
      </b>
      <Select id={`${id}-a`} label="Sort by" items={SORTS} value={sort} />
      <Select id={`${id}-b`} label="Then by" items={SORTS} value={none} />
      <Select id={`${id}-c`} label="Not now" items={SORTS} value={sort} disabled={() => true} />
    </section>
  );
};

render(document.getElementById("app")!, () => (
  <>
    {["soft", "quiet", "ticket", "newspaper", "moss"].flatMap((ui) =>
      ["light", "dark"].map((theme) => <Panel ui={ui} theme={theme} />),
    )}
    <Panel ui="quiet" theme="light" density="compact" />
    <Panel ui="ticket" theme="light" density="compact" />
  </>
));
