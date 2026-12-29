/**
 * dicranum's table, filter fields and charts as Svelte 5 components. The page needs dicranum's style sheets too, and nothing else of it.
 *
 *   import { DataTable, TextFilter } from "dicranum/svelte";
 *
 *   <TextFilter label="Customer" bind:value={name} />
 *   {#snippet status(row)}<Status order={row} />{/snippet}
 *   <DataTable label="Orders" {rows} {columns} rowKey="id" select bind:selected={picked} cells={{ status }} />
 *
 * Snippets (cells, detail, tools, banner, empty, option) stay in the page's own tree: they have its context, and errors of a dicranum part go to its
 * <svelte:boundary>. <Dicranum of={component} ... /> puts any dicranum component in the page; <Slot> in it is a place that a snippet fills.
 */
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";
import type { Child } from "./jsx-runtime";
import type { SelectItem } from "./headless/select";
import type * as parts from "./frameworks/parts";
import type * as talk from "./frameworks/talk";
import DataTableFile from "./svelte/DataTable.svelte";
import TextFilterFile from "./svelte/TextFilter.svelte";
import NumberRangeFile from "./svelte/NumberRange.svelte";
import DateRangeFile from "./svelte/DateRange.svelte";
import MultiSelectFile from "./svelte/MultiSelect.svelte";
import AutocompleteFile from "./svelte/Autocomplete.svelte";
import ChipsFile from "./svelte/Chips.svelte";
import LineChartFile from "./svelte/LineChart.svelte";
import AreaChartFile from "./svelte/AreaChart.svelte";
import BarChartFile from "./svelte/BarChart.svelte";
import SparklineFile from "./svelte/Sparkline.svelte";
import ChatFile from "./svelte/Chat.svelte";
import MessageFile from "./svelte/Message.svelte";
import PickedBarFile from "./svelte/PickedBar.svelte";
import SuggestionsFile from "./svelte/Suggestions.svelte";
import MarkdownFile from "./svelte/Markdown.svelte";
import CodeBlockFile from "./svelte/CodeBlock.svelte";
import SourcesFile from "./svelte/Sources.svelte";
import ComposerFile from "./svelte/Composer.svelte";
import ThinkingFile from "./svelte/Thinking.svelte";
import ToolCallFile from "./svelte/ToolCall.svelte";
import ApprovalFile from "./svelte/Approval.svelte";
import DicranumFile from "./svelte/Dicranum.svelte";

type Inside = Parameters<Component>[0];
/**
 * A component whose props depend on the rows given to it: its type as Svelte's own tools write it. The editor and svelte-check read the row from new, so each of those
 * below has both. At run time it is a function.
 */
interface Of<Bind extends string = ""> {
  z_$$bindings?: Bind;
  element?: typeof HTMLElement;
}
type Made<P extends object, Bind extends string = ""> = SvelteComponent<P> & { $$bindings?: Bind };

export type DataTableProps<Row> = parts.TableSettings<Row> &
  parts.TableRows<Row> & {
    /** What the page draws in the cells of a column, by the column's key. */
    cells?: { [column: string]: Snippet<[Row]> };
    /** What is under a row once it is opened: each row gets a button. */
    detail?: Snippet<[Row]>;
    /** Beside the Columns menu, over the table. */
    tools?: Snippet;
    /** A row over the others that is none of them. */
    banner?: Snippet;
    /** What to say when there are no rows at all. */
    empty?: Snippet;
  };
type Choices<Item extends SelectItem> = parts.ChoiceSettings &
  parts.ChoiceItems<Item> & {
    /** What an option shows: its label. */ option?: Snippet<[Item]>;
  };
export type MultiSelectProps<Item extends SelectItem = SelectItem> = parts.FilterProps &
  Choices<Item> & {
    /** One at a time. */ one?: boolean;
  };
export type AutocompleteProps<Item extends SelectItem = SelectItem> = parts.FieldProps<string> &
  Choices<Item> & {
    /** Any text will do, the options are suggestions. */ free?: boolean;
  };

export const DataTable = DataTableFile as unknown as Of<"selected" | "expanded" | "branches"> &
  (new <Row>(
    o: ComponentConstructorOptions<DataTableProps<Row>>,
  ) => Made<DataTableProps<Row>, "selected" | "expanded" | "branches">) &
  (<Row>(this: void, inside: Inside, props: DataTableProps<Row>) => object);
