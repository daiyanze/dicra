/** The language of this copy of the site: the build writes one for each, and <html lang> says which. Nothing changes it while a page is open. */
export const zh = globalThis.document?.documentElement.lang !== "en";
/** The same thing in both languages. For JSX, which would be made twice, write {zh ? ... : ...}. */
export const t = <T>(chinese: T, english: T): T => (zh ? chinese : english);
/** What Intl calls it. */
export const LOCALE = t("zh-CN", "en-US");
/** The languages, each by its own name; the id is its folder. */
export const LANGS = [
  { id: "zh", lang: "zh-CN", label: "中文" },
  { id: "en", lang: "en", label: "English" },
] as const;
