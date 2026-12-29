# The frame of an app: <Shell>

Every prop with its type and a comment: `components/shell`. Nothing else of dicranum needs reading to use what is on this page.

The frame, once for the whole app; the router draws the pages in it:

```tsx
const path = signal("/");
let outlet!: HTMLElement;
render(document.body, () => <Shell name="Shop admin" path={() => path.value} outlet={(el) => { outlet = el; }}
  links={[{ href: "/", label: "Overview" }, { title: "Sales", links: [{ href: "/orders", label: "Orders", badge: "12" }] }]} />);
startRouter({ outlet, before: (ctx) => { path.value = ctx.path; }, routes });
```

- `<Shell>` marks the link by `path`: give it `ctx.path`. `/orders/5` marks `/orders`; `/` marks only a link to `/`. Do not set `aria-current` yourself.
