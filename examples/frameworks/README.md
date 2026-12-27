# dicra's parts in React, Preact, Vue and Svelte

A table, three filters and a chart in the same page four times, with `dicra/react`, `dicra/preact`, `dicra/vue` and `dicra/svelte`. How to use those: [FRAMEWORKS.md](../../FRAMEWORKS.md).

```sh
bun examples/frameworks/build.ts     # http://localhost:3000/react, /preact, /vue, /svelte
bun examples/frameworks/size.ts      # what the parts add to a page
```

`test/chrome/frameworks.tsx` walks through each page, drawn in the browser and taken over from a server's HTML.

## What they add

gzip, minified, for production, in bytes:

| Framework | alone | + the table | + filters in it | + all five |
| --- | ---: | ---: | ---: | ---: |
| React 19.3.1 | 65,865 | +16,384 | +21,438 | +24,098 |
| Preact 11.3.0 | 5,646 | +17,416 | +22,637 | +25,096 |
| Vue 3.5.48 | 25,873 | +17,840 | +22,884 | +25,684 |
| Svelte 5.63.0 | 23,783 | +21,962 | +26,909 | +29,809 |
| none, dicra by itself | | 12,906 | 17,871 | 20,252 |

The style sheets come on top: `shapes/all.css` and one theme, about 10 KB. Svelte's own number alone is that of a page with one small component; the parts use more of it.
