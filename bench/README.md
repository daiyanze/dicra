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

`bun bench/frameworks/run.ts [rounds]` builds two pages five times over, with dicranum, React, Preact, Vue and by hand, opens them in headless Chrome and
does the same steps in each. `rows` is the keyed table of js-framework-benchmark; `orders` has 20,000 orders, 200 to a page, with a search, sorting,
ticks and prices that change. Each is written as its own documentation advises for speed: `memo` in React and Preact, `v-memo` and `shallowRef` in Vue,
`<For>` in dicranum. After every step the script checks that all five show the same table.

2026-12-27, React 19.3.1, Preact 11.3.0, Vue 3.5.48, Chrome 159, a 4-core cloud machine, 6 rounds, the middle one. Milliseconds until styles and layout
are done, and in brackets the scripts alone; painting is not in them. Memory is what the page's JavaScript holds for 10,000 rows. The machine is noisy:
a few percent say nothing.

The keyed table (`rows`):

| | vanilla | dicranum | react | preact | vue |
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

| | vanilla | dicranum | react | preact | vue |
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

What the numbers do not show: dicranum's own `<DataTable>` (all five pages write their rows themselves), other browsers, a real phone, how fast the bundle
arrives and hydration of a server's HTML.

## Cells the page draws, in React, Preact, Vue and Svelte

`bun bench/cells/run.ts [rounds] [names...]` puts `<DataTable>` of `dicranum/react` and the others in a page of that framework, with seven columns: `text` leaves all cells to dicranum,
`tags` draws two of them with tags of the page (`<b>`), `parts` with a component that keeps a state. It presses Next, waits until the last row is right, and checks at the end that every
row has its own cells.

2026-12-28, React 19.3.1, Preact 11.3.0, Vue 3.5.48, Svelte 5.63.0, Chrome 159, a 4-core cloud machine, 12 rounds, the middle one. Another page of 200 rows, milliseconds until styles
and layout are done, and in brackets the scripts alone. Before: each page made its rows anew. Now: it is written into the rows that are there, and only what the framework draws in a cell begins anew.

| | react | preact | vue | svelte |
| --- | ---: | ---: | ---: | ---: |
| `text` | 7.2 (2.3) | 7.0 (2.2) | 6.9 (2.1) | 7.0 (2.2) |
| `tags`, before | 30.2 (22.4) | 15.0 (8.0) | 13.6 (6.3) | 17.7 (10.1) |
| `tags`, now | 11.4 (5.3) | 10.9 (5.4) | 9.7 (4.0) | 13.4 (7.4) |
| `parts`, before | 29.5 (22.0) | 14.5 (7.7) | 15.1 (7.9) | 18.9 (10.8) |
| `parts`, now | 12.1 (5.8) | 10.5 (5.0) | 11.6 (5.5) | 14.6 (8.8) |

The first time the table is drawn did not get faster: 34 ms in React with `parts`, against 15 with `text`. React puts its listeners on every element it draws into, once for each cell.

## One more word in a long talk

`bun bench/chat/run.ts [words] [names...]` puts a talk into a page of each framework, with `<Chat>`, `<Message>` and `<Markdown>`, every answer with a list, a small table and a block of
code. The last answer grows by one word at a time. `react` and `preact` draw every message again for each word, as a page written plainly does; with `?memo` each message is a component
in `memo()`, which skips those that did not change.

2026-12-28, React 19.3.1, Preact 11.3.0, Vue 3.5.48, Svelte 5.63.0, Chrome 159, a 4-core cloud machine, 200 words, the middle one. Milliseconds until styles and layout are done, and in
brackets the scripts alone. A screen with 60 frames a second leaves 16.7.

| messages | the answer, characters | dicranum | react | react?memo | preact | preact?memo | vue | svelte |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 1000 | 0.4 (0.1) | 0.7 (0.4) | 0.5 (0.3) | 0.6 (0.4) | 0.4 (0.2) | 0.5 (0.3) | 0.4 (0.2) |
| 200 | 1000 | 1.0 (0.1) | 2.4 (1.8) | 1.0 (0.3) | 2.9 (2.3) | 0.9 (0.3) | 1.9 (1.3) | 0.8 (0.2) |
| 1000 | 1000 | 3.8 (0.2) | 11.2 (8.8) | 3.2 (0.7) | 14.5 (11.9) | 2.8 (0.5) | 8.6 (6.1) | 2.6 (0.3) |
| 20 | 50000 | 1.3 (0.5) | 2.2 (1.4) | 2.1 (1.2) | 1.5 (0.7) | 1.3 (0.5) | 1.5 (0.7) | 1.3 (0.6) |

The slowest of the 200 words:

