# A dicranum page in a React Native app

`page/` is a dicranum page, `native/` an Expo app with a WebView round it. They talk through `dicranum/webview` ([src/webview.ts](../../src/webview.ts)).

```sh
bun run dev examples/react-native/page             # the page, on http://localhost:3000

cd examples/react-native/native
npm install
EXPO_PUBLIC_PAGE_URL=http://192.168.1.20:3000 npx expo start   # this computer's address in your network; then scan the code with Expo Go
```

An Android emulator reaches this computer at `http://10.0.2.2:3000`, the iOS simulator at `http://localhost:3000`.

What to try: Android's Back with a dialog open, on the page of an order, and on the list; the keyboard over the note; the notch and the foot, upright and on its side;
Share; "About dicranum", which opens in the browser.

`native/DicranumView.tsx` is the part to copy into an app of your own. It shows and listens to pages of one origin only, and hands the system nothing but http, https, mailto and tel.

In a store the page is an `https` address: plain `http` is for trying it out, and both systems refuse it in an app of yours unless told otherwise. A page that is shipped inside the app, as a file,
has not been tried.

Checked on 2026-12-27: the types, the bundles for Android and iOS (`expo export`), and the page in Chrome with an app played by a test. Not on a phone or in a simulator.
