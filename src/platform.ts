/**
 * What dicranum needs from the place it runs in: an address, a store, the network, a way to open another site. Everything else in
 * dicranum goes through here, so an app can run where there is no web server behind it (an extension's page, a webview in a
 * native app) by handing in its own. The web is what is there when nobody says otherwise; webview.ts hands in what a native app needs.
 *
 *   setPlatform({ net: { fetch: (url, init) => fetch(new URL(url, "https://api.example.com"), init) } });   // before startRouter()
 *
 * An app address is always written from the app's own root, "/terms?day=1#top", whatever the browser's address bar says:
 * the platform turns one into the other. Each part stands alone, so a page that only fetches carries no address code.
 */
import { stripBase, withBase } from "./links";

export interface Address {
  /** The app address on screen: path, query and #part. */
  read(): string;
  /** A new entry in the history. */
  push(to: string): void;
  /** The entry on screen gets another address; its state (where it was scrolled to) stays. */
  replace(to: string): void;
  /** Calls fn after Back, Forward or a #part link. Returns the way to stop. */
  onChange(fn: () => void): () => void;
  /** What an app address is as an href: "/terms" may be "/app/terms" or "#/terms". Anything else comes back as it is. */
  href(to: string): string;
  /** The app address a link leads to, from its resolved URL; null when it leads out of the app. */
  inside(url: URL): string | null;
  /** True: a #part link on the page is left to the browser. False: the app's address itself lives after the #, so the router takes them. */
  anchors: boolean;
}
/** Small values kept between visits. Never throws. It answers at once: a store that is slow to read is read before setPlatform(). */
export interface Store {
  get(key: string): string | null;
  set(key: string, value: string | null): void;
}
export interface Net {
  fetch(url: string, init?: RequestInit): Promise<Response>;
}
/** Opens another site. null: the browser follows the link by itself, in a new tab. */
export interface External {
  open: ((url: string) => void) | null;
}
export interface Platform {
  address: Address;
  store: Store;
  net: Net;
  external: External;
}

/** The browser's own address bar, with the app at the site's root or under a folder of it ("/app"). */
export const webAddress = (base = "", serverPaths?: RegExp): Address => {
  const href = (to: string) => withBase(to, base, serverPaths);
  return {
    read: () => stripBase(location.pathname, base) + location.search + location.hash,
    push: (to) => history.pushState(null, "", href(to)),
    replace: (to) => history.replaceState(history.state, "", href(to)),
    onChange: (fn) => {
      addEventListener("popstate", fn);
      return () => removeEventListener("popstate", fn);
    },
    href,
    inside(url) {
      // a link written before the base was put on it (drawn this instant) still counts as the app's
      const path = href(url.pathname);
      if (url.origin !== location.origin || (base && path !== base && !path.startsWith(base + "/")))
        return null;
      return stripBase(path, base) + url.search + url.hash;
    },
    anchors: true,
  };
};

/** An address kept after the #, for pages with no server behind them: files in an app or an extension, a folder of static files. */
export const hashAddress = (): Address => {
  const href = (to: string) => (to.startsWith("/") && !to.startsWith("//") ? `#${to}` : to),
    read = () => (location.hash.startsWith("#/") ? location.hash.slice(1) : "/");
  return {
    read,
    push: (to) => history.pushState(null, "", href(to)),
    replace: (to) => history.replaceState(history.state, "", href(to)),
    onChange: (fn) => {
      addEventListener("popstate", fn);
      return () => removeEventListener("popstate", fn);
    },
    href,
    inside(url) {
      if (url.href.split("#")[0] !== location.href.split("#")[0]) return null;
      // "#/terms" is a page; "#part" a part of the one on screen
      return url.hash.startsWith("#/") ? url.hash.slice(1) : `${read().split("#")[0]}${url.hash}`;
    },
    anchors: false,
  };
};

export const address: Address = /* @__PURE__ */ webAddress();
export const store: Store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* lasts for this visit */
    }
  },
};
export const net: Net = { fetch: (url, init) => fetch(url, init) };
export const external: External = { open: null };

/** Puts other parts in place of the web's. Call it before the app starts. Returns the way back to what was there, for tests. */
export function setPlatform(p: Partial<Platform>): () => void {
  const was: Platform = {
    address: { ...address },
    store: { ...store },
    net: { ...net },
    external: { ...external },
  };
  Object.assign(address, p.address);
  Object.assign(store, p.store);
  Object.assign(net, p.net);
  Object.assign(external, p.external);
  return () => {
    setPlatform(was);
  };
}

/** Opens another site from code, where a link will not do. */
export const openExternal = (url: string) => {
  if (external.open) external.open(url);
  else window.open(url, "_blank", "noopener");
};

/** The site's origin; a page opened from a file has none, and an address needs one to be taken apart. */
export const origin = () => (location.origin === "null" ? "http://app" : location.origin);
/** An app address (default: the one on screen) taken apart: pathname, searchParams, hash. */
export const appUrl = (to = address.read()) =>
  to.startsWith("/") ? new URL(origin() + to) : new URL(to, origin());
