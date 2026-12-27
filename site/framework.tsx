/** The layer under the components: each part of the framework in a few words, with something to press where there is something to see, and its code. */
import { Button, Field, For, Form, signal, toast, action, type Child, type Values } from "dicra";
import { Cart } from "./home";
import { BENCH } from "./bench";
import { Code, kb, Page, Tray, Two } from "./lib";
import type { SiteData } from "./model";
import { Touched } from "./touch";

const Sec = ({
  id,
  title,
  size,
  about,
  code,
  demo,
  more,
}: {
  id: string;
  title: string;
  size?: number;
  about: string;
  code: string;
  demo?: Child;
  more?: Child;
}) => (
  <section class="doc-sec">
    <h2 id={id}>
      {title}
      {size && <small>{kb(size)}</small>}
    </h2>
    <p>{about}</p>
    {demo ? (
      <Tray foot={<Code>{code}</Code>}>{demo}</Tray>
    ) : (
      <Tray bare class="only">
        <Code>{code}</Code>
      </Tray>
    )}
    {more}
  </section>
);

function Once() {
  let runs = 0;
  const n = signal(0),
    says = signal("0");
  const Counter = () => {
    runs++;
    says.value = String(runs);
    return (
      <Button
        kind="main"
        onClick={() => {
          n.value++;
        }}
      >
        {() => `点了 ${n.value} 次`}
      </Button>
    );
  };
  const el = <Counter />;
  return (
    <Touched>
      <div class="cart">
        <p>
          <span>组件函数跑过</span>
          <b>{() => says.value} 次</b>
        </p>
        <p>
          <span>el instanceof HTMLButtonElement</span>
          <b>{String(el instanceof HTMLButtonElement)}</b>
        </p>
        <div>{el}</div>
      </div>
    </Touched>
  );
}
function Keyed() {
  const rows = signal([
    { id: 1, name: "Ada" },
    { id: 2, name: "Bo" },
    { id: 3, name: "Chen" },
  ]);
  let next = 4;
  return (
    <Touched>
      <div class="keyed">
        <For each={() => rows.value} key={(r) => r.id}>
          {(r) => (
            <label>
              <span>{() => r.value.name}</span>
              <input placeholder="随便写点什么" aria-label={`给 ${r.peek().name} 的备注`} />
            </label>
          )}
        </For>
        <div>
          <Button
            kind="main"
            onClick={() => {
              rows.value = [...rows.value].reverse();
            }}
          >
            倒过来排
          </Button>
          <Button
            onClick={() => {
              rows.value = [
                ...rows.value,
                { id: next, name: ["Dara", "Emil", "Fay", "Goro"][(next++ - 4) % 4] },
              ];
            }}
          >
            加一行
          </Button>
        </div>
      </div>
    </Touched>
  );
}
const save = action(async (_: Values) => {
  await new Promise((r) => setTimeout(r, 900));
  toast("Saved");
});
const STEPS = [
  ["指到链接", "先把下一页的数据读回来"],
  ["点下去", "旧页面留着，不闪白"],
  ["超过 150 毫秒", "顶上出一条细线"],
  ["画好了", "换上新页，焦点跟过去"],
  ["按返回", "回到原来滚到的地方"],
];
const LIST = [
  ["signal", "signal"],
  ["jsx", "JSX 就是 DOM"],
  ["for", "列表"],
  ["router", "路由"],
  ["data", "读数据"],
  ["form", "表单"],
  ["server", "服务端渲染"],
  ["platform", "换个平台"],
  ["bench", "速度"],
].map(([id, label]) => ({ id, label }));

