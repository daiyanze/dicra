/**
 * Mistakes said in words. When code uses dicranum wrongly the message names the mistake and the fix, so whoever reads
 * it (a person or an agent) can mend the code from the message alone. Each starts with "dicranum:".
 *
 * oops: a mistake that cannot work, thrown. warn: a mistake that still draws something, but not what was meant:
 * written to the console as an error, once per message.
 */
/** The name every message starts with: the one place in the code that says it. */
export const NAME = "dicranum";

/** Written before a check that only leads to a warning: production builds leave out both (scripts/short.ts). */
export const DEV = true;

export const oops = (msg: string) => new Error(`${NAME}: ${msg}`);

const said = new Set<string>();
export function warn(msg: string) {
  if (said.has(msg)) return;
  said.add(msg);
  console.error(`${NAME}: ${msg}`);
}

/** A short look at a value for a message: {"name":"x","users":3} cut to 60 characters. */
export function peekAt(v: unknown): string {
  let s: string;
  try {
    s = JSON.stringify(v) ?? String(v);
  } catch {
    s = String(v);
  }
  return s.length > 60 ? `${s.slice(0, 57)}...` : s;
}
