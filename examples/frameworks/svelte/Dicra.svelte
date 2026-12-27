<!-- A dicra component in Svelte 5: <Dicra of={Table} {rows} ... />. bind:value is value and onChange; snippets go in cells. -->
<script lang="ts" generics="P extends object">
  import { untrack } from "svelte";
  import type { Child } from "dicra";
  import { copier, mountPart, type Part, type Place } from "../../../src/frameworks/core";

  let { of: component, value = $bindable(), ...rest }: { of: (props: P) => Child; value?: unknown } & Omit<P, "value"> = $props();
  let box: HTMLElement, part = $state.raw<Part<P>>(), places = $state.raw<Place[]>([]), failed = $state.raw<{ error: unknown }>();
  const copy = copier();

  /** Read here, so that Svelte follows them: also a row changed in place. */
  const now = () => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rest)) out[k] = copy(v);
    if (value !== undefined) out.value = $state.snapshot(value);
    const own = out.onChange as ((v: unknown) => void) | undefined;
    out.onChange = (v: unknown) => { value = v; own?.(v); };
    return out as P;
  };
  $effect(() => untrack(() => {
    const mine = mountPart(box, component, now(), { changed: () => { if (part) places = [...part.places.values()]; }, failed: (error) => { failed = { error }; } });
    part = mine;
    places = [...mine.places.values()];
    return () => mine.stop();
  }));
  $effect(() => { const next = now(); untrack(() => part?.set(next)); });
  $effect(() => { if (failed) throw failed.error; });
  /** Svelte draws it here, with the context of here, and it is moved to where the component wants it. */
  const into = (p: Place) => (el: HTMLElement) => { p.el.append(el); };
</script>

<div bind:this={box} style="display:contents"></div>
{#each places as p (p.key)}<span style="display:contents" {@attach into(p)}>{@render (p.of as any)(p.args)}</span>{/each}
