/**
 * A trial: dicranum parts in a React page, and React components in a dicranum page. Not in the package; dicranum itself knows nothing of React.
 *
 *   const Orders = toReact<{ rows: Order[]; onOpen: (r: Order) => void }>((props) => <DataTable ... />);
 *   <Orders rows={rows} onOpen={setOpen} />                                   in a React component
 *
 *   <ReactPart of={DayPicker} props={() => ({ selected: day.value, onSelect })} />       in a dicranum component
 *
 * A file has the JSX of one of the two: dicranum's by tsconfig.json, React's by @jsxImportSource react in its first comment.
 */
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { effect, onCleanup, signal } from "dicranum";
import { jsx } from "dicranum/jsx-runtime";

export { toReact } from "dicranum/react";

/**
 * A React component as a part of a dicranum page, with a React root of its own. props is a function: a signal it reads gives the component new
 * props, and React keeps its state. Its errors go to the nearest <Catch>. On a server it writes an empty place.
 */
export function ReactPart<P extends object>(p: { of: ComponentType<P>; props: () => NoInfer<P> }) {
  let box!: HTMLElement, root: Root | undefined;
  const place = jsx("div", {
    style: "display:contents",
    ref: (el) => {
      box = el as HTMLElement;
    },
  });
  const failed = signal<{ error: unknown } | null>(null);
  effect(() => {
    const props = p.props();
    root ??= createRoot(box, {
      onUncaughtError: (error) => {
        failed.value = { error };
      },
    });
    root.render(createElement(p.of, props));
  });
  effect(() => {
    if (failed.value) throw failed.value.error;
  });
  // React may be in the middle of its own work, when this part stands in a dicranum part of a React page: it refuses to end a root then
  onCleanup(() => queueMicrotask(() => root?.unmount()));
  return place;
}
