/** Loaded before a page, so that making the orders up is in no framework's time or size. */
import { orders } from "../../examples/table/rows";

Object.assign(globalThis, { ORDERS: orders(20_000) });