export const Framework = ({ d }: { d: SiteData }) => (
  <Page at="/framework" parts={LIST}>
    <header class="doc-head">
      <Two level={1} a="框架" b="组件底下的那一层" />
      <p>
        两千来行
        TypeScript，没有依赖，也没有自己的编译步骤。可以只用它，不用上面的组件。下面的例子都能点，橙色框标出浏览器真的动过的元素。
      </p>
    </header>
    <Sec
      id="signal"
      title="signal"
      size={d.sizes["signals, JSX, <For>, <Catch>"]}
      about="一个会变的值。谁读过它，它变的时候就只重画谁。这个体积含 JSX 和列表。"
      demo={<Cart />}
      code={`import { signal } from "dicra";\n\nconst n = signal(1);\n<b>{n}</b>\n<b>{() => money(n.value * 12.5)}</b>\n<b>$4.00</b>            // 没读过 n，不会动\n\nn.value++;`}
    />
    <Sec
      id="jsx"
      title="JSX 就是 DOM"
      about="写下的标签直接变成元素，没有中间层。组件是普通函数，只跑一次，会变的地方写成函数。"
      demo={<Once />}
      code={`const Counter = () => (\n  <button onClick={() => n.value++}>{() => \`点了 \${n.value} 次\`}</button>\n);\nconst el = <Counter />;   // 一个真的 <button>\ndocument.body.append(el);`}
    />
    <Sec
      id="for"
      title="列表"
      about="<For> 只动新来的、走掉的和换了位置的行。在框里写点字，再倒过来排，字还在。"
      demo={<Keyed />}
      code={`<For each={() => rows.value} key={(r) => r.id}>\n  {(r) => <label>{() => r.value.name}<input /></label>}\n</For>`}
    />
    <Sec
      id="router"
      title="路由"
      size={d.sizes["router, loader"]}
      about="站内链接照常写 <a href>，换页不刷新。这个体积含读数据。"
      code={`startRouter({\n  outlet: document.querySelector("main"),\n  routes: [\n    ["/", home],\n    ["/orders/:id", async ({ params }) => show(await load(\`/data/\${params.id}.json\`))],\n  ],\n  notFound: () => show(<NotFound />),\n});`}
      more={
        <ol class="steps">
          {STEPS.map(([a, b]) => (
            <li>
              <b>{a}</b>
              <span>{b}</span>
            </li>
          ))}
        </ol>
      }
    />
    <Sec
      id="data"
      title="读数据"
      about="同一个地址只读一次，几处一起用。读失败不会记住，下次再试。条件变了要重读，用 liveData，旧的先留着。"
      code={`const { load } = createLoader({ maxAge: 60_000 });\n\nconst day = await load("/data/2026-12-26.json");\nconst list = liveData(load, () => \`/api/orders?state=\${state.value}\`);`}
    />
    <Sec
      id="form"
      title="表单"
      size={d.sizes.forms}
      about="先用浏览器自己的检查，再加你的规则。提交时按钮转起来，出错写在那个字段下面。空着提交试试。"
      demo={
        <Form
          action={save}
          rules={{ mail: (v) => !String(v).includes("@") && "邮箱里要有 @" }}
          words={{ save: "保存" }}
        >
          <Field name="shop" label="店名" required />
          <Field name="mail" label="邮箱" />
        </Form>
      }
      code={`<Form action={save} rules={{ mail: (v) => !v.includes("@") && "邮箱里要有 @" }}>\n  <Field name="shop" label="店名" required />\n  <Field name="mail" label="邮箱" />\n</Form>`}
    />
    <Sec
      id="server"
      title="服务端渲染"
      size={d.sizes.hydrate}
      about="同一套组件在 Worker 或构建时写成 HTML，到浏览器里接着用，中途打的字不会丢。慢的部分可以晚点送到。体积是浏览器里接管的那部分。"
      code={`// 服务器\nimport { renderToString } from "dicra/server";\nconst html = renderToString(() => <Orders rows={rows} />);\n\n// 浏览器\nhydrate(document.querySelector("main"), () => <Orders rows={rows} />);`}
    />
    <Sec
      id="platform"
      title="换个平台"
      about="地址、小量存储、网络、打开外站都经过一处。浏览器扩展或 webview 换成自己的就行，这份文档站点就把地址放在 # 后面。"
      code={`setPlatform({\n  address: hashAddress(),\n  store: extensionStore,\n});`}
    />
    <section class="doc-sec">
      <h2 id="bench">速度</h2>
      <p>
        js-framework-benchmark，从点下去到画完，毫秒，越小越好。2026-12-22，Preact 11，Chrome 159，8
        次取中位数。云上的 4 核机器有噪声，差 15% 以内不算差距。
      </p>
      <div class="scroll" tabindex="0" role="region" aria-label="速度对比">
        <table class="bench">
          <thead>
            <tr>
              <th>做什么</th>
              <th>dicra</th>
              <th>Preact，手工调过</th>
              <th>Preact，hooks</th>
              <th>Preact，signals</th>
            </tr>
          </thead>
          <tbody>
            {BENCH.map(([t, ...v]) => (
              <tr>
                <th>{t}</th>
                {v.map((x) => (
                  <td data-best={x === Math.min(...v)}>{x.toLocaleString("en-US")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </Page>
);
