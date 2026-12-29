/** The layer under the components: each part of the framework in a few words, with something to press where there is something to see, and its code. */
import { Button, Field, For, Form, signal, toast, action, type Child, type Values } from "dicranum";
import { Cart } from "./home";
import { BUNDLES, figures, type Line, MEMORY, ORDERS, ROWS, WHOLE } from "./bench";
import { COMPILED, SETTINGS, SOURCE } from "./compiled";
import { Code, kb, Page, Tray, Two } from "./lib";
import { t, zh } from "./lang";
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
        {() => t(`点了 ${n.value} 次`, `Pressed ${n.value} times`)}
      </Button>
    );
  };
  const el = <Counter />;
  return (
    <Touched>
      <div class="cart">
        <p>
          <span>{t("组件函数跑过", "The component has run")}</span>
          <b>{() => t(`${says.value} 次`, `${says.value} times`)}</b>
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
              <input
                placeholder={t("随便写点什么", "Type anything")}
                aria-label={t(`给 ${r.peek().name} 的备注`, `A note on ${r.peek().name}`)}
              />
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
            {t("倒过来排", "Reverse")}
          </Button>
          <Button
            onClick={() => {
              rows.value = [
                ...rows.value,
                { id: next, name: ["Dara", "Emil", "Fay", "Goro"][(next++ - 4) % 4] },
              ];
            }}
          >
            {t("加一行", "Add a row")}
          </Button>
        </div>
      </div>
    </Touched>
  );
}
const save = action(async (_: Values) => {
  await new Promise((r) => setTimeout(r, 900));
  toast(t("已保存", "Saved"));
});
const STEPS = [
  [
    t("指到链接", "The link is pointed at"),
    t("先把下一页的数据读回来", "The data of the next page is read already"),
  ],
  [
    t("点下去", "It is pressed"),
    t("旧页面留着，不闪白", "The old page stays, without a white flash"),
  ],
  [t("超过 150 毫秒", "After 150 ms"), t("顶上出一条细线", "A thin line shows at the top")],
  [
    t("画好了", "The page is drawn"),
    t("换上新页，焦点跟过去", "It takes the place of the old one, and the focus goes with it"),
  ],
  [
    t("按返回", "Back is pressed"),
    t("回到原来滚到的地方", "The page is where it had been scrolled to"),
  ],
];
const LIST = [
  ["signal", "signal"],
  ["jsx", t("JSX 做出 DOM", "JSX makes DOM")],
  ["compile", t("JSX 怎么编译", "How JSX is compiled")],
  ["for", t("列表", "Lists")],
  ["router", t("路由", "Router")],
  ["data", t("读数据", "Loading data")],
  ["form", t("表单", "Forms")],
  ["server", t("服务端渲染", "Rendering on a server")],
  ["platform", t("换个平台", "Other platforms")],
  ["bench", t("速度", "Speed")],
].map(([id, label]) => ({ id, label }));

const COMPARED = [
  [
    t("jsx() 返回", "jsx() returns"),
    t("真的元素", "a real element"),
    t(
      "描述元素的对象，由 react-dom 做成元素",
      "an object that describes one, which react-dom turns into an element",
    ),
  ],
  [
    t("组件函数", "A component"),
    t("只跑一次", "runs once"),
    t("状态变了就再跑", "runs again when its state changes"),
  ],
  [
    t("改动怎么到页面", "How a change reaches the page"),
    t(
      "读过这个值的函数重跑，改它那一处",
      "the functions that read the value run again and change their own spot",
    ),
    t(
      "比较新旧两份描述，再改不同的地方",
      "the old and the new description are compared, and what differs is changed",
    ),
  ],
];

