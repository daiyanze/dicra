<!-- A dicra component in Svelte 5: <Dicra of={Stock} left={3} />. bind:value is value and onChange, bind:selected is selected and onSelect, bind:expanded the same with onExpand, bind:branches with onBranch. svelte.ts has the ready ones. -->
<script lang="ts" generics="P extends object">
  import { onMount, untrack } from "svelte";
  import { write } from "#html";
  import type { Child } from "../jsx-runtime";
  import { copier, mountPart, writePart, type Part, type Place } from "../frameworks/core";

  let {
    of: component,
    value = $bindable(),
    selected = $bindable(),
    expanded = $bindable(),
    branches = $bindable(),
    ...rest
  }: {
    of: (props: P) => Child;
    value?: unknown;
    selected?: unknown;
    expanded?: unknown;
    branches?: unknown;
  } & Omit<P, "value" | "selected" | "expanded" | "branches"> = $props();
  let around: HTMLElement,
    part = $state.raw<Part<P>>(),
    places = $state.raw<Place[]>([]),
    failed = $state.raw<{ error: unknown }>();
  const copy = copier();

  /** Read here, so that Svelte follows it: also what is changed in place. */
  const snap = (v: unknown): unknown =>
    Array.isArray(v)
      ? copy(v, !!(rest as Record<string, unknown>).tree)
      : v && Object.getPrototypeOf(v) === Object.prototype
        ? Object.fromEntries(
            Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? [...x] : snap(x)]),
          )
        : v;
  const now = () => {
    const out: Record<string, unknown> = {},
      own = rest as Record<string, any>;
    for (const [k, v] of Object.entries(own)) out[k] = snap(v);
    if (value !== undefined) out.value = snap(value);
    if (selected !== undefined) out.selected = snap(selected);
    if (expanded !== undefined) out.expanded = snap(expanded);
    if (branches !== undefined) out.branches = snap(branches);
    // a copy: the page may change it in place, and the part would not see that its own had changed
    out.onChange = (v: unknown) => {
      value = structuredClone(v);
      own.onChange?.(value);
    };
    out.onSelect = (v: unknown) => {
      selected = v;
      own.onSelect?.(v);
    };
    out.onExpand = (v: unknown) => {
      expanded = v;
      own.onExpand?.(v);
    };
    out.onBranch = (v: unknown) => {
      branches = v;
      own.onBranch?.(v);
    };
    return out as P;
  };
  // on a server with the part's HTML in it. In the browser that HTML stays: Svelte leaves {@html} as the server wrote it
  const html = `<div style="display:contents">${typeof document === "undefined" && write ? untrack(() => writePart(component, now(), write!)) : ""}</div>`;

  onMount(() => {
    const mine = mountPart(around.firstElementChild!, component, untrack(now), {
      changed: () => {
        if (part) places = [...part.places.values()];
      },
      failed: (error) => {
        failed = { error };
      },
    });
    part = mine;
    places = [...mine.places.values()];
    return () => mine.stop();
  });
  $effect(() => {
    const next = now();
    untrack(() => part?.set(next));
  });
  $effect(() => {
    if (failed) throw failed.error;
  });
  /** Svelte draws it here, with the context of here, and it is moved to where the component wants it. */
  const into = (p: Place) => (el: HTMLElement) => {
    // once: moved again it would lose the focus in it
    if (el.parentNode !== p.el) p.el.append(el);
  };
</script>

<div bind:this={around} style="display: contents;">
  <!-- svelte-ignore hydration_html_changed -->
  {@html html}
</div>
{#each places as p (p.key)}
  <span style="display: contents;" {@attach into(p)}
    >{#key p.turn}
      {@render (p.of as any)(p.args)}
    {/key}</span
  >
{/each}
