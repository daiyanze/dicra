/**
 * Every component in every state, with the theme changed while you look: bun run dev examples/gallery. The frame is <Shell>, the last component.
 * "/" shows all of them, "/table" one.
 */
import { PageHead, pageRoute, render, Shell, signal, startRouter, type Child } from "dicranum";
import { PARTS, type Part } from "./parts";
import { Knobs, Looks } from "./tune";

const path = signal(location.pathname);
let outlet!: HTMLElement;
render(document.body, () => (
  <Shell
    name="Gallery"
    path={() => path.value}
    outlet={(el) => {
      outlet = el;
    }}
    links={[
      { href: "/", label: "All of them" },
      { title: "Parts", links: PARTS.map((p) => ({ href: `/${p.id}`, label: p.title })) },
    ]}
    foot={
      <div class="tune">
        <Looks />
        <Knobs />
      </div>
    }
  />
));

const States = ({ part }: { part: Part }) => (
  <div class="states">
    {part.states.map((s) => (
      <figure class="state" data-wide={s.wide}>
        <figcaption>{s.name}</figcaption>
        {s.draw()}
      </figure>
    ))}
  </div>
);
const show = (title: string, body: () => Child) => async () => {
  render(outlet, () => (
    <>
      <PageHead title={title} />
      {body()}
    </>
  ));
};
startRouter({
  outlet,
  before: (ctx) => {
    path.value = ctx.path;
  },
  routes: [
    [
      "/",
      pageRoute(async () => ({
        default: show("Gallery", () =>
          PARTS.map((p) => (
            <section class="part" id={p.id}>
              <h2>{p.title}</h2>
              <States part={p} />
            </section>
          )),
        ),
      })),
    ],
    ...PARTS.map(
      (p) =>
        [
          `/${p.id}`,
          pageRoute(async () => ({ default: show(p.title, () => <States part={p} />) })),
        ] as [string, ReturnType<typeof pageRoute>],
    ),
  ],
  notFound: () => {
    render(outlet, () => <PageHead title="Not found" back={{ href: "/", label: "All of them" }} />);
  },
});
