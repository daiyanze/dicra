# Errors

In production dicranum's errors are a number: `dicranum: error 12, https://github.com/daiyanze/dicranum/blob/main/ERRORS.md`. In development, and on a server, they are said in words. `…` stands for what was there in the code; ` / ` is
between messages that share a number. Written by `bun scripts/short.ts --write`; a number keeps its meaning, also when newer versions no longer say it.

1. chart "…": …
2. series "…" gives … in row …. It must be a number, or null where there is none.
3. series "…" is … in row …, and a stacked area cannot go below 0. Leave stacked out, or use <LineChart>.
4. row … has no date in x: ….
5. the rows must run from the lowest x to the highest, each once: row … (…) comes after …. Sort them first, or reverse a list that is newest first.
6. <Button> shows no text, so a screen reader has nothing to say. Give it label="Close", or a text between its tags.
7. chart "…" has … series. It takes one to six….
8. chart "…": two series have the same color, one of them "…". Give every series its own from 1 to 6, or none.
9. <Dialog title="…"> needs a function as its child, <Dialog ...>{() => <p>...</p>}</Dialog>: it is made anew each time the dialog opens.
10. <Field label="…"> needs a name: the value is read by it when the form is sent.
11. <Field name="…" type="…">: a checkbox is <Check name="…" label="…" />, one of several is options={[{ value, label }]}.
12. <DataTable detail> does not go with rows={virtualRows()}: those are all of one height. Show the rows in pages: createTable({ size: 50 }).
13. this table has filters, and the fields for them are not in the page. Add one line where the page starts: import "dicranum/filters"; or leave them out with filters="none".
14. <Tabs label="…"> has no tab that can be opened. Give items at least one without disabled.
15. <Tabs label="…"> has two tabs with the value "…". Each needs its own.
16. <Tabs label="…">: panel is a function, panel: () => <Sales />, so that a tab nobody opens is never made.
17. localSource(rows, columns) takes an array of rows, or a function that gives one, not …. For rows on a server use remoteSource(address, load).
18. remoteSource("…") needs { rows: [...], matched: 123, page: 1 } from the server and got …. answerPage(rows, columns, params) makes that answer.
19. "…" needs its options one way: items (an array, or a function that gives one) or search: (text, signal) => a promise of them.
20. createTable({ source }) takes a function, not …. Rows at hand: source: localSource(rows, columns). Rows on a server: source: remoteSource("/api/orders", load).
21. createTable({ key }) is missing: a function that gives a row's id, key: (r) => r.id.
22. createTable got two columns with the key "…". A key names one column in the address and in filters: give each its own.
23. …: there is no column "…". The keys are ….
24. the column "…" has no filter. Give it one: filter: "text", "number", "date" or "choice".
25. a Promise was given as a child. JSX draws now and cannot wait: await the data first, or keep it in a signal and give a function, {() => rows.value.map(...)}. / … is not something JSX can show. Give text, a number, a node or a list of them: a field of it ({x.name}) or a component (<Row row={x} />).
26. <Catch> needs a function as its child, <Catch ...>{() => <Chart />}</Catch>: without it the part is drawn before <Catch> can catch anything.
27. <…> is async. A component runs once and cannot await: load the data in the page (await it before show()), then pass it in as a prop.
28. <…> returned nothing. Return JSX, or null to show nothing.
29. <…> needs a function as its child, <… ...>{() => <Page />}</…>: without it the child is drawn before <…> can do anything for it.
30. a computed reads itself, straight or through another one. Break the circle: one of them has to read a plain signal instead.
31. an effect changed a signal it also reads, so it kept running itself again. Read that signal with .peek() inside the effect, or move the write out of it.
32. startRouter({ base }) is for an app under a folder of a web site, and setPlatform() gave another kind of address. Leave base out.
33. … is not a tag name.
34. … is not an attribute name.
35. "…" has two options with the value "…". Each needs its own.
36. <Accordion>: panel is a function, panel: () => <Returns />, so that a part nobody opens is never made.
37. <…> has no button to open it. Give it one: <… button={<Button>More</Button>} ...>.
38. <Popup label="…"> needs a function as its child, <Popup ...>{() => <p>...</p>}</Popup>: it is made anew each time it opens.
39. <PieChart label="…"> has … parts. It takes up to six: add the small ones up into one called "Other", or draw a <BarChart across>.
40. <PieChart label="…">: a part is less than nothing, or no number. Parts of a whole are 0 or more.
41. <QrCode> holds 2331 bytes and was given …. Give it a short address.
42. go("…") moves in an app with pages, and no router runs. Call startRouter() first; without one, use a plain link.
43. <Gauge label="…">: max (…) must be more than min (…).
44. <Gauge label="…">: the bands must run from the lowest upTo to the highest.
45. chart "…": value gives … in row …. It must be a number, or null where there is none.
46. chart "…": two rows stand at …, …. Add them up first: each pair has one number.
47. chart "…": … gives … in row …. It must be a number, or null where there is none.
48. chart "…" has … groups. It takes up to six: more cannot be told apart. Put the small ones into one called "Other".
49. createTable({ tree }) needs the rows under a row one way: children: (r) => r.items when they are at hand, or load: (r, view, signal) => a promise of them.
50. createTable({ groupBy }) does not go with tree: both say what a row stands under. Leave one of them out.
51. <PickedBar> needs the table whose rows are picked, or count and clear.
52. createTable({ groupBy }) does not go with rows={virtualRows()}: those are all of one height, and a group's row is none of them.
53. groupRows("…"): there is no column "…". Name a column by its key, or give a function: (r) => r.day.slice(0, 7).
54. groupRows({ sums }): there is no column "…". The keys are ….
55. a table with groupBy needs { rows, matched, page, groups, whole } from its server: only the server knows the sums of all pages. answerGroups(rows, columns, params, by, { sums }) makes that answer.
56. <GameTabs> has no items. Give it at least one.