export const TextFilter = TextFilterFile as Component<parts.TextFilterProps, object, "value">;
export const NumberRange = NumberRangeFile as Component<parts.NumberRangeProps, object, "value">;
export const DateRange = DateRangeFile as Component<parts.DateRangeProps, object, "value">;
export const MultiSelect = MultiSelectFile as unknown as Of<"value"> &
  (new <Item extends SelectItem>(
    o: ComponentConstructorOptions<MultiSelectProps<Item>>,
  ) => Made<MultiSelectProps<Item>, "value">) &
  (<Item extends SelectItem>(this: void, inside: Inside, props: MultiSelectProps<Item>) => object);
export const Autocomplete = AutocompleteFile as unknown as Of<"value"> &
  (new <Item extends SelectItem>(
    o: ComponentConstructorOptions<AutocompleteProps<Item>>,
  ) => Made<AutocompleteProps<Item>, "value">) &
  (<Item extends SelectItem>(this: void, inside: Inside, props: AutocompleteProps<Item>) => object);
export const Chips = ChipsFile as Component<parts.ChipsProps>;
export const LineChart = LineChartFile as unknown as Of &
  (new <Row>(
    o: ComponentConstructorOptions<parts.LineChartProps<Row>>,
  ) => Made<parts.LineChartProps<Row>>) &
  (<Row>(this: void, inside: Inside, props: parts.LineChartProps<Row>) => object);
export const AreaChart = AreaChartFile as unknown as Of &
  (new <Row>(
    o: ComponentConstructorOptions<parts.AreaChartProps<Row>>,
  ) => Made<parts.AreaChartProps<Row>>) &
  (<Row>(this: void, inside: Inside, props: parts.AreaChartProps<Row>) => object);
export const BarChart = BarChartFile as unknown as Of &
  (new <Row>(
    o: ComponentConstructorOptions<parts.BarChartProps<Row>>,
  ) => Made<parts.BarChartProps<Row>>) &
  (<Row>(this: void, inside: Inside, props: parts.BarChartProps<Row>) => object);
export const Sparkline = SparklineFile as Component<parts.SparklineProps>;
// a talk with a model: what they draw is in shapes/ai.css
type Drawn = Snippet<[]>;
/** What the page draws is a snippet; draw = { chart }, with {#snippet chart(code)}. */
export type MarkdownProps = Omit<talk.MarkdownProps, "draw"> & {
  draw?: { [lang: string]: Snippet<[string]> };
};
export type CodeBlockProps = talk.CodeBlockProps<Drawn>;
export type PickedBarProps = parts.PickedBarProps<Drawn>;
export const PickedBar = PickedBarFile as Component<PickedBarProps>;
export type ChatProps = talk.ChatProps<Drawn>;
export type MessageProps = talk.MessageProps<Drawn>;
export type ComposerProps = talk.ComposerProps<Drawn>;
export type ToolCallProps = talk.ToolCallProps<Drawn>;
export type ApprovalProps = talk.ApprovalProps<Drawn>;
export const Chat = ChatFile as Component<ChatProps>;
export const Message = MessageFile as Component<MessageProps>;
export const Suggestions = SuggestionsFile as Component<talk.SuggestionsProps>;
export const Markdown = MarkdownFile as Component<MarkdownProps>;
export const CodeBlock = CodeBlockFile as Component<CodeBlockProps>;
export const Sources = SourcesFile as Component<talk.SourcesProps>;
export const Composer = ComposerFile as Component<ComposerProps, object, "value">;
export const Thinking = ThinkingFile as Component<talk.ThinkingProps>;
export const ToolCall = ToolCallFile as Component<ToolCallProps>;
export const Approval = ApprovalFile as Component<ApprovalProps>;
/** Any dicranum component, with its own props beside of. It runs once, and reads its props as they are then: props.rows in a function follows them. */
export const Dicranum = DicranumFile as unknown as Of<
  "value" | "selected" | "expanded" | "branches"
> &
  (new <P extends object>(
    o: ComponentConstructorOptions<{ of: (props: P) => Child } & P>,
  ) => Made<{ of: (props: P) => Child } & P, "value" | "selected" | "expanded" | "branches">) &
  (<P extends object>(
    this: void,
    inside: Inside,
    props: { of: (props: P) => Child } & P,
  ) => object);

export { toolState } from "./frameworks/talk";
export { Slot } from "./frameworks/core";
export type {
  SourceItem,
  SourcesProps,
  Suggestion,
  SuggestionsProps,
  ThinkingProps,
  ToolState,
} from "./frameworks/talk";
export type {
  AreaChartProps,
  BarChartProps,
  ChipsProps,
  DateRangeProps,
  LineChartProps,
  NumberRangeProps,
  SparklineProps,
  TableColumn,
  TextFilterProps,
} from "./frameworks/parts";
export type { Filter, Sort } from "./data/view";
