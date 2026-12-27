/** An address kept after the #, for pages with no server behind them: what an extension or a webview would hand to setPlatform(). For tests only. */
import type { Address } from "../src/platform";

export function hashAddress(): Address {
  const doc = () => location.href.split("#")[0],
    href = (to: string) => (to.startsWith("/") && !to.startsWith("//") ? `#${to}` : to);
  return {
    read: () => (location.hash.startsWith("#/") ? location.hash.slice(1) : "/"),
    push: (to) => history.pushState(null, "", href(to)),
    replace: (to) => history.replaceState(history.state, "", href(to)),
    onChange: (fn) => {
      addEventListener("popstate", fn);
      return () => removeEventListener("popstate", fn);
    },
    href,
    inside(url) {
      if (url.href.split("#")[0] !== doc()) return null;
      // "#/terms" is a page; "#part" a part of the one on screen
      return url.hash.startsWith("#/")
        ? url.hash.slice(1)
        : `${this.read().split("#")[0]}${url.hash}`;
    },
    anchors: false,
  };
}
