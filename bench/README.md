# The benchmarks

## The data table

`bun bench/table.ts [times]` builds `examples/table` (100,000 made-up rows), opens it in headless Chrome and times each step from just before the press
to the second animation frame after it, so 33 ms is the least there can be. The first time sorts; later ones use the order that was kept. Typing rests
250 ms before it filters: that is not in the numbers. 2026-12-25, Chrome 159, 4 cores of a Xeon at 2.1 GHz, 15 times each, ms:

| Step | first | middle | slowest |
| --- | ---: | ---: | ---: |
| another page |    30 |   33 |   38 |
| sort by a name |    89 |   33 |   67 |
| sort by a number |    93 |   33 |   83 |
| filter by a word |    45 |   50 |   51 |
| filter by a number |    41 |   33 |   44 |
| scroll 20,000 px, all on one page |    20 |   33 |   34 |

## js-framework-benchmark

`app.tsx` is the keyed table of [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark), the one most
frameworks are measured by. It runs inside that repository, next to the others:

```sh
git clone --depth 1 https://github.com/krausest/js-framework-benchmark bench && cd bench
(cd server && npm ci) && (cd webdriver-ts && npm ci && npx tsc)
for f in preact-hooks preact-classes preact-signals solid; do (cd frameworks/keyed/$f && npm ci && npm run build-prod); done

# dicra, as one more framework: solid's page, a package.json, a lock file, and the bundle
mkdir -p frameworks/keyed/dicra/dist
cp frameworks/keyed/solid/index.html frameworks/keyed/dicra/
echo '{"name":"dicra","version":"1.0.0","js-framework-benchmark":{"frameworkVersion":"1"},"scripts":{"build-prod":"exit 0"}}' > frameworks/keyed/dicra/package.json
echo '{"name":"dicra","version":"1.0.0","lockfileVersion":3,"packages":{}}' > frameworks/keyed/dicra/package-lock.json
(cd <this repository> && bun build bench/app.tsx --minify --outfile <bench>/frameworks/keyed/dicra/dist/main.js)

(cd server && npm start &)
cd webdriver-ts && node dist/benchmarkRunner.js --headless --framework keyed/dicra keyed/preact-hooks --benchmark 01_ 02_
```

Results land in `webdriver-ts/results/*.json`. Compare only numbers of one run on one machine: another machine, or
another load on it, moves them all.
