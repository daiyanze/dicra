# dicranum's parts in React, Preact, Vue and Svelte

A table, three filters and a chart in the same page four times, with `dicranum/react`, `dicranum/preact`, `dicranum/vue` and `dicranum/svelte`. How to use those: [FRAMEWORKS.md](../../FRAMEWORKS.md).

```sh
bun examples/frameworks/build.ts     # http://localhost:3000/react, /preact, /vue, /svelte
bun examples/frameworks/size.ts      # what the parts add to a page
```

`/chat` after each address is a second page, a talk with a model (a script answers in its place): thoughts, a tool, a table and a chart in the answer, and a question before something is sent. `test/chrome/chat.tsx` walks through it.

`test/chrome/frameworks.tsx` walks through each page, drawn in the browser and taken over from a server's HTML.

## What they add

gzip, minified, for production, in bytes:

| Framework | alone | + the table | + filters in it | + all five |
| --- | ---: | ---: | ---: | ---: |
| React 19.3.1 | 65,865 | +14,988 | +20,360 | +23,076 |
| Preact 11.3.0 | 5,646 | +16,041 | +21,533 | +24,121 |
| Vue 3.5.48 | 25,873 | +16,449 | +21,760 | +24,626 |
| Svelte 5.63.0 | 23,783 | +20,466 | +25,816 | +28,615 |
| none, dicranum by itself | | 12,685 | 18,013 | 20,373 |

Not counted: 1.6 KB more on a page whose table came as HTML from a server (it is loaded then). The style sheets come on top: `shapes/data.css` and one theme, about 7 KB. Svelte's own number alone is that of a page with one small component; the parts use more of it.
