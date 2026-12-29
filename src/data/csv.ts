/**
 * Rows as a CSV file, with no DOM: what csvButton() and saveCsv() of components/extras.tsx write.
 *
 *   csvOf(orders, columns)      "Customer,Total\r\nAda Lopez,42.5\r\n"
 *
 * A column gives its value, not what its cell looks like: 1234.5 and not "$1,234.50", so that a spreadsheet can count with it. A choice column gives the words of
 * its choice(), and csv on a column gives something else, or leaves it out.
 */
import { nameOf, type Column } from "../headless/table";
import { valueOf, type Value } from "./view";

/**
 * Text that a spreadsheet would take for a formula gets a ' before it: a customer who calls himself =HYPERLINK(...) must not run in the office. Numbers are left as
 * they are, "-5" too.
 */
const safe = (s: string) => (/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s);
const field = (v: Value) => {
  const s =
    v === null || v === undefined || v !== v ? "" : typeof v === "string" ? safe(v) : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** What a column gives the file; null when it has nothing for one: buttons, or csv: false. */
function giver<R>(c: Column<R>, rows: readonly R[]): ((r: R) => Value) | null {
  const { csv, choice } = c;
  if (csv === false) return null;
  if (csv) return csv;
  if (!c.value && !(rows.length ? rows.some((r) => c.key in (r as object)) : c.label)) return null;
  return (r) => {
    const v = valueOf(c, r);
    return choice && v !== null && v !== undefined && v !== "" ? choice(String(v)) : v;
  };
}

/** The rows as CSV: the columns' names first, then a line for each row. */
export function csvOf<R>(rows: readonly R[], columns: readonly Column<R>[]): string {
  const use = columns.flatMap((c) => {
    const give = giver(c, rows);
    return give ? [{ name: nameOf(c), give }] : [];
  });
  return [use.map((c) => field(c.name)), ...rows.map((r) => use.map((c) => field(c.give(r))))]
    .map((line) => `${line.join(",")}\r\n`)
    .join("");
}
