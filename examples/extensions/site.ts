/** What every page uses: reading, drawing into the frame, moving, and the extensions picked to compare. */
import {
  createLoader,
  HttpError,
  notFound,
  pageSignal,
  render,
  signal,
  type Child,
  type Router,
} from "dicranum";
import type { Row } from "./board";

export const { load } = createLoader({ signal: pageSignal, maxAge: 10 * 60_000 });
export const frame: { outlet?: HTMLElement; router?: Router } = {};
export const show = (page: () => Child) => {
  render(frame.outlet!, page);
};
export const orNotFound = (e: unknown) =>
  e instanceof HttpError && e.status === 404 ? notFound() : Promise.reject(e);

/** Picked in any of the lists, and kept from one to the next. */
export const picked = signal<ReadonlyMap<string | number, Row>>(new Map());

export const count = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("en-US"));
/** 1,234 below ten thousand, 12.3k above. */
export const short = (n: number) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1).replace(".0", "")}M`
    : n >= 1e4
      ? `${(n / 1e3).toFixed(1).replace(".0", "")}k`
      : count(Math.round(n));
export const IAP = { yes: "Offered", no: "Not declared", unknown: "Not known yet" };
