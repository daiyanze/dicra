/** What writes a part as HTML where there is no page. package.json (imports, #html) has html.browser.ts in its place in a browser, which never needs it. */
export { renderToString as write } from "../server";
