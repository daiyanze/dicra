# HTML from the server

`renderToString(() => <Page data={d} />)` (server.ts, in a Worker or the build) writes HTML; `hydrate(el, () => <Page data={d} />)`
in the browser takes it over. For components used both ways:

- Do not touch `document`, `window` or an element in the body of the component. Take elements with `ref` and use them in
  `effect`, `onMount` or a handler: those run once the elements are there, and not on the server.
- JSX is not an element there: no `(<p />) as HTMLElement` followed by calls on it.
- Both sides need the same data: `dataTag(id, data)` on the server, `readData(id)` in the browser. Nothing from the clock,
  the language or `Math.random()` in the first drawing.

- JSX made before `renderToString`, such as a route that awaits its data and gives back `{ status, page: <Page /> }`: call `jsxAnywhere()` (server.ts) once
  where the server starts. Without it that JSX looks for a `document`.
- A table with `localSource` is written with its rows. One with `remoteSource` is written waiting, and asks in the browser.
- `renderToStream(() => <Page />, { before, after })` sends all up to a `<Wait>` at once and the rest when its promise is there. In the
  browser give `<Wait for>` the value itself (from `readData`), not a promise.
