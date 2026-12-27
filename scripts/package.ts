/**
 * What goes to npm: bun run package writes it to dist/npm, and it is published from there (npm publish ./dist/npm). In this repository "dicra" is src/ itself;
 * the package has the same files compiled, JavaScript with the types beside it, so that no app has to compile or check dicra's own code. Node reads it as it is.
 */
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const root = join(import.meta.dir, ".."),
  TEXTS = [
    "README.md",
    "LICENSE",
    "THEMES.md",
    "FRAMEWORKS.md",
    "AGENTS.md",
    "COMPONENTS.md",
    "CHANGES.md",
    "ORIGIN.md",
  ];

export async function writePackage(out = join(root, "dist/npm")) {
  const lib = join(out, "lib"),
    src = join(root, "src");
  await rm(out, { recursive: true, force: true });
  await mkdir(lib, { recursive: true });
  const tsc = Bun.spawn(
    [
      process.execPath,
      "x",
      "tsc",
      "-p",
      join(root, "scripts/package.tsconfig.json"),
      "--outDir",
      lib,
    ],
    { cwd: root, stdout: "inherit", stderr: "inherit" },
  );
  if (await tsc.exited) throw new Error("the package does not compile");

  // Node wants the whole file name, and so do an app's types with "moduleResolution": "nodenext"
  const made = new Set([...new Bun.Glob("**/*.js").scanSync(lib)].map((f) => join(lib, f)));
  for (const f of new Bun.Glob("**/*.{css,js,svelte}").scanSync(src))
    await cp(join(src, f), join(lib, f));
  for (const f of new Bun.Glob("**/*.{js,d.ts,svelte}").scanSync(lib)) {
    const file = join(lib, f),
      text = await Bun.file(file).text(),
      up = relative(dirname(file), join(lib, "jsx-runtime.js"));
    await Bun.write(
      file,
      text.replace(
        /\b(from |import\(|import )"(\.{1,2}\/[^"]+|dicra\/jsx-runtime)"/g,
        (all, before: string, to: string) => {
          if (to === "dicra/jsx-runtime")
            return `${before}"${up.startsWith(".") ? up : `./${up}`}"`;
          return made.has(`${resolve(dirname(file), to)}.js`) ? `${before}"${to}.js"` : all;
        },
      ),
    );
  }
  for (const f of TEXTS) await cp(join(root, f), join(out, f));

  const {
    private: _,
    devDependencies: _d,
    scripts: _s,
    packageManager: _p,
    ...about
  } = await Bun.file(join(root, "package.json")).json();
  const both = (path: string) => ({ types: `./lib/${path}.d.ts`, default: `./lib/${path}.js` });
  await Bun.write(
    join(out, "package.json"),
    JSON.stringify(
      {
        ...about,
        sideEffects: ["*.css", "./lib/debug.js"],
        files: ["lib", ...TEXTS],
        imports: {
          "#html": {
            browser: "./lib/frameworks/html.browser.js",
            default: "./lib/frameworks/html.js",
          },
        },
        exports: {
          ".": both("index"),
          "./package.json": "./package.json",
          "./*.css": "./lib/*.css",
          "./*.js": "./lib/*.js",
          // Vite leaves a package that says "svelte" to Svelte's own plugin
          "./svelte": {
            types: "./lib/svelte.d.ts",
            svelte: "./lib/svelte.js",
            default: "./lib/svelte.js",
          },
          "./*": both("*"),
        },
      },
      null,
      2,
    ) + "\n",
  );
  return out;
}

if (import.meta.main)
  console.log(`${relative(process.cwd(), await writePackage())}: npm publish ./dist/npm`);
