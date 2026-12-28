/**
 * bun run translate: brings site/translations in line with the source, after a comment, a document or CHANGES.md changed. What is new is put in with an
 * empty translation, to be written by hand; what the source no longer has is taken out. Fails while a translation is empty.
 */
import { join } from "node:path";
import { readCheckout } from "../site/read";
import { checkWords } from "../site/translate";

const root = join(import.meta.dir, ".."),
  all = await checkWords(await readCheckout(root), (f) => Bun.file(join(root, f)).text());
let empty = 0;
for (const { name, file, now, missing, gone } of all) {
  if (gone.length) console.log(`${name}: ${gone.length} taken out`);
  await Bun.write(file, `${JSON.stringify(now, null, 2)}\n`);
  if (missing.length) console.log(`${file}: ${missing.length} to translate`);
  for (const p of missing) console.log(`  ${p}`);
  empty += missing.length;
}
console.log(
  empty ? "Write each in the other language, then run this again." : "Nothing to translate.",
);
process.exit(empty ? 1 : 0);
