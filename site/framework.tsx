/** The layer under the components: each part of the framework in a few words, with something to press where there is something to see, and its code. */
import { Button, Field, For, Form, signal, toast, action, type Child, type Values } from "dicra";
import { Cart } from "./home";
import { BUNDLES, figures, type Line, MEMORY, ORDERS, ROWS, WHOLE } from "./bench";
import { COMPILED, SETTINGS, SOURCE } from "./compiled";
import { Code, kb, Page, Tray, Two } from "./lib";
import type { SiteData } from "./model";
import { Touched } from "./touch";

/** Lines of the measurements under one heading; the least of the four frameworks stands out, the page by hand is there to compare with. */
const Measured = ({ title, lines }: { title: string; lines: readonly Line[] }) => (
  <tbody>
    <tr>
      <th class="of" colspan={6} scope="rowgroup">
        {title}
      </th>
    </tr>
    {lines.map((line) => (
      <tr>
        <th scope="row">{line[0]}</th>
        {figures(line).map((x, i) => (
          <td data-best={i < 4 && Number(x) === Math.min(...line.slice(1, 5).map(Number))}>{x}</td>
        ))}
      </tr>
    ))}
  </tbody>
);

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
  ["jsx", "JSX 做出 DOM"],
  ["compile", "JSX 怎么编译"],
  ["for", "列表"],
  ["router", "路由"],
  ["data", "读数据"],
  ["form", "表单"],
  ["server", "服务端渲染"],
  ["platform", "换个平台"],
  ["bench", "速度"],
].map(([id, label]) => ({ id, label }));

const COMPARED = [
  ["jsx() 返回", "真的元素", "描述元素的对象，由 react-dom 做成元素"],
  ["组件函数", "只跑一次", "状态变了就再跑"],
  ["改动怎么到页面", "读过这个值的函数重跑，改它那一处", "比较新旧两份描述，再改不同的地方"],
];

export const Framework = ({ d }: { d: SiteData }) => (
  <Page at="/framework" parts={LIST}>
    <header class="doc-head">
      <Two level={1} a="框架" b="组件底下的那一层" />
      <p>
        两千来行 TypeScript，没有依赖。JSX 由你项目里的打包工具<a href="#compile">编译成函数调用</a>
        ，dicra
        不带自己的编译器。可以只用它，不用上面的组件。下面的例子都能点，橙色框标出浏览器真的动过的元素。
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
      title="JSX 做出 DOM"
      about="编译后的 JSX 在浏览器里运行时，直接返回真的元素，不先做一份虚拟 DOM。组件是普通函数，只跑一次，会变的地方写成函数。"
      demo={<Once />}
      code={`const Counter = () => (\n  <button onClick={() => n.value++}>{() => \`点了 \${n.value} 次\`}</button>\n);\nconst el = <Counter />;   // 一个真的 <button>\ndocument.body.append(el);`}
    />
    <section class="doc-sec">
      <h2 id="compile">JSX 怎么编译</h2>
      <p>
        浏览器不认识 JSX，把 .tsx 直接交给它会报语法错误。打包工具（Vite、Bun）或 TypeScript
        先把标签换成函数调用，浏览器运行的是换过之后的 JavaScript。
      </p>
      <h3>你写的</h3>
      <Tray bare class="only">
        <Code>{SOURCE}</Code>
      </Tray>
      <h3>浏览器运行的</h3>
      <Tray bare class="only">
        <Code>{COMPILED}</Code>
      </Tray>
      <p class="after">
        jsx 和 jsxs 是 dicra 里同一个普通函数。第一个参数是标签名时，它用 document.createElement
        做出元素，设好属性、监听和子节点，再把元素返回。第一个参数是组件时，它调用这个组件一次。
      </p>
      <p>写成函数的地方编译后还是函数，所以 n 变了只重跑 () =&gt; n.value，改那一处文字。</p>
      <p>
        上面没有压缩，排版整理过。正式打包时名字会变短；开发时 Vite 调用的是
        jsxDEV，多带了文件名和行号，做的事一样。
      </p>
      <h3>和 React 的差别</h3>
      <p>两边用同样的编译器，编译出来的形状也几乎一样，差别在 jsx() 返回什么。</p>
      <div class="scroll" tabindex="0" role="region" aria-label="和 React 的差别">
        <table class="list">
          <thead>
            <tr>
              <th />
              <th>dicra</th>
              <th>React</th>
            </tr>
          </thead>
          <tbody>
            {COMPARED.map(([what, ...by]) => (
              <tr>
                <th>{what}</th>
                {by.map((x) => (
                  <td>{x}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>要写的设置</h3>
      <p>
        在 tsconfig.json 里写一次，Vite、Bun 和 TypeScript 都读它。在 React 项目里只有个别文件用
        dicra 的 JSX 时，改在那个文件开头写 <a href="/frameworks">@jsxImportSource 注释</a>。
      </p>
      <Tray bare class="only">
        <Code>{SETTINGS}</Code>
      </Tray>
    </section>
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
      about="地址、小量存储、网络、打开外站都经过一处。没有服务器的页面把地址放在 # 后面，这份文档站点就是。放进 React Native 等应用的 WebView 时用 dicra/webview ，返回键、刘海和键盘它都管。"
      code={`// 没有服务器的页面\nsetPlatform({ address: hashAddress() });\n\n// 应用的 WebView 里\nimport { startWebview, tellApp } from "dicra/webview";\nstartWebview();\ntellApp("share", { url });`}
    />
    <section class="doc-sec">
      <h2 id="bench">速度</h2>
      <p>
        同样的两个页面用 dicra、React 19.3.1、Preact 11.3.0、Vue 3.5.48
        和手写原生各写一份，每一步之后核对过表格内容相同。毫秒，算到排版完成，不含绘制，越小越好，粗体是四个框架里最小的。2026-12-27，Chrome
        159，云上的 4 核机器，中位数。机器有噪声，只差几个百分点不算差距。
      </p>
      <div class="scroll" tabindex="0" role="region" aria-label="速度对比">
        <table class="bench">
          <thead>
            <tr>
              <th>做什么</th>
              <th>dicra</th>
              <th>React</th>
              <th>Preact</th>
              <th>Vue</th>
              <th>手写原生</th>
            </tr>
          </thead>
          <Measured title="表格增删改，毫秒" lines={ROWS} />
          <Measured title="订单页（2 万条，每页 200 行），毫秒" lines={ORDERS} />
          <Measured title="全部步骤合起来，手写原生为 1" lines={WHOLE} />
          <Measured title="内存，MB" lines={[MEMORY]} />
          <Measured title="打包后（gzip），KB" lines={BUNDLES} />
        </table>
      </div>
      <p>
        没测的：<code>{"<DataTable>"}</code>（这次的表格行都是各自手写的）、Chrome
        以外的浏览器、真手机和下载速度。测法和只算脚本的时间在仓库的 bench/README.md。
      </p>
    </section>
  </Page>
);
