/** A component's page as Markdown, to hand to an AI: how it is used, what it takes, and the code of its states. */
import { FRAMEWORKS, type Export, type SiteData } from "./model";
import type { PartPage } from "./parts";
import { blocks } from "./words";

const fence = (code: string) => `\`\`\`tsx\n${code}\n\`\`\``;
/** "a | b" in a cell would end it. */
const cell = (s: string) => s.replaceAll("|", "\\|").replace(/\s+/g, " ");
const comment = (text: string) =>
  blocks(text)
    .map((b) => (b.code ? fence(b.text) : b.text))
    .join("\n\n");

function told(name: string, e: Export): string {
  const all = Object.entries(e.members ?? {});
  return [
    `### ${e.kind === "component" ? `<${name}>` : name}`,
    e.doc,
    e.members ? "" : fence(e.sig),
    all.length
      ? `| Name | Type | Default | What it is |\n| --- | --- | --- | --- |\n${all.map(([k, m]) => `| \`${k}\`${m.optional ? "" : " (required)"} | \`${cell(m.type)}\` | ${m.first ? `\`${cell(m.first)}\`` : ""} | ${cell(m.doc ?? "")} |`).join("\n")}`
      : "",
    e.html ? "It takes the attributes of its HTML element too." : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function pageForAI(
  p: PartPage,
  d: SiteData,
  exports: readonly (readonly [string, Export])[],
  stateName: (s: string) => string,
): string {
  const states = Object.entries(d.code[p.id] ?? {}),
    vars = p.shapes.flatMap((s) => d.vars[s] ?? []);
  return `${[
    `# ${p.title}: ${p.names}`,
    p.about,
    `From dicra ${d.version === "next" ? "(not released yet)" : d.version}. Everything is imported from \`"dicra"\`. The rules for writing dicra are in ${d.repo}/blob/main/AGENTS.md`,
    ...p.files.filter((f) => d.heads[f]).map((f) => `## ${f}\n\n${comment(d.heads[f])}`),
    "## API",
    ...exports.map(([name, e]) => told(name, e)),
    ...(states.length
      ? [
          "## Examples",
          ...states.map(
            ([name, c]) =>
              `### ${stateName(name)} (${name})\n\n${fence(c.code)}${c.uses ? `\n\nIt uses:\n\n${fence(c.uses)}` : ""}`,
          ),
        ]
      : []),
    ...(d.uses[p.id]
      ? [
          "## In other frameworks",
          `The same part as a component of the framework. Rules: ${d.repo}/blob/main/FRAMEWORKS.md`,
          ...FRAMEWORKS.map(
            (f) => `### ${f.label}\n\n\`\`\`${f.end}\n${d.uses[p.id][f.id]}\n\`\`\``,
          ),
        ]
      : []),
    ...(vars.length
      ? [
          `## CSS variables\n\nUnset, each falls back on a global one.\n\n${vars.map((v) => `- \`${v}\``).join("\n")}`,
        ]
      : []),
  ].join("\n\n")}\n`;
}
