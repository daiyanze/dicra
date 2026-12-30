# Working on dicranum itself

For a change in this repository. An app that uses dicranum needs none of it.

## While developing

`bun run dev <folder>` serves an app with your changes shown as you save (scripts/dev.ts). When something redraws too often or not at
all, run `uiTrace()` in the console there: each write lists the parts that ran for it, with file and line of code.

## Tests

- `bun test`. DOM tests run in happy-dom: `GlobalRegistrator.register(...)` first, then `await import(...)` the
  code under test (see test/*.test.ts). happy-dom has no layout (`offsetParent`, sizes) and no `SVGAElement`.
- `bun run test:chrome` runs test/dom again in a real Chrome, plus test/chrome/: focus, carets, input
  methods. Run it after changing jsx-runtime, list, render or server.
- Keep logic that needs testing in plain `.ts` files that touch no DOM: they are tested without a browser and run in a Worker too.
- A change of a component, a function or a type gets a line in CHANGES.md under "未发布", with its name as the code has it. `bun run site` lists the names left out.
  What someone has to look at after updating is a point that begins "要核对：": the site makes a box to tick of it. A version written there is shown as that version before its tag is there, and says so.
- A new `.tsx` in src/ has `/** @jsxRuntime automatic */` and, on the next line, `/** @jsxImportSource dicranum */` under its first comment (`bun test` checks): in an installed package a bundler reads no tsconfig.json, and TypeScript reads one name in a comment.
- The package is not `src/` but what `bun run package` compiles from it into dist/npm. After a change to imports between files, to exports or to package.json, run `bun run test:package`.
- An issue "dicranum 和各框架的最新版不兼容" comes from the workflow `latest`. See it here with `bun run test:package --latest`, mend it, and raise the versions in test/install/*/package.json (then `bun install` there), so that CI keeps testing them.
- `bun run format` lays the code out (Biome, biome.json) and CI fails when it was not run. A comment on a member stands on a line of its own above it: at the end of the line before, the formatter gives it to
  that one.
- After a new or changed message in `oops()`, `bun scripts/short.ts --write` and commit ERRORS.md: production builds show its number (`error 12`), and `warn()` is left out there. A check that only leads to a warning starts with `DEV &&` (src/dev.ts), and is left out too.
- After a change in src/, `bun run size --write` and commit size.json: CI fails when it is out of date.

## Components and CSS

- A new component has three files: headless/x.ts, shapes/x.css (each own variable falls back to a global one where it is used, and is reset in
  `:where([data-ui])`), and a line in THEMES.md. `bun test` checks the last two.
- It has a page of its own in the documentation: a line in site/parts.ts (its family, states and variables), and its size in scripts/size.ts. `bun test` checks both.
- The documentation is in Chinese and in English. After a change of a comment, of one of the documents it shows, or of CHANGES.md, run `bun run translate` and write the translations it left empty in `site/translations/`. `bun test` fails while one is missing.
- Designing or restyling a page (site/, examples/, a theme): follow `.claude/skills/design-pages/SKILL.md`, from references to the review. The look of the documentation is in `site/DESIGN.md`.
- Before adding a class name, search the whole repository for it. Short names collide: `.st` (rating stars)
  once shrank the status pills, `.scroll` once pushed tables under the footer.
- A component is told about in one file of agents/, and named in the table at the top of AGENTS.md (`bun test` checks both). AGENTS.md itself is read for every task: only what every page needs goes in.

## Releasing

Nobody runs `npm publish`: `.github/workflows/publish.yml` does it once CI has passed.

- **develop** is where changes go. Every push there publishes a preview, `npm install dicranum@preview`, numbered `0.1.1-preview.12`: above the last version, below the next.
- **main** holds what is released. For a new version: on develop, turn "未发布" in CHANGES.md into the version and the date and write the version in package.json, then merge develop into main. It goes to npm as `latest`
  after Safari and Firefox pass too, and gets its tag and a GitHub release with its part of CHANGES.md. When npm has that version already, nothing is published.
- A pull request to main fails while CHANGES.md has points under "未发布": they would reach main without a version. `bun scripts/release.ts main` says what a merge would publish.
- 0.x: a change that needs other code in apps raises the second number (0.1 to 0.2), anything else the third.
- When a job fails, run the failed jobs again. A version that npm has cannot be replaced: raise the number.
