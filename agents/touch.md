# For a phone: <Screen>, <NavBar>, <TabBar>, <Fab>, <Sheet>, choose, <Wheel>, <Wheels>, <Keypad>, <PullRefresh>, <LoadMore>, <SwipeActions>, <Carousel>, viewImages

Every prop with its type and a comment: `components/appbar`, `components/sheet`, `components/wheel`, `components/touch`, `components/slides`. Nothing else of dicranum needs reading to use what is on this page.

```tsx
const path = signal("/");
let outlet!: HTMLElement;
render(document.body, () => <Screen outlet={(el) => { outlet = el; }}
  foot={<TabBar path={() => path.value} links={[{ href: "/", label: "Today", icon: <Sun /> }, { href: "/orders", label: "Orders", icon: <Box />, badge: 3 }]} />} />);
startRouter({ outlet, before: (ctx) => { path.value = ctx.path; }, routes });

// a page: its own bar first
<><NavBar title="Order 1042" back="/orders" end={<Button kind="quiet">Edit</Button>} />...
<Fab label="New order" icon={<Plus />} href="/orders/new" /></>                      // wide: the words show too

<PullRefresh run={() => orders.reload()}>
  <List>{() => rows.value.map((r) => <Item title={r.name} href={`/orders/${r.id}`} swipe={<SwipeActions items={[{ label: "Delete", danger: true, run: () => drop(r) }]} />} />)}</List>
  <LoadMore more={() => rows.value.length < total.value} load={() => next()} />
</PullRefresh>

const open = signal(false);
<Sheet open={open} title="Filters" actions={<Button kind="main" onClick={apply}>Show 24</Button>}>{() => <Filters />}</Sheet>
const what = await choose({ title: "Photo", items: [{ label: "Take one", value: "camera" }, { label: "Remove", value: "none", danger: true }] });   // undefined: none

<Wheels label="Pick up at"><Wheel label="Day" value={day} options={days} /><Wheel label="Hour" value={hour} options={hours} /></Wheels>   // options: { value, label }[], or a function
<Keypad label="Sum" value={sum} decimals={2} done="Pay" onDone={() => pay.run(sum.value)} />        // sum = signal(""); code: a PIN

<Carousel label="Photos" slides={photos.map((p) => <Ratio of={4 / 3}><img src={p.src} alt={p.alt} /></Ratio>)} />       // part={0.85}: the next one looks in
await viewImages(photos, 2);                                                         // { src, alt }[]: over the whole screen, from the third on
<div data-press onClick={...}>...</div>                                              // gives a little under the finger
```

- `<PullRefresh run>` that calls `load()` gets the kept answer: `clear("/api/orders")` first (agents/form.md).
- Two to five places in a `<TabBar>`; more places, or a page for a big screen too: `<Shell>` (agents/frame.md), which folds on a phone.
- `title` of `<NavBar>` is the page's `<h1>`: no `<PageHead>` beside it. `<TabBar>` marks `/` on `/` only: for `/orders/5` under a tab at `/`, give it a `path` that says "/".
- `<LoadMore>` loads on while it is in sight, so a list made short by a filter fills up. What `run` of `<PullRefresh>` throws is not said: catch it and say it.
- A slide of a `<Carousel>` may be a `<button>`, and a push is no press: `slides={photos.map((p, i) => <button onClick={() => viewImages(photos, i)}><Ratio of={4 / 3}><img ... /></Ratio></button>)}`. Its buttons are there by themselves.
- `load` and `run` return a promise: until it is done they turn and are not called again. What `load` throws is said, with a button to try again.
- `<SwipeActions>` is the last thing in its row, and the row before it is **one** element; `<Item swipe>` does that. A mouse cannot push: what it holds is in a `<Menu>` too.
- For a date or a time of day use `<DateField>` and `<TimeField>`: the phone brings its own wheels.
- In a WebView, `buzz("success")` from `dicranum/webview` knocks in the hand, for what the reader did.
