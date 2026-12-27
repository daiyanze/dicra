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

## Next to React, Preact and Vue

`bun bench/frameworks/run.ts [rounds]` builds two pages five times over, with dicra, React, Preact, Vue and by hand, opens them in headless Chrome and
does the same steps in each. `rows` is the keyed table of js-framework-benchmark; `orders` has 20,000 orders, 200 to a page, with a search, sorting,
ticks and prices that change. Each is written as its own documentation advises for speed: `memo` in React and Preact, `v-memo` and `shallowRef` in Vue,
`<For>` in dicra. After every step the script checks that all five show the same table.

2026-12-27, React 19.3.1, Preact 11.3.0, Vue 3.5.48, Chrome 159, a 4-core cloud machine, 6 rounds, the middle one. Milliseconds until styles and layout
are done, and in brackets the scripts alone; painting is not in them. Memory is what the page's JavaScript holds for 10,000 rows. The machine is noisy:
a few percent say nothing.

The keyed table (`rows`):

| | vanilla | dicra | react | preact | vue |
| --- | ---: | ---: | ---: | ---: | ---: |
| open the page | 0.93 (0.59) | 3.04 (2.68) | 14.5 (14.2) | 2.94 (2.52) | 7.34 (6.94) |
| create 1,000 rows | 42.4 (2.73) | 42.6 (6.38) | 44.9 (9.09) | 46.1 (10.1) | 42.0 (6.14) |
| replace 1,000 rows | 30.9 (6.01) | 35.2 (9.86) | 40.2 (15.2) | 41.7 (16.5) | 35.3 (10.3) |
| change every 10th row | 12.4 (0.15) | 12.3 (0.28) | 13.7 (1.49) | 14.5 (1.97) | 13.7 (1.16) |
| select a row | 0.12 (0.06) | 0.19 (0.11) | 0.85 (0.78) | 0.73 (0.66) | 0.46 (0.40) |
| swap two rows | 3.51 (0.13) | 3.62 (0.29) | 31.3 (7.22) | 4.25 (0.70) | 3.86 (0.55) |
| remove a row | 3.14 (0.16) | 3.28 (0.27) | 4.66 (1.17) | 3.84 (0.71) | 4.86 (1.73) |
| append 1,000 rows | 32.5 (2.75) | 35.4 (5.89) | 37.9 (9.15) | 40.8 (9.47) | 34.4 (5.14) |
| clear 1,000 rows | 3.24 (3.06) | 3.70 (3.53) | 6.93 (6.80) | 4.53 (4.37) | 4.88 (4.68) |
| create 10,000 rows | 501.9 (31.3) | 529.3 (83.3) | 824.7 (379.4) | 557.3 (114.1) | 517.2 (74.1) |
| the whole, by hand = 1 | 1.00 (1.00) | 1.24 (2.10) | 2.49 (8.04) | 1.58 (4.47) | 1.59 (3.92) |
| bundle, gzip | 1.0 KB | 5.6 KB | 70.0 KB | 6.4 KB | 23.7 KB |
| memory of 10,000 rows | 1.9 MB | 9.1 MB | 19.9 MB | 17.7 MB | 18.5 MB |

The page of orders (`orders`):

| | vanilla | dicra | react | preact | vue |
| --- | ---: | ---: | ---: | ---: | ---: |
| open the page | 25.0 (2.16) | 27.9 (6.34) | 29.8 (8.04) | 27.1 (5.40) | 26.7 (4.73) |
| 10 prices change | 1.44 (0.21) | 1.48 (0.23) | 1.84 (0.68) | 1.68 (0.51) | 1.59 (0.34) |
| pick a row | 0.28 (0.09) | 0.32 (0.11) | 0.70 (0.51) | 0.56 (0.35) | 0.44 (0.23) |
| next page | 14.8 (2.42) | 15.8 (3.46) | 17.4 (5.01) | 16.2 (3.97) | 15.6 (3.24) |
| read all again | 1.66 (0.50) | 1.80 (0.73) | 2.65 (1.59) | 2.02 (0.98) | 1.73 (0.66) |
| sort by customer | 21.9 (9.40) | 23.0 (10.6) | 24.9 (12.5) | 23.4 (11.0) | 22.4 (10.1) |
| search | 16.3 (3.61) | 17.4 (4.63) | 19.7 (6.16) | 18.4 (5.17) | 17.7 (4.36) |
| the whole, by hand = 1 | 1.00 (1.00) | 1.08 (1.42) | 1.39 (2.66) | 1.22 (1.98) | 1.13 (1.52) |
| bundle, gzip | 1.4 KB | 6.1 KB | 70.2 KB | 6.7 KB | 24.2 KB |

What the numbers do not show: dicra's own `<DataTable>` (all five pages write their rows themselves), other browsers, a real phone, how fast the bundle
arrives and hydration of a server's HTML.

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
