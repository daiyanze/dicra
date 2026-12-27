/**
 * Data that follows what the reader picked: an address made from signals, read again whenever one of them changes.
 *
 *   const from = signal<Filter>({ from: "2026-12-01" });
 *   const sales = liveData<Sales>(load, () => `/api/sales?from=${from.value.from ?? ""}`, await load(...));      // the third: what is there at first
 *
 *   <LineChart data={() => sales.data.value?.days ?? []} busy={() => sales.busy.value} ... />
 *   {() => sales.error.value && <p role="alert">{sales.error.value.message}</p>}
 *
 * The old data stays while the new is on its way; an answer that comes after a later question is dropped. For a table use remoteSource.
 */
import { effect, onCleanup, signal, untrack, type ReadSignal } from "./reactive";

export interface LiveData<T> {
  data: ReadSignal<T | undefined>;
  busy: ReadSignal<boolean>;
  /** Why the last read failed; null once one works. */
  error: ReadSignal<Error | null>;
  /** Ask again: after a change on the server, or a failure. Clear the loader's answer first. */
  reload(): void;
}
export function liveData<T>(
  load: (url: string, o: { signal: AbortSignal }) => Promise<T>,
  url: () => string,
  first?: T,
): LiveData<T> {
  const data = signal(first),
    busy = signal(false),
    error = signal<Error | null>(null),
    again = signal(0);
  let skip = first !== undefined;
  effect(() => {
    again.value;
    const at = url();
    if (skip) {
      skip = false;
      return;
    }
    const ctl = new AbortController(),
      left = () => ctl.signal.aborted;
    onCleanup(() => ctl.abort());
    untrack(() => {
      busy.value = true;
    });
    load(at, { signal: ctl.signal })
      .then(
        (v) => {
          if (!left()) {
            data.value = v;
            error.value = null;
          }
        },
        (e: unknown) => {
          if (!left()) error.value = e instanceof Error ? e : new Error(String(e));
        },
      )
      .finally(() => {
        if (!left()) busy.value = false;
      });
  });
  return {
    data,
    busy,
    error,
    reload: () => {
      again.value++;
    },
  };
}