| messages | the answer, characters | dicranum | react | react?memo | preact | preact?memo | vue | svelte |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 1000 | 1.3 | 1.5 | 1.8 | 1.4 | 1.0 | 1.2 | 1.1 |
| 200 | 1000 | 4.8 | 8.2 | 6.4 | 9.3 | 4.6 | 6.2 | 4.0 |
| 1000 | 1000 | 10.0 | 18.4 | 13.2 | 17.2 | 11.9 | 14.1 | 15.5 |
| 20 | 50000 | 2.8 | 5.1 | 5.1 | 4.7 | 5.5 | 4.3 | 4.9 |

To open the talk, all of it at once:

| messages | the answer, characters | dicranum | react | react?memo | preact | preact?memo | vue | svelte |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 1000 | 33 | 59 | 59 | 59 | 45 | 67 | 71 |
| 200 | 1000 | 55 | 77 | 80 | 75 | 73 | 81 | 143 |
| 1000 | 1000 | 218 | 370 | 404 | 331 | 320 | 384 | 936 |
| 20 | 50000 | 40 | 47 | 58 | 53 | 48 | 56 | 55 |

A long answer costs little, since only its last block is drawn again. Many messages cost more where the framework goes through all of them. Not measured: a phone, other browsers, painting.

## js-framework-benchmark

`app.tsx` is the keyed table of [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark), the one most
frameworks are measured by. It runs inside that repository, next to the others:

```sh
git clone --depth 1 https://github.com/krausest/js-framework-benchmark bench && cd bench
(cd server && npm ci) && (cd webdriver-ts && npm ci && npx tsc)
for f in preact-hooks preact-classes preact-signals solid; do (cd frameworks/keyed/$f && npm ci && npm run build-prod); done

# dicranum, as one more framework: solid's page, a package.json, a lock file, and the bundle
mkdir -p frameworks/keyed/dicranum/dist
cp frameworks/keyed/solid/index.html frameworks/keyed/dicranum/
echo '{"name":"dicranum","version":"1.0.0","js-framework-benchmark":{"frameworkVersion":"1"},"scripts":{"build-prod":"exit 0"}}' > frameworks/keyed/dicranum/package.json
echo '{"name":"dicranum","version":"1.0.0","lockfileVersion":3,"packages":{}}' > frameworks/keyed/dicranum/package-lock.json
(cd <this repository> && bun build bench/app.tsx --minify --outfile <bench>/frameworks/keyed/dicranum/dist/main.js)

(cd server && npm start &)
cd webdriver-ts && node dist/benchmarkRunner.js --headless --framework keyed/dicranum keyed/preact-hooks --benchmark 01_ 02_
```

Results land in `webdriver-ts/results/*.json`. Compare only numbers of one run on one machine: another machine, or
another load on it, moves them all.

### What it gave next to Preact

js-framework-benchmark, 2026-12-22, Preact 11.0, headless Chrome 159 with that benchmark's CPU slowdown, median of 8, on a
4-core cloud machine. Milliseconds from click to paint, and in brackets the JavaScript part of them. The machine is noisy:
differences under about 15% in the first number say nothing.

| | dicranum | Preact, classes tuned by hand | Preact, hooks | Preact, signals |
| --- | --- | --- | --- | --- |
| create 1,000 rows | 91 (22) | 97 (24) | 87 (22) | 97 (30) |
| replace 1,000 rows | 91 (24) | 97 (29) | 98 (29) | 108 (38) |
| change every 10th row | 77 (3) | 80 (9) | 107 (42) | 75 (4) |
| select a row | 15 (2) | 17 (5) | 97 (72) | 28 (9) |
| swap two rows | 102 (3) | 99 (7) | 149 (61) | 105 (11) |
| remove a row | 67 (1) | 60 (3) | 106 (27) | 61 (4) |
| create 10,000 rows | 1,254 (207) | 1,151 (193) | 1,224 (219) | 1,378 (285) |
| append 1,000 rows | 125 (23) | 103 (22) | 118 (31) | 149 (38) |
| clear 1,000 rows | 53 (45) | 53 (43) | 55 (47) | 102 (92) |
| the whole, 1.00 = best at every line | 1.06 (1.01) | 1.05 (1.59) | 1.48 (4.35) | 1.28 (2.16) |
| bundle, gzipped | 6.6 KB | 6.7 KB | 6.3 KB | 9.1 KB |
| memory with 1,000 rows (MB) | 3.0 | 3.5 | 3.3 | 4.9 |
| memory after filling and clearing five times (MB) | 0.9 | 0.8 | 0.8 | 8.9 |

The two lines where dicranum was behind were run again against the hand-tuned classes, 12 times each: append 1,000 rows 99 to 103, create
10,000 rows 1,148 to 1,129. That is the noise of the machine, not a gap.

"Tuned by hand" has a `shouldComponentUpdate` in its rows; the hooks one is written plainly, without `memo`. dicranum's is written the
plain way too, with `<For>` and `selector`.
