# dicranum and React in one page: a trial

`toReact` is in the package now, with the table and the rest ready made: `dicranum/react` ([FRAMEWORKS.md](../../FRAMEWORKS.md)). `bridge.ts` holds the other direction, which is not.

- `toReact(component)` makes a React component of a dicranum one. It runs once; `props.rows` read in a function follows what React gives.
- `<ReactPart of={X} props={() => ({ ... })} />` puts a React component in a dicranum page. A signal read in `props` gives it new props.

```sh
bun run dev examples/react/in-react     # React page, dicranum's table
bun run dev examples/react/in-dicranum     # dicranum page, react-day-picker from npm
bun examples/react/size.ts              # what it adds
```

## What it adds

gzip, minified, React 19.3.1 for production:

| Page | bytes |
| --- | ---: |
| React alone | 65,851 |
| React with dicranum's table | 85,182 |
| dicranum's table alone | 18,285 |
| dicranum's table with `ReactPart` | 84,140 |
| the same with the calendar | 104,602 |

A React page pays about 19 KB for the table. A dicranum page pays about 66 KB for React with its first React part, and nothing without one.

## What to know

- **A file has one kind of JSX.** With dicranum's in `tsconfig.json`, a React file begins with `/** @jsxImportSource react */`; in a React project it is the other way round.
- **Lists made at each render** (`rows={all.filter(...)}`) are new to the table every time, and it works them out again. Keep them with `useMemo`. Handlers need no `useCallback`.
- **React's context stops at the bridge.** A `ReactPart` in a dicranum part of a React page has a root of its own and gets the defaults, so a theme or a query client has to be given again inside it.
- **No React children in a dicranum part**: `<Orders><Badge /></Orders>` does not work. Use `ReactPart` inside.
- **One root for each `ReactPart`.** Fine for a calendar or an editor; for a small thing in every row write it in dicranum. 1,000 buttons took 80 ms to appear as 1,000 parts and 24 ms in one React root (headless Chrome, median of 7).
- **On a server both write an empty place**, which is filled in the browser.
- **Links in a dicranum part** are plain `<a href>`: React's router does not know of them. Give the part a handler.
- React ends a `ReactPart` just after dicranum took it out, not in the same moment.

Not tried: React 18 and older, hot reloading of a dicranum part inside React, the style sheets of a React component library beside dicranum's,
React's router beside dicranum's, a table's `url: true` in a React page, Safari and Firefox.
