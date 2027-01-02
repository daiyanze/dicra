/** A component's page: an example to change with its code, every state of the gallery, how it is used, what it takes, its variables. */
import { signal, type Child } from "dicranum";
import { PARTS, type State } from "../examples/gallery/parts";
import { headsOf, pageForAI, varsOf } from "./ai";
import {
  Code,
  ForAI,
  Head,
  kb,
  KIND,
  Members,
  Page,
  Picks,
  Prose,
  Seg,
  Switch,
  Tray,
  versionName,
  type Part,
} from "./lib";
import { t, zh } from "./lang";
import type { Code as Source, SiteData } from "./model";
import { namesOf, pageOf, PART_PAGES, sizeOf, stateName, type PartPage } from "./parts";
import { PLAYS, type Play, type Values } from "./play";
import { Use } from "./uses";
import { usage } from "./words";

const Plate = ({ s, code }: { s: State; code?: Source }) => (
  <figure class="plate" data-wide={s.wide}>
    <Tray
      foot={
        <figcaption>
          {code ? (
            <details>
              <summary>
                <span>{stateName(s.name)}</span>
                <span class="code-word">{t("代码", "Code")}</span>
              </summary>
              <Code>{code.code}</Code>
              {code.uses && (
                <>
                  <p>{t("其中用到的", "It uses")}</p>
                  <Code>{code.uses}</Code>
                </>
              )}
            </details>
          ) : (
            stateName(s.name)
          )}
        </figcaption>
      }
    >
      {s.draw()}
    </Tray>
  </figure>
);

/**
 * Its exports: components first, then functions, then types. The props of a component are shown as the component's. One that no page names
 * is on the first page with its file.
 */
export function exportsOf(p: PartPage, d: SiteData) {
  const order = ["component", "function", "value", "type"],
    named = namesOf(p),
    at = (name: string) => (named.includes(name) ? named.indexOf(name) : named.length);
  return Object.entries(d.api)
    .filter(
      ([name, e]) =>
        (named.includes(name) || p.also?.includes(name) || pageOf(name, e.file) === p) &&
        !(name.endsWith("Props") && d.api[name.slice(0, -5)]?.kind === "component"),
    )
    .sort(([x, a], [y, b]) => order.indexOf(a.kind) - order.indexOf(b.kind) || at(x) - at(y));
}
/** The pages of components the newest version changed, with its number. */
function marked(d: SiteData): { marks: Record<string, string>; note: Child } {
  const c = d.changes[0],
    marks = Object.fromEntries(
      PART_PAGES.filter((p) =>
        exportsOf(p, d).some(([name]) => c?.api.some((a) => a.name === name)),
      ).map((p) => [`/${p.id}`, versionName(c.version)]),
    );
  return {
    marks,
    note: Object.keys(marks).length > 0 && (
      <p class="d-note">
        <i class="d-dot" aria-hidden="true" />
        {!zh && "Changed in "}
        <a href={`/changes/${c.version}`}>{versionName(c.version)}</a>
        {zh && " 动过"}
      </p>
    ),
  };
}

const Stage = ({
  live,
  code,
  narrow,
  children,
}: {
  live: () => Child;
  /** It does not take the whole width. */ narrow?: () => boolean;
  code: () => Child;
  children: Child;
}) => (
  <section id="try" aria-label={t("试一试", "Try it")}>
    <Tray
      class={() => ({ play: true, "play-narrow": !!narrow?.() })}
      foot={
        <>
          {children && <div class="knobs">{children}</div>}
          <div class="knobs">
            <Picks />
          </div>
          <div class="d-code">{code}</div>
        </>
      }
    >
      {live}
    </Tray>
  </section>
);
function Try({ play }: { play: Play }) {
  const v = signal<Values>(play.first),
    set = (k: string, to: string) => {
      v.value = { ...v.peek(), [k]: to };
    };
  return (
    <Stage live={() => play.draw(v.value)} code={() => <Code>{play.code(v.value)}</Code>}>
      {play.settings.map((s) =>
        "of" in s ? (
          <div class="knob">
            <span>{s.label}</span>
            <Seg
              label={s.label}
              of={s.of}
              value={() => v.value[s.key]}
              set={(to) => set(s.key, to)}
            />
          </div>
        ) : (
          <Switch
            label={s.label}
            code={s.code}
            on={!!play.first[s.key]}
            set={(on) => set(s.key, on ? "1" : "")}
          />
        ),
      )}
    </Stage>
  );
}
/** A component without settings of its own here: its states, one at a time. */
function States({ states, code }: { states: State[]; code: Record<string, Source> }) {
  const at = signal(states[0]);
  return (
    <Stage
      live={() => at.value.draw()}
      narrow={() => !at.value.wide}
      code={() => {
        const c = code[at.value.name];
        return (
          c && (
            <>
              <Code>{c.code}</Code>
              {c.uses && (
                <details open={/^<\w+ \/>$/.test(c.code)}>
                  <summary>{t("其中用到的", "It uses")}</summary>
                  <Code>{c.uses}</Code>
                </details>
              )}
            </>
          )
        );
      }}
    >
      {states.length > 1 && (
        <div class="knob">
          <span>{t("状态", "State")}</span>
          <Seg
            label={t("状态", "State")}
            of={states.map((s) => [s.name, stateName(s.name)] as const)}
            value={() => at.value.name}
            set={(name) => {
              at.value = states.find((s) => s.name === name)!;
            }}
          />
        </div>
      )}
    </Stage>
  );
}

