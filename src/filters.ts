/**
 * The filters in a table's head and the chips over it: import "dicranum/filters"; once, where the page starts, for every <DataTable> whose columns have a filter,
 * in dicranum and in React, Preact, Vue and Svelte. A page without them does not download the calendar and the lists. On a server too, when it writes the table.
 *
 * Not needed for the fields by themselves (<TextFilter>, <TableFilter> ...), nor with filters="none".
 */
import { FilterChips, TableFilter } from "./components/filters";
import { setFields } from "./components/table";

setFields({ FilterChips, TableFilter });
