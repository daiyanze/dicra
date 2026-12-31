/**
 * What goes to npm: bun run package writes it to dist/npm, and it is published from there (npm publish ./dist/npm). In this repository "dicranum" is src/ itself;
 * the package has the same files compiled, JavaScript with the types beside it, so that no app has to compile or check dicranum's own code. Node reads it as it is.
 */
import { cp, mkdir, rm } from "node:fs/promises";
import { numbers, short } from "./short";
import { dirname, join, relative, resolve } from "node:path";

const root = join(import.meta.dir, ".."),
  TEXTS = [
    "README.md",
    "LICENSE",
    "THEMES.md",
    "FRAMEWORKS.md",
    "KITS.md",
    "AGENTS.md",
    "agents",
    "COMPONENTS.md",
    "CHANGES.md",
    "ERRORS.md",
    "ORIGIN.md",
  ];

export async function writePackage(out = join(root, "dist/npm")) {
  const lib = join(out, "lib"),
    src = join(root, "src");
  await rm(out, { recursive: true, force: true });
  await mkdir(lib, { recursive: true });
  const tsc = async (...args: string[]) => {
    const p = Bun.spawn([process.execPath, "x", "tsc", ...args], {
      cwd: root,
      stdout: "inherit",
      stderr: "inherit",
    });
    if (await p.exited) throw new Error("the package does not compile");
  };
  await tsc("-p", join(root, "scripts/package.tsconfig.json"), "--outDir", lib);

  // the same once more for production, with numbers for messages
  const work = join(root, "dist/short"),
    of = await numbers();
  await rm(work, { recursive: true, force: true });
  await cp(src, join(work, "src"), { recursive: true });
  // its own package.json: "dicranum/jsx-runtime" and "#html" are then the files in there, and not those of this repository
  await cp(join(root, "package.json"), join(work, "package.json"));
  for (const f of new Bun.Glob("**/*.{ts,tsx}").scanSync(src))
    await Bun.write(
      join(work, "src", f),
      short(join(src, f), await Bun.file(join(src, f)).text(), of),
    );
  await Bun.write(
    join(work, "tsconfig.json"),
    JSON.stringify({
      extends: "../../scripts/package.tsconfig.json",
      compilerOptions: {
        declaration: false,
        noCheck: true,
        rootDir: "src",
        outDir: join(lib, "short"),
      },
      include: ["src"],
    }),
  );
  await tsc("-p", join(work, "tsconfig.json"));
  for (const f of new Bun.Glob("**/*.svelte").scanSync(src))
    await cp(join(src, f), join(lib, "short", f));

  // Node wants the whole file name, and so do an app's types with "moduleResolution": "nodenext"
  const made = new Set([...new Bun.Glob("**/*.js").scanSync(lib)].map((f) => join(lib, f)));
  // src/shapes and src/themes are links to rotalacss: its files go in, so that an app installs dicranum alone
  for (const f of new Bun.Glob("**/*.{css,js,svelte}").scanSync({ cwd: src, followSymlinks: true }))
    await cp(join(src, f), join(lib, f));
  for (const f of new Bun.Glob("**/*.{js,d.ts,svelte}").scanSync(lib)) {
    const file = join(lib, f),
      text = await Bun.file(file).text(),
      up = relative(
        dirname(file),
        join(lib, f.startsWith("short") ? "short" : "", "jsx-runtime.js"),
      );
    await Bun.write(
      file,
      text.replace(
        /\b(from |import\(|import )"(\.{1,2}\/[^"]+|dicranum\/jsx-runtime)"/g,
        (all, before: string, to: string) => {
          if (to === "dicranum/jsx-runtime")
            return `${before}"${up.startsWith(".") ? up : `./${up}`}"`;
          return made.has(`${resolve(dirname(file), to)}.js`) ? `${before}"${to}.js"` : all;
        },
      ),
    );
  }
  for (const f of TEXTS) await cp(join(root, f), join(out, f), { recursive: true });

  const {
    private: _,
    devDependencies: _d,
    scripts: _s,
    packageManager: _p,
    ...about
  } = await Bun.file(join(root, "package.json")).json();
  const js = (path: string) => ({
    production: `./lib/short/${path}.js`,
    default: `./lib/${path}.js`,
  });
  const both = (path: string) => ({ types: `./lib/${path}.d.ts`, ...js(path) });
  await Bun.write(
    join(out, "package.json"),
    JSON.stringify(
      {
        ...about,
        sideEffects: [
          "*.css",
          "./lib/debug.js",
          "./lib/filters.js",
          "./lib/short/debug.js",
          "./lib/short/filters.js",
        ],
        files: ["lib", ...TEXTS],
        imports: {
          "#html": {
            // Cloudflare's builder says "browser" too, and it is a server
            workerd: js("frameworks/html"),
            browser: "./lib/frameworks/html.browser.js",
            ...js("frameworks/html"),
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
            svelte: js("svelte"),
            ...js("svelte"),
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
