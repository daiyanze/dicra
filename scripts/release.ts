/**
 * What a push publishes to npm (.github/workflows/publish.yml). main: the version in package.json, as "latest", when npm does not have it yet. develop:
 * a preview of the version to come, as "preview", at every push. bun scripts/release.ts main|develop says which; --pack <folder> writes the package there too,
 * and for main the words of its GitHub release, notes.md.
 */
import { appendFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { splitNotes } from "../site/diff";
import { writePackage } from "./package";

export type Release = { version: string; tag: "latest" | "preview" };

/** number: the version in package.json. published: what npm has. notes: CHANGES.md. run: a number that only grows. null: nothing to publish. */
export function release(
  branch: string,
  number: string,
  published: readonly string[],
  notes: string,
  run: number,
): Release | null {
  const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(number);
  if (!parts)
    throw new Error(`package.json says ${number}: write a plain version such as 0.2.0 there`);
  const out = published.includes(number);
  if (branch === "develop") {
    // after 0.1.0 comes at least 0.1.1, so a preview stands above the last version and below the next, whichever that will be
    const next = out ? `${parts[1]}.${parts[2]}.${Number(parts[3]) + 1}` : number,
      version = `${next}-preview.${run}`;
    return published.includes(version) ? null : { version, tag: "preview" };
  }
  if (branch !== "main") throw new Error(`nothing is published from ${branch}`);
  const said = splitNotes(notes);
  if (said.next)
    throw new Error(
      `CHANGES.md still has changes under “未发布”. Give them a version and a date there, and write the same version in package.json (now ${number}${out ? ", which npm has" : ""})`,
    );
  if (out) return null;
  if (!said[number]) throw new Error(`CHANGES.md has no words for ${number}`);
  return { version: number, tag: "latest" };
}

/** What the GitHub release of a version says: its part of CHANGES.md, and where to see it drawn. */
export const releaseNotes = (notes: string, version: string, site: string) =>
  `${splitNotes(notes)[version]}\n\n---\n\n[对照上一个版本](${site}zh/#/changes/${version}) · [What changed, in English](${site}en/#/changes/${version})\n`;

async function onNpm(name: string): Promise<string[]> {
  const r = await fetch(`https://registry.npmjs.org/${name}`, {
    headers: { accept: "application/vnd.npm.install-v1+json" },
  });
  if (!r.ok) throw new Error(`npm answers ${r.status} for ${name}`);
  return Object.keys(((await r.json()) as { versions: object }).versions);
}

if (import.meta.main) {
  const root = join(import.meta.dir, ".."),
    [branch = "", flag, folder] = process.argv.slice(2),
    { name, version, homepage } = await Bun.file(join(root, "package.json")).json(),
    notes = await Bun.file(join(root, "CHANGES.md")).text(),
    is = release(
      branch,
      version,
      await onNpm(name),
      notes,
      Number(process.env.GITHUB_RUN_NUMBER ?? 0),
    );
  console.log(
    is ? `${name}@${is.version}, as ${is.tag}` : `npm has ${version}: nothing to publish`,
  );
  if (is && flag === "--pack") {
    const made = await writePackage(),
      file = join(made, "package.json"),
      to = resolve(folder);
    await Bun.write(
      file,
      `${JSON.stringify({ ...(await Bun.file(file).json()), version: is.version }, null, 2)}\n`,
    );
    await mkdir(to, { recursive: true });
    const p = Bun.spawn([process.execPath, "pm", "pack", "--quiet", "--destination", to], {
      cwd: made,
      stderr: "inherit",
    });
    if (await p.exited) throw new Error("bun pm pack failed");
    if (is.tag === "latest")
      await Bun.write(join(to, "notes.md"), releaseNotes(notes, version, homepage));
  }
  if (process.env.GITHUB_OUTPUT)
    await appendFile(
      process.env.GITHUB_OUTPUT,
      `version=${is?.version ?? ""}\ntag=${is?.tag ?? ""}\n`,
    );
}