export const Framework = ({ d }: { d: SiteData }) => (
  <Page at="/framework" parts={LIST}>
    <header class="doc-head">
      <Two
        level={1}
        a={t("框架", "The framework")}
        b={t("组件底下的那一层", " under the components")}
      />
      {zh ? (
        <p>
          两千来行 TypeScript，没有依赖。JSX 由你项目里的打包工具
          <a href="#compile">编译成函数调用</a>
          ，dicranum
          不带自己的编译器。可以只用它，不用上面的组件。下面的例子都能点，橙色框标出浏览器真的动过的元素。
        </p>
      ) : (
        <p>
          About two thousand lines of TypeScript with no dependencies. The bundler of your project{" "}
          <a href="#compile">compiles JSX into function calls</a>; dicranum has no compiler of its
          own. It can be used alone, without the components above it. Every example here can be
          pressed, and an orange frame marks the elements the browser really changed.
        </p>
      )}
    </header>
    <Sec
      id="signal"
      title="signal"
      size={d.sizes["signals, JSX, <For>, <Catch>"]}
      about={t(
        "一个会变的值。谁读过它，它变的时候就只重画谁。这个体积含 JSX 和列表。",
        "A value that changes. When it does, only what read it is drawn again. The size includes JSX and lists.",
      )}
      demo={<Cart />}
      code={`import { signal } from "dicranum";\n\nconst n = signal(1);\n<b>{n}</b>\n<b>{() => money(n.value * 12.5)}</b>\n<b>$4.00</b>            // ${t("没读过 n，不会动", "never read n: stays")}\n\nn.value++;`}
    />
    <Sec
      id="jsx"
      title={t("JSX 做出 DOM", "JSX makes DOM")}
      about={t(
        "编译后的 JSX 在浏览器里运行时，直接返回真的元素，不先做一份虚拟 DOM。组件是普通函数，只跑一次，会变的地方写成函数。",
        "Compiled JSX returns real elements when it runs in the browser, with no virtual DOM in between. A component is a plain function that runs once; what changes is written as a function.",
      )}
      demo={<Once />}
      code={`const Counter = () => (\n  <button onClick={() => n.value++}>{() => \`${t("点了 \${n.value} 次", "Pressed \${n.value} times")}\`}</button>\n);\nconst el = <Counter />;   // ${t("一个真的", "a real")} <button>\ndocument.body.append(el);`}
    />
    <section class="doc-sec">
      <h2 id="compile">{t("JSX 怎么编译", "How JSX is compiled")}</h2>
      <p>
        {t(
          "浏览器不认识 JSX，把 .tsx 直接交给它会报语法错误。打包工具（Vite、Bun）或 TypeScript 先把标签换成函数调用，浏览器运行的是换过之后的 JavaScript。",
          "A browser does not know JSX: given a .tsx file, it reports a syntax error. A bundler (Vite, Bun) or TypeScript first turns the tags into function calls, and the browser runs the JavaScript that comes out.",
        )}
      </p>
      <h3>{t("你写的", "What you write")}</h3>
      <Tray bare class="only">
        <Code>{SOURCE}</Code>
      </Tray>
      <h3>{t("浏览器运行的", "What the browser runs")}</h3>
      <Tray bare class="only">
        <Code>{COMPILED}</Code>
      </Tray>
      <p class="after">
        {t(
          "jsx 和 jsxs 是 dicranum 里同一个普通函数。第一个参数是标签名时，它用 document.createElement 做出元素，设好属性、监听和子节点，再把元素返回。第一个参数是组件时，它调用这个组件一次。",
          "jsx and jsxs are one plain function in dicranum. Given the name of a tag, it makes the element with document.createElement, sets its attributes, listeners and children, and returns it. Given a component, it calls that component once.",
        )}
      </p>
      <p>
        {t(
          "写成函数的地方编译后还是函数，所以 n 变了只重跑 () => n.value，改那一处文字。",
          "What is written as a function is still a function after compiling, so when n changes only () => n.value runs again and changes that piece of text.",
        )}
      </p>
      <p>
        {t(
          "上面没有压缩，排版整理过。正式打包时名字会变短；开发时 Vite 调用的是 jsxDEV，多带了文件名和行号，做的事一样。",
          "This is not minified, and laid out for reading. A production build shortens the names. In development Vite calls jsxDEV, which also carries the file and the line and does the same thing.",
        )}
      </p>
      <h3>{t("和 React 的差别", "How it differs from React")}</h3>
      <p>
        {t(
          "两边用同样的编译器，编译出来的形状也几乎一样，差别在 jsx() 返回什么。",
          "Both use the same compilers and what comes out has almost the same shape. The difference is what jsx() returns.",
        )}
      </p>
      <div
        class="scroll"
        tabindex="0"
        role="region"
        aria-label={t("和 React 的差别", "How it differs from React")}
      >
        <table class="list">
          <thead>
            <tr>
              <th />
              <th>dicranum</th>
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
      <h3>{t("要写的设置", "The settings to write")}</h3>
      {zh ? (
        <p>
          在 tsconfig.json 里写一次，Vite、Bun 和 TypeScript 都读它。在 React 项目里只有个别文件用
          dicranum 的 JSX 时，改在那个文件开头写 <a href="/frameworks">@jsxImportSource 注释</a>。
        </p>
      ) : (
        <p>
          Write them once in tsconfig.json; Vite, Bun and TypeScript all read it. When only a few
          files of a React project use dicranum's JSX, put an{" "}
          <a href="/frameworks">@jsxImportSource comment</a> at the top of those files instead.
        </p>
      )}
      <Tray bare class="only">
        <Code>{SETTINGS}</Code>
      </Tray>
    </section>
    <Sec
      id="for"
      title={t("列表", "Lists")}
      about={t(
        "<For> 只动新来的、走掉的和换了位置的行。在框里写点字，再倒过来排，字还在。",
        "<For> touches only the rows that came, left or moved. Type something in a field, then reverse the rows: the text is still there.",
      )}
      demo={<Keyed />}
      code={`<For each={() => rows.value} key={(r) => r.id}>\n  {(r) => <label>{() => r.value.name}<input /></label>}\n</For>`}
    />
    <Sec
      id="router"
      title={t("路由", "Router")}
      size={d.sizes["router, loader"]}
      about={t(
        "站内链接照常写 <a href>，换页不刷新。这个体积含读数据。",
        "Links within the site are plain <a href>, and the page changes without a reload. The size includes data loading.",
      )}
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
      title={t("读数据", "Loading data")}
      about={t(
        "同一个地址只读一次，几处一起用。读失败不会记住，下次再试。条件变了要重读，用 liveData，旧的先留着。",
        "An address is read once and shared. A failure is not kept: the next one tries again. To read again when a filter changes, use liveData; the old data stays meanwhile.",
      )}
      code={`const { load } = createLoader({ maxAge: 60_000 });\n\nconst day = await load("/data/2026-12-26.json");\nconst list = liveData(load, () => \`/api/orders?state=\${state.value}\`);`}
    />
    <Sec
      id="form"
      title={t("表单", "Forms")}
      size={d.sizes.forms}
      about={t(
        "先用浏览器自己的检查，再加你的规则。提交时按钮转起来，出错写在那个字段下面。空着提交试试。",
        "The browser's own checks come first, then your rules. The button turns while the form is sent, and an error stands under its field. Try sending it empty.",
      )}
      demo={
        <Form
          action={save}
          rules={{
            mail: (v) => !String(v).includes("@") && t("邮箱里要有 @", "An address has an @"),
          }}
          words={{ save: t("保存", "Save") }}
        >
          <Field name="shop" label={t("店名", "Shop")} required />
          <Field name="mail" label={t("邮箱", "Email")} />
        </Form>
      }
      code={`<Form action={save} rules={{ mail: (v) => !v.includes("@") && "${t("邮箱里要有 @", "An address has an @")}" }}>\n  <Field name="shop" label="${t("店名", "Shop")}" required />\n  <Field name="mail" label="${t("邮箱", "Email")}" />\n</Form>`}
    />
    <Sec
      id="server"
      title={t("服务端渲染", "Rendering on a server")}
      size={d.sizes.hydrate}
      about={t(
        "同一套组件在 Worker 或构建时写成 HTML，到浏览器里接着用，中途打的字不会丢。慢的部分可以晚点送到。体积是浏览器里接管的那部分。",
        "The same components are written as HTML in a Worker or at build time, and the browser goes on from there; what was typed in between is kept. Slow parts can arrive later. The size is that of the part that takes over in the browser.",
      )}
      code={`// ${t("服务器", "server")}\nimport { renderToString } from "dicranum/server";\nconst html = renderToString(() => <Orders rows={rows} />);\n\n// ${t("浏览器", "browser")}\nhydrate(document.querySelector("main"), () => <Orders rows={rows} />);`}
    />
    <Sec
      id="platform"
      title={t("换个平台", "Other platforms")}
      about={t(
        "地址、小量存储、网络、打开外站都经过一处。没有服务器的页面把地址放在 # 后面，这份文档站点就是。放进 React Native 等应用的 WebView 时用 dicranum/webview ，返回键、刘海和键盘它都管。",
        "The address, small storage, the network and opening other sites all go through one place. A page with no server keeps its address after the #, as this site does. In the WebView of an app, React Native's for example, use dicranum/webview: it takes care of the Back button, the notch and the keyboard.",
      )}
      code={`// ${t("没有服务器的页面", "a page with no server")}\nsetPlatform({ address: hashAddress() });\n\n// ${t("应用的 WebView 里", "in the WebView of an app")}\nimport { startWebview, tellApp } from "dicranum/webview";\nstartWebview();\ntellApp("share", { url });`}
    />
    <section class="doc-sec">
      <h2 id="bench">{t("速度", "Speed")}</h2>
      <p>
        {t(
          "同样的两个页面用 dicranum、React 19.3.1、Preact 11.3.0、Vue 3.5.48 和手写原生各写一份，每一步之后核对过表格内容相同。毫秒，算到排版完成，不含绘制，越小越好，粗体是四个框架里最小的。2026-12-27，Chrome 159，云上的 4 核机器，中位数。机器有噪声，只差几个百分点不算差距。",
          "The same two pages were written with dicranum, React 19.3.1, Preact 11.3.0, Vue 3.5.48 and by hand, and after each step the tables were checked to hold the same. Milliseconds up to the end of layout, without painting; less is better, and the least of the four frameworks is bold. 2026-12-27, Chrome 159, a machine with 4 cores in the cloud, the median. The machine is noisy, so a few per cent are no difference.",
        )}
      </p>
      <div class="scroll" tabindex="0" role="region" aria-label={t("速度对比", "Speed compared")}>
        <table class="bench">
          <thead>
            <tr>
              <th>{t("做什么", "What it does")}</th>
              <th>dicranum</th>
              <th>React</th>
              <th>Preact</th>
              <th>Vue</th>
              <th>{t("手写原生", "By hand")}</th>
            </tr>
          </thead>
          <Measured title={t("表格增删改，毫秒", "Editing a table, ms")} lines={ROWS} />
          <Measured
            title={t(
              "订单页（2 万条，每页 200 行），毫秒",
              "Page of orders (20,000 of them, 200 to a page), ms",
            )}
            lines={ORDERS}
          />
          <Measured
            title={t("全部步骤合起来，手写原生为 1", "All steps together; by hand is 1")}
            lines={WHOLE}
          />
          <Measured title={t("内存，MB", "Memory, MB")} lines={[MEMORY]} />
          <Measured title={t("打包后（gzip），KB", "Bundle (gzip), KB")} lines={BUNDLES} />
        </table>
      </div>
      <p>
        {t(
          "没测的：<DataTable>（这次的表格行都是各自手写的）、Chrome 以外的浏览器、真手机和下载速度。测法和只算脚本的时间在仓库的 bench/README.md。",
          "Not measured: <DataTable> (the rows here are written by hand in each), browsers other than Chrome, real phones, and the time to download. How it was measured, and the times of the scripts alone, are in bench/README.md of the repository.",
        )}
      </p>
    </section>
  </Page>
);
