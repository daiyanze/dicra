/**
 * What the server of the real page says (nichedawn, src/boards.ts), and how a table of dicranum asks it. That server was not changed for dicranum:
 * its pages count from 0, it calls the choices facets, and a choice column takes one value. So the source is one of our own.
 */
import { viewToUrl, type RowsPage, type Source } from "dicranum";
import { load } from "./site";

export type Kind = "all" | "new" | "gone" | "rising";
export const WINDOWS = [1, 7, 30, 90],
  SIZE = 25,
  COMPARE_MAX = 5,
  RATE_FLOOR = 100;

/** One extension, with the fields that every list has or may have. */
export interface Row {
  id: string;
  name: string;
  users: number | null;
  created: string | null;
  category?: string | null;
  read?: string;
  updated?: string | null;
  rating?: number | null;
  ratings?: number | null;
  gone?: string | null;
  iap?: "yes" | "no" | "unknown";
  /** listed, missing since, or the later reading */
  day?: string;
  before?: number;
  before_day?: string;
  gain?: number;
  growth?: number | null;
  pace?: number;
}
export interface Answer {
  latest: string | null;
  from: string | null;
  /** in the window; those with a row; those that pass the filters */
  total: number;
  all: number;
  matched: number;
  page: number;
  facets: Record<string, [string, number][]>;
  rows: Row[];
}
export type Board = RowsPage<Row> & Pick<Answer, "latest" | "from" | "total" | "all">;

export const boardSource =
  (address: string): Source<Row, Board> =>
  async (v, signal) => {
    const p = viewToUrl({ ...v, sort: null, page: 1 }, new URLSearchParams(), { size: v.size });
    if (v.sort) {
      p.set("order", v.sort.key);
      p.set("dir", v.sort.dir);
    }
    p.set("page", String(v.page - 1));
    const { facets, page, ...a } = await load<Answer>(`${address}&${p}`, { signal });
    return { ...a, page: page + 1, choices: facets };
  };
