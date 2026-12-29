/** The month of a calendar: its name with the ways to others, and a table of days. <DateRange> and <DateField> show it. */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { DateRange } from "../headless/daterange";

export const Month = ({ d }: { d: DateRange }) => (
  <>
    <div class="date-head">
      <button {...d.turn(-12)}>«</button>
      <button {...d.turn(-1)}>‹</button>
      <b aria-live="polite">{d.title}</b>
      <button {...d.turn(1)}>›</button>
      <button {...d.turn(12)}>»</button>
    </div>
    <table {...d.grid}>
      <thead>
        <tr>
          {d.weekdays.map(([short, long]) => (
            <th scope="col" abbr={long}>
              {short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {() =>
          d.weeks.value.map((w) => (
            <tr>
              {w.map((x) => (
                <td {...d.cell(x)}>
                  <button {...d.day(x)}>{Number(x.slice(8))}</button>
                </td>
              ))}
            </tr>
          ))
        }
      </tbody>
    </table>
  </>
);
