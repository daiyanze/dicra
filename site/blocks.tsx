/** Whole pages to copy: examples/blocks, each drawn in a frame of its own, with its code. The frame is written once by the build, at ../blocks/. */
import { effect, onCleanup, onMount, signal, type Child } from "dicranum";
import { t, zh } from "./lang";
import { Code, ForAI, Head, look, Picks, Seg, Tray } from "./lib";
import type { SiteData } from "./model";
import { namesOf, PART_PAGES } from "./parts";

export interface BlockPage {
  /** Its file in examples/blocks, and its address: /blocks/<id> */
  id: string;
  title: string;
  about: string;
  /** What to do in it to see more than its first look. */
  tries: string;
  /** The whole page, not what an app draws in its frame. */
  whole?: true;
  phone?: true;
}
export const BLOCK_PAGES: BlockPage[] = [
  {
    id: "dashboard",
    title: t("数据看板", "Dashboard"),
    about: t(
      "四个数字、每天的销售额、卖得最好的和最新的订单。换时间范围，整页一起更新，旧数据先留着。",
      "Four numbers, sales day by day, what sells best and the latest orders. Another span changes the whole page; the old numbers stay until the new ones are there.",
    ),
    tries: t(
      "换成 90 天。把指针移到折线上，或者用方向键看每一天。",
      "Choose 90 days. Point at the line, or read it day by day with the arrow keys.",
    ),
  },
  {
    id: "ask-data",
    title: t("问数据", "Ask the data"),
    about: t(
      "用一句话问店里的数据，边查边答：先说查了什么，再给能排序筛选的表格或图表，发邮件之前先请人同意。",
      "Ask the shop's data in a sentence. The answer says what was looked up, brings a table to sort and filter or a chart, and asks before any email is sent.",
    ),
    tries: t(
      "依次点三个问题。回答由写好的脚本给出，没有接真的模型；把 ask() 换成你的服务器就能用。",
      "Press each of the three questions. A script answers, not a real model: put your own server behind ask().",
    ),
    whole: true,
  },
  {
    id: "order-list",
    title: t("订单列表", "List of orders"),
    about: t(
      "先筛选，再勾选，然后一起处理。每一行还有自己的菜单，筛选和页码记在地址里。",
      "Filter, pick, then deal with all of them at once. Each row has a menu too, and the filters and the page are kept in the address.",
    ),
    tries: t(
      "勾几行，点“Mark as shipped”。退款会先问一句。",
      "Pick a few rows and press Mark as shipped. A refund asks first.",
    ),
  },
  {
    id: "order-detail",
    title: t("订单详情", "Order"),
    about: t(
      "左边是买了什么、一共多少、发生过什么，右边是客户和地址。窄屏上右边排到下面。",
      "What was bought, what it comes to and what happened so far at the left, the customer and the address at the right. On a narrow screen the right goes under the left.",
    ),
    tries: t(
      "点“Mark as shipped”，状态和经过一起更新。退款在“More”里。",
      "Press Mark as shipped: the state and the history change together. The refund is under More.",
    ),
  },
  {
    id: "new-product",
    title: t("分步新建", "Form in steps"),
    about: t(
      "长表单分四步填，每一步先检查再往下。返回时填过的都在，最后一步列出全部内容。",
      "A long form in four steps, each checked before the next. What was typed is still there on the way back, and the last step shows all of it.",
    ),
    tries: t(
      "什么都不填，直接点“Next”看提示。填到第三步再返回。",
      "Press Next with nothing typed to see the messages. Go to the third step, then back.",
    ),
  },
  {
    id: "settings",
    title: t("设置", "Settings"),
    about: t(
      "三个标签页：整张保存的资料表单、拨一下就保存的通知开关，和密码、登录设备、注销账号。",
      "Three tabs: a profile that saves as a whole, switches that save at once, and the password, the devices and closing the account.",
    ),
    tries: t(
      "改一下名字，按钮旁会提示还没保存。到“Security”里点删除账号，要输入邮箱才能继续。",
      "Change the name, and it says so beside the button. Under Security, deleting the account asks for the email first.",
    ),
  },
  {
    id: "members",
    title: t("成员管理", "Team"),
    about: t(
      "团队里有谁、各是什么角色。邀请在对话框里填，移除之前会先问。",
      "Who is in the team, and in which role. Invitations are written in a dialog, and taking someone out asks first.",
    ),
    tries: t(
      "点“Invite”，填 omar@example.com，会提示已经在团队里。",
      "Press Invite and type omar@example.com: it says that this person is in the team already.",
    ),
  },
  {
    id: "billing",
    title: t("套餐和账单", "Plan and bills"),
    about: t(
      "三种套餐、这个月用了多少、付款的卡和以前的账单。",
      "Three plans, how much of this month's is used, the card that pays, and the bills so far.",
    ),
    tries: t(
      "换到 Chain，会先说明价格和什么时候生效。",
      "Move to Chain: it says the price and from when it holds before anything happens.",
    ),
  },
  {
    id: "sign-in",
    title: t("登录", "Sign in"),
    about: t(
      "邮箱加密码，或者用通行密钥。密码管理器能自动填，出错时提示就在表单里。",
      "An email and a password, or a passkey. Password managers can fill it in, and what goes wrong is said in the form.",
    ),
    tries: t(
      "密码填 wrong 看出错的样子，填别的就能登录。",
      "Type wrong as the password to see it fail. Anything else signs in.",
    ),
    whole: true,
  },
  {
    id: "sign-up",
    title: t("注册和验证码", "Sign up with a code"),
    about: t(
      "先建账号，再填邮件里的六位验证码。填满自动检查，可以重发，也可以换邮箱。",
      "Create the account, then type the six digits from the mail. They are checked when the last one is in. A new code or another email is one press away.",
    ),
    tries: t(
      "密码至少 12 个字符。验证码填 000000 看出错的样子，填别的就通过。",
      "The password takes at least 12 characters. The code 000000 fails, any other passes.",
    ),
    whole: true,
  },
  {
    id: "app-frame",
    title: t("应用外框", "Frame of an app"),
    about: t(
      "侧边导航、搜索、用户菜单和路由，上面的页面都可以放进来。窄屏上侧边栏收成一个菜单按钮。",
      "The places at the side, search, the person's menu and the router. The pages above go in it. On a narrow screen the side folds into a button.",
    ),
    tries: t(
      "点左边的导航换页，或者按 Ctrl K（Mac 上是 ⌘K）搜索。",
      "Press a place at the side, or search with Ctrl K (⌘K on a Mac).",
    ),
    whole: true,
  },
  {
    id: "phone-orders",
    title: t("手机订单", "Orders on a phone"),
    about: t(
      "下拉刷新、往左推一行出现操作、滚到底继续加载，详情从底部弹出来。网页和 App 里的页面都能用。",
      "Pull to refresh, push a row aside for what can be done, scroll for more. The details come up from the foot. For the web and for pages inside an app.",
    ),
    tries: t(
      "按一行看详情。下拉和左推要用手指，在手机上打开这一页试。",
      "Press a row for its details. Pulling and pushing take a finger: open this page on a phone.",
    ),
    whole: true,
    phone: true,
  },
];

