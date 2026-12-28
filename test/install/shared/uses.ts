/** The rows for the samples of the documentation (src/uses in each app): its pages show them, and here they are type checked and drawn. */
export const orders = [
  { id: 1, customer: "Ada", status: "paid", total: 40, day: "2026-12-01", lines: ["2 cups"] },
  { id: 2, customer: "Bo", status: "open", total: 25, day: "2026-12-02", lines: ["1 pot", "1 lid"] },
];
export const months = [{ month: "2026-11", web: 30, shop: 12 }, { month: "2026-12", web: 41, shop: 9 }];
export const late = {
  thought: "Late is older than three days.", tool: "done" as const, rows: [{ id: 1, customer: "Ada", total: 40 }],
  text: "One order is **late** [1].", live: false, agreed: null,
};
