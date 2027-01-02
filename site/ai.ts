/** A component's page as Markdown, to hand to an AI: how it is used, what it takes, and the code of its states. */
import { t } from "./lang";
import { FRAMEWORKS, type Export, type SiteData } from "./model";
import { namesOf, type PartPage } from "./parts";
import { usage } from "./words";

const fence = (code: string) => `\`\`\`tsx\n${code}\n\`\`\``;
/** "a | b" in a cell would end it. */
const cell = (s: string) => s.replaceAll("|", "\\|").replace(/\s+/g, " ");
const comment = (text: string, p: PartPage) =>
  usage(text, namesOf(p), p.others)
    .map((b) => (b.code ? fence(b.text) : b.text))
    .join("\n\n");

function told(name: string, e: Export): string {
  const all = Object.entries(e.members ?? {});
  return [
    `### ${e.kind === "component" ? `<${name}>` : name}`,
    e.doc,
    e.members ? "" : fence(e.sig),
    all.length
      ? `${t("| 名字 | 类型 | 默认值 | 说明 |", "| Name | Type | Default | What it is |")}\n| --- | --- | --- | --- |\n${all.map(([k, m]) => `| \`${k}\`${m.optional ? "" : t("（必填）", " (required)")} | \`${cell(m.type)}\` | ${m.first ? `\`${cell(m.first)}\`` : ""} | ${cell(m.doc ?? "")} |`).join("\n")}`
      : "",
    e.html
      ? t("还可以写对应 HTML 标签的属性。", "It takes the attributes of its HTML element too.")
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** The files whose comment tells how it is used. */
export const headsOf = (p: PartPage, d: SiteData) =>
  p.untold ? [] : p.files.filter((f) => d.heads[f]);
export const varsOf = (p: PartPage, d: SiteData) =>
  p.shapes
    .flatMap((s) => d.vars[s] ?? [])
    .filter((v) => !p.vars || p.vars.some((begin) => v === begin || v.startsWith(`${begin}-`)));

export function pageForAI(
  p: PartPage,
  d: SiteData,
  exports: readonly (readonly [string, Export])[],
  stateName: (s: string) => string,
): string {
  const states = Object.entries(d.code[p.part] ?? {}).filter(
      ([name]) => !p.states || p.states.includes(name),
    ),
    vars = varsOf(p, d),
    uses = p.uses && d.uses[p.uses],
    from = exports[0]?.[1].from ?? "dicranum";
  return `${[
    `# ${p.title}: ${p.names}`,
    p.about,
    t(
      `来自 dicranum ${d.version === "next" ? "（未发布）" : d.version}。全部从 \`"${from}"\` 引入。写 dicranum 的规则在 ${d.repo}/blob/main/AGENTS.md`,
      `From dicranum ${d.version === "next" ? "(not released yet)" : d.version}. Everything is imported from \`"${from}"\`. The rules for writing dicranum are in ${d.repo}/blob/main/AGENTS.md`,
    ),
    ...headsOf(p, d).map((f) => `## ${f}\n\n${comment(d.heads[f], p)}`),
    ...(exports.length
      ? [t("## 参数", "## API"), ...exports.map(([name, e]) => told(name, e))]
      : []),
    ...(states.length
      ? [
          t("## 例子", "## Examples"),
          ...states.map(
            ([name, c]) =>
              `### ${stateName(name)}\n\n${fence(c.code)}${c.uses ? `\n\n${t("其中用到的：", "It uses:")}\n\n${fence(c.uses)}` : ""}`,
          ),
        ]
      : []),
    ...(uses
      ? [
          t("## 用在别的框架里", "## In other frameworks"),
          `${t("同一个东西，做成了那个框架的组件。规则：", "The same part as a component of the framework. Rules: ")}${d.repo}/blob/main/FRAMEWORKS.md`,
          ...FRAMEWORKS.map((f) => `### ${f.label}\n\n\`\`\`${f.end}\n${uses[f.id]}\n\`\`\``),
        ]
      : []),
    ...(vars.length
      ? [
          `${t("## 样式变量\n\n没设置的用全局变量。", "## CSS variables\n\nUnset, each falls back on a global one.")}\n\n${vars.map((v) => `- \`${v}\``).join("\n")}`,
        ]
      : []),
  ].join("\n\n")}\n`;
}
