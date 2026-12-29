/**
 * The app's side of dicranum/webview: a WebView that knows the phone's Back button, its edges, and the few words the page says. Copy it into your app.
 * The words are in dicranum's src/webview.ts; one of your own is a line in `on`.
 */
import { useCallback, useEffect, useRef } from "react";
import { BackHandler, Linking, Platform, StyleSheet, Vibration } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

/** Only these are handed to the system: a page must not start other apps by an address of its own making. */
const OUTSIDE = /^(https?|mailto|tel):/i;
const openOutside = (url: unknown) => {
  if (typeof url === "string" && OUTSIDE.test(url)) Linking.openURL(url).catch(() => {});
};
const originOf = (url: string) => /^https?:\/\/[^/?#]+/i.exec(url)?.[0].toLowerCase();

export interface DicranumViewProps {
  /** Where the page is. Only pages of its origin are shown and listened to. */
  url: string;
  /** What to do for each word of the page: { share: (data) => Share.share(data) }. "ready", "open" and "exit" are done here, and "buzz" on Android. */
  on?: Record<string, (data: unknown) => void>;
}

export function DicranumView({ url, on }: DicranumViewProps) {
  const view = useRef<WebView<object>>(null),
    ready = useRef(false),
    insets = useSafeAreaInsets(),
    home = originOf(url);
  const tell = useCallback((type: string, data?: unknown) => {
    // twice: the inner one writes the data, the outer one makes of it a piece of JavaScript that cannot be anything but a string
    const text = JSON.stringify(JSON.stringify({ type, data }));
    view.current?.injectJavaScript(
      `dispatchEvent(new CustomEvent("dicranum", { detail: JSON.parse(${text}) })); true;`,
    );
  }, []);
  const { top, right, bottom, left } = insets;
  const edges = useCallback(
    () => tell("insets", { top, right, bottom, left }),
    [tell, top, right, bottom, left],
  );
  useEffect(() => {
    if (ready.current) edges();
  }, [edges]);

  useEffect(() => {
    // the page answers "exit" when it has nothing to close and nowhere to go back to
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!ready.current) return false;
      tell("back");
      return true;
    });
    return () => back.remove();
  }, [tell]);

  const hear = (e: WebViewMessageEvent) => {
    if (originOf(e.nativeEvent.url) !== home) return;
    let m: { dicranum?: unknown; data?: unknown } | null;
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (typeof m?.dicranum !== "string") return;
    if (m.dicranum === "ready") {
      ready.current = true;
      edges();
    } else if (m.dicranum === "open") openOutside((m.data as { url?: unknown } | undefined)?.url);
    else if (m.dicranum === "exit") BackHandler.exitApp();
    // expo-haptics knocks softer: put it in `on` as "buzz" when your app has it
    else if (m.dicranum === "buzz" && !on?.buzz && Platform.OS === "android") Vibration.vibrate(15);
    else if (on && Object.hasOwn(on, m.dicranum)) on[m.dicranum](m.data);
  };
  const gone = () => {
    ready.current = false;
    view.current?.reload();
  };
  return (
    <WebView<object>
      ref={view}
      source={{ uri: url }}
      style={styles.view}
      onMessage={hear}
      onLoadStart={() => {
        ready.current = false;
      }}
      onShouldStartLoadWithRequest={(r) => {
        if (originOf(r.url) === home || r.url === "about:blank") return true;
        openOutside(r.url);
        return false;
      }}
      onOpenWindow={(e) => openOutside(e.nativeEvent.targetUrl)}
      // the page keeps clear of the edges by itself
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      allowsBackForwardNavigationGestures
      bounces={false}
      overScrollMode="never"
      // the system may end a page that is out of sight
      onContentProcessDidTerminate={gone}
      onRenderProcessGone={gone}
      webviewDebuggingEnabled={__DEV__}
    />
  );
}
const styles = StyleSheet.create({ view: { flex: 1 } });