/** A block in its frame, in the look that is chosen. It keeps what was typed when the look changes: the attributes are set from here. */
function Frame({ b, still }: { b: BlockPage; still?: boolean }) {
  const loaded = signal(0);
  return (
    <iframe
      src={`../blocks/index.html?block=${b.id}`}
      title={b.title}
      loading="lazy"
      tabindex={still ? -1 : undefined}
      onLoad={() => {
        loaded.value++;
      }}
      ref={(el) => {
        effect(() => {
          const { ui, theme, density } = look.value,
            root = loaded.value ? el.contentDocument?.documentElement : null;
          if (!root) return;
          root.dataset.ui = ui;
          root.dataset.density = density;
          if (theme) root.dataset.theme = theme;
          else delete root.dataset.theme;
        });
      }}
    />
  );
}

/** A picture of a page, which is the page itself drawn small. */
const Thumb = ({ b }: { b: BlockPage }) => (
  <div
    class="b-thumb"
    data-phone={b.phone}
    aria-hidden="true"
    inert
    ref={(el) =>
      onMount(() => {
        const wide = b.phone ? 390 : 1200,
          size = new ResizeObserver(() => {
            const w = el.clientWidth;
            el.style.setProperty("--b-scale", String((b.phone ? w * 0.42 : w) / wide));
          });
        size.observe(el);
        onCleanup(() => size.disconnect());
      })
    }
  >
    <Frame b={b} still />
  </div>
);

export const Blocks = () => (
  <div class="w d-one b-all">
    <Head title={t("页面区块", "Blocks")}>
      {t(
        "常用的整块页面。每块是一个文件，复制进项目就能用，不用另写样式；换成你自己的数据和请求就行。",
        "Whole pages that most apps need. Each is one file: copy it into your project, and put your own data and requests in. It needs no styles of its own.",
      )}
    </Head>
    <ul class="b-list">
      {BLOCK_PAGES.map((b) => (
        <li>
          <Tray bare foot={<p class="tile-name">{<a href={`/blocks/${b.id}`}>{b.title}</a>}</p>}>
            <Thumb b={b} />
          </Tray>
        </li>
      ))}
    </ul>
  </div>
);

