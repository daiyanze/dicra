import { BarChart } from "dicranum/preact";

interface Month { month: string; web: number; shop: number }
const series = [{ key: "web", label: "Web" }, { key: "shop", label: "Shop" }] as const;

export function Sales({ months, loading }: { months: Month[]; loading: boolean }) {
  return (
    <BarChart
      label="Sales by channel"
      data={months}
      x="month"
      series={series}
      stacked
      format={(n) => `$${n}`}
      busy={loading}
    />
  );
}
