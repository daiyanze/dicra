# A page inside a native app: dicranum/webview

For a page that runs in a WebView of React Native, or of iOS and Android themselves. Every option with its type and a comment: `webview`. The app's side, to copy: `examples/react-native/native/DicranumView.tsx`.

```tsx
import { render, Shell, startRouter, watchExternal } from "dicranum";
import { onApp, startWebview, tellApp } from "dicranum/webview";

startWebview();                                    // first of all: it says where the address lives
watchExternal();                                   // a link to another site goes to the app
render(document.body, () => <Shell ... />);
startRouter({ outlet, routes });

<Button onClick={() => tellApp("share", { message: "Order 5" })}>Share</Button>   // a word of your own; the app must know it
onApp<"light" | "dark">("theme", (t) => { document.documentElement.dataset.theme = t; });
```

- In `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- Links, `go()`, routes and `setQuery` are written as on the web, `/orders/5`. The address stands after the `#` by itself. `startWebview({ paths: true })` when the page's server answers every address.
- The phone's Back button closes what is open (a menu, a dialog, the side of `<Shell>`), then goes back a page, then leaves the app. Write nothing for it. `mayClose` of a `<Dialog>` holds here too.
- `<Shell>`, `<Dialog>`, `toast` and the palette keep clear of the notch, the foot and the keyboard. What you fix to an edge yourself adds them:
  `bottom: calc(var(--ui-space-4) + var(--safe-bottom))`; also `--safe-top`, `--safe-left`, `--safe-right`, `--safe-keyboard`.
- `tellApp()` is false when there is no app round the page: `if (!tellApp("share", d)) await navigator.share(d)`. The words `ready`, `open`, `exit`, `back`, `insets` and `buzz` are taken.
- A WebView that is not React Native's: `startWebview({ post: (text) => webkit.messageHandlers.app.postMessage(text) })`. It gets `{"dicranum":"open","data":{...}}`, and runs
  `dispatchEvent(new CustomEvent("dicranum", { detail: { type: "back" } }))` in the page.
- `buzz()`, `buzz("success")`, `buzz("error")`: a short knock in the hand, by the app (word `buzz`) or by the browser. Only for what the reader did.
- The frame, sheets, pull to refresh and the rest for a finger: agents/touch.md.
- Nothing may need a pointer that hovers; a control is 44px high under a finger by itself.
