/**
 * Code into lines of HTML with its words, strings, numbers and comments marked, for <CodeBlock>. Small, with no DOM, and no parser: it finds words, it does
 * not understand the code, so now and then one is marked wrong. The text itself is always whole and escaped, whatever the language.
 *
 *   codeLines("let a = 1; // one", "ts")      ['<span class="code-key">let</span> a = <span class="code-num">1</span>; …']
 */
import { esc } from "./html";

type Kind = "note" | "str" | "num" | "key" | "name";
interface Lang {
  /** Its named groups are kinds; word is looked up in keys. */
  find: RegExp;
  keys?: Set<string>;
  /** Its words are the same in capitals. */
  anyCase?: boolean;
}

const words = (s: string) => new Set(s.split(" "));
const find = (flags: string, ...parts: string[]) => new RegExp(parts.join("|"), `g${flags}`);
// Text of any kind comes here, so no part may look far ahead from every place in it.
// END: up to its end, or to that of the code, which may still be on its way
const END = "(?![\\s\\S])",
  BLOCK = `\\/\\*[\\s\\S]*?(?:\\*\\/|${END})`,
  DOUBLE = `"(?:\\\\.|[^"\\\\\\n])*"?`,
  SINGLE = `'(?:\\\\.|[^'\\\\\\n])*'?`,
  TICK = `\`(?:\\\\[\\s\\S]|[^\`\\\\])*(?:\`|${END})`,
  WORD = "(?<word>[A-Za-z_$][\\w$]*)",
  NUM = "(?<num>0x[\\da-fA-F_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?[a-z%]*)";

const js: Lang = {
  find: find(
    "",
    `(?<note>\\/\\/.*|${BLOCK})`,
    // one ' with no other after it is an apostrophe in the text of a tag
    `(?<str>${DOUBLE}|'(?:\\\\.|[^'\\\\\\n]){0,999}'|${TICK}|(?=\\/)(?<=(?:[(,=:[!&|?{};]|=>|return)\\s*)\\/(?![*/])(?:\\\\.|\\[(?:\\\\.|[^\\]\\\\\\n]){0,99}\\]|[^/[\\\\\\n]){1,300}\\/[a-z]*)`,
    // a tag, and what is set on it
    `(?<name>(?<=<\\/?)[A-Za-z][\\w.]*(?=[\\s/>])|(?<![\\w-])[A-Za-z][\\w-]*(?==["{]))`,
    NUM,
    WORD,
  ),
  keys: words(
    "abstract any as async await boolean break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let namespace never new null number of private protected public readonly return satisfies set static string super switch symbol this throw true try type typeof undefined unknown var void while with yield",
  ),
};
/** Java, C, Go and the others with braces: what is a word in one of them is marked in all. */
const braces: Lang = {
  find: find(
    "",
    `(?<note>\\/\\/.*|${BLOCK})`,
    // 'a' is one letter there, and 'a alone a lifetime
    `(?<str>"""[\\s\\S]*?(?:"""|${END})|${DOUBLE}|${TICK}|'(?:\\\\[^'\\n]+|[^'\\\\\\n])')`,
    NUM,
    WORD,
  ),
  keys: words(
    "abstract as async auto await bool boolean break byte case catch chan char class const constexpr continue data def default defer delete do double dyn else enum explicit extends extern false final finally float fn for foreach func fun go goto guard if impl implements import in int interface internal is lateinit let long loop map match mod module move mut namespace new nil null nullptr object operator out override package private protected pub public range readonly record ref return sealed select self short signed sizeof static string struct super suspend switch template this throw throws trait true try type typedef typename union unsafe unsigned use using val var virtual void volatile when where while yield",
  ),
};
const php: Lang = {
  find: find(
    "",
    `(?<note>\\/\\/.*|#(?!\\[).*|${BLOCK})`,
    `(?<str>${DOUBLE}|${SINGLE})`,
    "(?<name>\\$\\w+)",
    NUM,
    WORD,
  ),
  keys: words(
    "abstract array as bool break case catch class const continue declare default do echo else elseif enum extends false final finally fn for foreach function global if implements include instanceof int interface match namespace new null private protected public readonly require require_once return self static string switch this throw trait true try use var void while yield",
  ),
};
const hash = (keys: string, ...more: string[]): Lang => ({
  find: find(
    "",
    "(?<note>(?<!\\S)#.*)",
    `(?<str>[bfru]{0,2}(?:"""[\\s\\S]*?(?:"""|${END})|'''[\\s\\S]*?(?:'''|${END}))|${DOUBLE}|${SINGLE})`,
    ...more,
    NUM,
    WORD,
  ),
  keys: words(keys),
});
const py = hash(
    "False None True and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield",
    "(?<name>@[\\w.]+)",
  ),
  rb = hash(
    "alias and begin break case class def do else elsif end ensure false for if in module next nil not or redo require rescue retry return self super then true undef unless until when while yield",
    "(?<name>[@$]+\\w+|(?<!:):\\w+)",
  ),
  sh = hash(
    "case cd do done echo elif else esac exit export fi for function if in local read return set source sudo then unset until while",
    "(?<name>\\$\\{?\\w+\\}?|(?<!\\S)--?[A-Za-z][\\w-]*)",
  ),
  conf = hash(
    "true false null yes no on off True False",
    '(?<name>(?<![\\w./-])(?:[\\w./-]+(?=:(?:\\s|$))|[\\w.-]+(?=[ \\t]*=))|\\[[\\w. "-]+\\](?=\\s*\\n))',
  );