export function PartView({ p, d }: { p: PartPage; d: SiteData }) {
  const states = (PARTS.find((x) => x.id === p.part)?.states ?? []).filter(
      (s) => !p.states || p.states.includes(s.name),
    ),
    code = d.code[p.part] ?? {},
    size = sizeOf(p),
    play = PLAYS[p.id],
    vars = varsOf(p, d),
    heads = headsOf(p, d),
    all = exportsOf(p, d),
    c = d.changes[0];
  const label = (name: string) => (d.api[name].kind === "component" ? `<${name}>` : name),
    lines = (name: string) => c?.api.find((a) => a.name === name)?.lines,
    fresh = (name: string) => c?.api.find((a) => a.name === name)?.what === "added";
  const own = all.filter(([, e]) => e.kind === "component"),
    more = all.filter(([, e]) => e.kind !== "component"),
    added = (name: string) =>
      fresh(name) && (
        <a href={`/changes/${c.version}`}>
          {t(`${versionName(c.version)} 新增`, `New in ${versionName(c.version)}`)}
        </a>
      );
  const parts: Part[] = [
    ...(states.length ? [{ id: "try", label: t("试一试", "Try it") }] : []),
    ...(play ? [{ id: "states", label: t("每种状态", "Every state") }] : []),
    ...(heads.length ? [{ id: "use", label: t("用法", "How to use it") }] : []),
    ...(p.uses ? [{ id: "elsewhere", label: t("用在别的框架里", "In other frameworks") }] : []),
    ...(own.length ? [{ id: "api", label: t("参数", "Props") }] : []),
    ...(more.length ? [{ id: "more", label: t("一起用的", "Used with it") }] : []),
    ...(vars.length ? [{ id: "vars", label: t("样式变量", "CSS variables") }] : []),
  ];
  return (
    <Page at={`/${p.id}`} parts={parts} {...marked(d)}>
      <Head
        title={p.title}
        code={namesOf(p)
          .map((n) => (d.api[n]?.kind === "component" ? `<${n}>` : n))
          .join(" ")}
        facts={
          <>
            {size && <span class="size">{kb(d.sizes[size])}</span>}
            {own[0]?.[1].from && <code>import "{own[0][1].from}"</code>}
          </>
        }
      >
        {p.about}
      </Head>
      <ForAI text={() => pageForAI(p, d, all, stateName)} />
      {play ? <Try play={play} /> : states.length > 0 && <States states={states} code={code} />}
      {play && (
        <>
          <h2 id="states">{t("每种状态", "Every state")}</h2>
          <div class="plates">
            {states.map((s) => (
              <Plate s={s} code={code[s.name]} />
            ))}
          </div>
        </>
      )}
      {heads.length > 0 && (
        <>
          <h2 id="use">{t("用法", "How to use it")}</h2>
          {heads.map((f) => (
            <>
              {heads.length > 1 && (
                <h3>
                  <code>{f}</code>
                </h3>
              )}
              <Prose of={usage(d.heads[f], namesOf(p), p.others)} />
            </>
          ))}
        </>
      )}
      {p.uses && (
        <>
          <h2 id="elsewhere">{t("用在别的框架里", "In other frameworks")}</h2>
          {zh ? (
            <p>
              在 React、Preact、Vue 和 Svelte 里它是那个框架自己的组件。安装和规则见
              <a href="/frameworks">用在 React、Vue 里</a>。
            </p>
          ) : (
            <p>
              In React, Preact, Vue and Svelte it is a component of that framework. How to install
              it, and the rules: <a href="/frameworks">In React, Vue and others</a>.
            </p>
          )}
          <Use part={p.uses} d={d} pick />
        </>
      )}
      {own.length > 0 && (
        <>
          <h2 id="api">{t("参数", "Props")}</h2>
          {own.map(([name, e]) => (
            <section class="export">
              <h3 id={`api-${name}`}>
                <code>{label(name)}</code>
                {added(name)}
              </h3>
              {e.doc && <p>{e.doc}</p>}
              <Members of={e} lines={lines(name)} version={c?.version} />
            </section>
          ))}
        </>
      )}
      {more.length > 0 && (
        <>
          <h2 id="more">{t("一起用的", "Used with it")}</h2>
          <div class="d-more">
            {more.map(([name, e]) => (
              <details id={`api-${name}`}>
                <summary>
                  <code class="d-strong">{name}</code>
                  <span class="quiet">{KIND[e.kind]}</span>
                  {added(name)}
                  {e.doc && <span class="d-doc">{e.doc}</span>}
                </summary>
                <Members of={e} lines={lines(name)} version={c?.version} />
              </details>
            ))}
          </div>
        </>
      )}
      {vars.length > 0 && (
        <>
          <h2 id="vars">{t("样式变量", "CSS variables")}</h2>
          {zh ? (
            <p>
              只改这一个组件时设置它们，没设置就用全局变量。写法见<a href="/themes">主题</a>。
            </p>
          ) : (
            <p>
              Set these to change this component alone. One that is not set takes the global
              variable. See <a href="/themes">Themes</a>.
            </p>
          )}
          <ul class="names">
            {vars.map((v) => (
              <li>
                <code>{v}</code>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