/** The pages of the components that a block's code takes from dicranum. */
export const partsIn = (code: string) => {
  const names = new Set(
    (/import \{([^}]*)\} from "dicranum"/.exec(code)?.[1] ?? "").split(",").map((n) => n.trim()),
  );
  return PART_PAGES.filter((p) => namesOf(p).some((n) => names.has(n)));
};
/** The name of the component in a block's file. */
const nameIn = (code: string) => /export default function (\w+)/.exec(code)![1];
/** The columns of its table have filters, and those are loaded apart. */
const filters = (code: string) => /^\s+filter: "/m.test(code);

function startOf(b: BlockPage, code: string) {
  const name = nameIn(code);
  return `import "dicranum/shapes/all.css";
import "dicranum/themes/soft.css";${filters(code) ? `\nimport "dicranum/filters"; // ${t("表格的列有筛选", "columns of its table have filters")}` : ""}
import { render } from "dicranum";
import ${name} from "./${b.id}";

${
  b.whole
    ? `render(document.body, () => <${name} />);`
    : `// ${t("outlet 是应用外框里放页面的元素；没有外框就用 document.body", "outlet: where the frame of your app draws its pages; document.body without one")}
render(outlet, () => <${name} />);`
}`;
}

export function BlockOne({ b, d }: { b: BlockPage; d: SiteData }) {
  const code = d.blocks[b.id],
    wide = signal(b.phone ? "phone" : "wide");
  const forAI = () =>
    `# ${b.title}: ${b.id}.tsx\n\n${b.about}\n\n${t("用 dicranum 写的一整块页面。规则在", "A whole page written with dicranum. The rules:")} ${d.repo}/blob/main/AGENTS.md\n\n\`\`\`tsx\n${startOf(b, code)}\n\`\`\`\n\n\`\`\`tsx\n${code}\n\`\`\`\n`;
  const parts: Child[] = partsIn(code).map((p) => (
    <li>
      <a href={`/${p.id}`}>{p.title}</a>
    </li>
  ));
  return (
    <div class="w d-one b-one">
      <Head title={b.title} back={{ href: "/blocks", label: t("全部区块", "All blocks") }}>
        {b.about}
      </Head>
      <ForAI text={forAI} code={code} />
      <section aria-label={t("预览", "Preview")}>
        <Tray
          bare
          class="b-tray"
          foot={
            <p class="b-try">
              {b.tries}{" "}
              <a href={`../blocks/index.html?block=${b.id}`} target="_blank" rel="noopener">
                {t("单独打开", "Open it alone")}
              </a>
            </p>
          }
        >
          <div class="knobs">
            <div class="knob b-width">
              <span>{t("宽度", "Width")}</span>
              <Seg
                label={t("宽度", "Width")}
                value={() => wide.value}
                of={[
                  ["wide", t("电脑", "Computer")],
                  ["phone", t("手机", "Phone")],
                ]}
                set={(v) => {
                  wide.value = v;
                }}
              />
            </div>
            <Picks />
          </div>
          <div class="b-frame" data-width={() => wide.value}>
            <Frame b={b} />
          </div>
        </Tray>
      </section>
      <h2 id="code">
        {zh ? "代码" : "Code"} <small>{b.id}.tsx</small>
      </h2>
      <p>
        {t(
          "存成一个文件就行，全部从 dicranum 引入。写着 “Your server's answer goes here” 的那几行是假数据，换成你自己的请求。",
          "Save it as one file: everything comes from dicranum. The lines under “Your server's answer goes here” make the data up; put your own requests there.",
        )}
      </p>
      <Tray bare class="b-code">
        <Code>{code}</Code>
      </Tray>
      <h2 id="start">{t("放进页面", "Put it on a page")}</h2>
      {!b.whole && (
        <p>
          {zh ? (
            <>
              它是外框里的一页。外框可以抄<a href="/blocks/app-frame">应用外框</a>。
            </>
          ) : (
            <>
              It is a page inside a frame. There is one to copy:{" "}
              <a href="/blocks/app-frame">Frame of an app</a>.
            </>
          )}
        </p>
      )}
      <Tray bare class="use">
        <Code>{startOf(b, code)}</Code>
      </Tray>
      <h2 id="parts">{t("用到的组件", "Components in it")}</h2>
      <ul class="b-parts">{parts}</ul>
    </div>
  );
}