const sql: Lang = {
  find: find(
    "",
    `(?<note>--.*|${BLOCK})`,
    `(?<str>'(?:''|[^'])*'?|${DOUBLE}|\`[^\`\\n]*\`?)`,
    NUM,
    WORD,
  ),
  keys: words(
    "add all alter and as asc begin between by case cast check column commit constraint create cross default delete desc distinct drop else end exists false foreign from full group having if ilike in index inner insert into is join key left like limit not null offset on or order outer over partition primary references returning right rollback select set table then true union unique update using values view when where window with",
  ),
  anyCase: true,
};
const css: Lang = {
  find: find(
    "",
    `(?<note>${BLOCK}|(?<!\\S)\\/\\/.*)`,
    `(?<str>${DOUBLE}|${SINGLE})`,
    "(?<key>@[\\w-]+|!important)",
    "(?<name>[$-]?[A-Za-z-][\\w-]*(?=\\s*:))",
    "(?<num>#[\\da-fA-F]{3,8}\\b|(?<![\\w-])-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)[a-z%]*)",
    // taken whole, so that no number is found in it
    "(?<word>[A-Za-z_-][\\w-]*)",
  ),
};
const html: Lang = {
  find: find(
    "",
    `(?<note><!--[\\s\\S]*?(?:-->|${END}))`,
    `(?<key><\\/?[A-Za-z][\\w:.-]*|<![A-Za-z]+|\\/?>)`,
    `(?<str>(?<==)(?:"[^"]*"?|'[^']*'?))`,
    "(?<name>(?<![\\w:@.#-])[\\w:@.#-]+(?==[\"'{]))",
  ),
};
const json: Lang = {
  find: find(
    "",
    `(?<note>\\/\\/.*|${BLOCK})`,
    `(?<name>"(?:\\\\.|[^"\\\\\\n])*"(?=\\s*:))`,
    `(?<str>${DOUBLE})`,
    "(?<num>-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)",
    WORD,
  ),
  keys: words("true false null"),
};

const LANGS: Record<string, Lang> = {};
for (const [lang, names] of [
  [js, "js jsx ts tsx mjs cjs mts cts javascript typescript"],
  [
    braces,
    "c h cc cpp c++ cs csharp c# java go golang rust rs swift kotlin kt scala dart groovy proto objc",
  ],
  [php, "php"],
  [py, "py python python3"],
  [rb, "rb ruby"],
  [sh, "sh bash zsh shell console fish dockerfile docker make makefile"],
  [conf, "yaml yml toml ini conf env properties"],
  [sql, "sql mysql postgres postgresql psql sqlite plsql"],
  [css, "css scss less sass"],
  [html, "html xml svg vue svelte xhtml"],
  [json, "json json5 jsonc"],
] as const)
  for (const n of names.split(" ")) LANGS[n] = lang;

/** More than this is shown as plain text: marking it would hold up the page. */
const MOST = 200_000;

/** The lines of a piece of code as HTML that is safe to put in a page. An unknown language, or none, is plain text. */
export function codeLines(code: string, lang = ""): string[] {
  const known = Object.hasOwn(LANGS, lang.toLowerCase()) && LANGS[lang.toLowerCase()];
  if (!known || code.length > MOST) return esc(code).split("\n");
  const { find, keys, anyCase } = known;
  let out = "",
    at = 0;
  for (const m of code.matchAll(find)) {
    const g = m.groups!,
      text = m[0],
      end = m.index + text.length;
    let kind: Kind | undefined;
    if (g.word !== undefined) {
      if (keys?.has(anyCase ? text.toLowerCase() : text)) kind = "key";
      else if (keys && code[end] === "(") kind = "name";
    } else kind = (["note", "str", "num", "key", "name"] as const).find((k) => g[k] !== undefined);
    if (!kind) continue;
    out += esc(code.slice(at, m.index));
    // a comment of several lines is marked in each
    out += esc(text).replace(/[^\n]+/g, (s) => `<span class="code-${kind}">${s}</span>`);
    at = end;
  }
  return (out + esc(code.slice(at))).split("\n");
}
