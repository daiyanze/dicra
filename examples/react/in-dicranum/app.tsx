/** A dicranum page: a signal holds the day, and the calendar that picks it is react-day-picker, as it comes from npm. */
import { computed, render, signal } from "dicranum";
import { DayPicker } from "react-day-picker";
import { orders } from "../../table/rows";
import { ReactPart } from "../bridge";

const all = orders(5000),
  day = signal("2026-09-10"),
  shown = signal(true);
const rows = computed(() => all.filter((r) => r.day === day.value));

/** "2026-09-10" and the calendar's Date, both in the reader's own time zone. */
const toDate = (s: string) => new Date(`${s}T00:00`),
  toDay = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const move = (days: number) => {
  const d = toDate(day.value);
  d.setDate(d.getDate() + days);
  day.value = toDay(d);
};

/** The month in view: the reader turns the pages, and a day picked elsewhere brings its own. */
const month = signal(toDate(day.value));
day.subscribe((d) => {
  month.value = toDate(d);
});

const Calendar = () => (
  <ReactPart
    of={DayPicker}
    props={() => ({
      mode: "single",
      required: true,
      selected: toDate(day.value),
      onSelect: (d) => {
        day.value = toDay(d);
      },
      month: month.value,
      onMonthChange: (d) => {
        month.value = d;
      },
    })}
  />
);

render(document.getElementById("app")!, () => (
  <>
    <h1>Orders of a day</h1>
    <div class="bar">
      <button type="button" onClick={() => move(-1)}>
        Day before
      </button>
      <button type="button" onClick={() => move(1)}>
        Day after
      </button>
      <button
        type="button"
        onClick={() => {
          shown.value = !shown.value;
        }}
      >
        {() => (shown.value ? "Remove the calendar" : "Bring the calendar back")}
      </button>
    </div>
    <div class="two">
      {() => shown.value && <Calendar />}
      <section>
        <h2 id="day">{() => day.value}</h2>
        <ul id="orders">
          {() =>
            rows.value.map((r) => (
              <li>
                {r.customer}, ${r.total.toFixed(2)}
              </li>
            ))
          }
        </ul>
      </section>
    </div>
  </>
));
