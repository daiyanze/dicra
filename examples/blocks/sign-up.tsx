/** Create an account, then type the code from the mail. A code that is wrong is said beside it, and the field is empty again. */
import {
  action,
  Alert,
  Button,
  Check,
  CodeField,
  Field,
  Form,
  go,
  onMount,
  PageHead,
  PasswordField,
  signal,
  toast,
  type Values,
} from "dicranum";

/** Your server's answers go here: action((v: Values) => send("/api/accounts", v), ...) */
const wait = (_?: Values) => new Promise((ok) => setTimeout(ok, 600));

/** The code. onBack: another address after all. */
function Code({ email, onBack }: { email: string; onBack: () => void }) {
  const code = signal("");
  let box!: HTMLElement;
  // the form it came from is gone, and the focus with it
  onMount(() => box.querySelector("input")?.focus());
  const check = action(
    async (typed: string) => {
      await wait();
      if (typed === "000000")
        throw new Error("That is not the code we sent. Look for the newest mail.");
    },
    {
      done: () => go("/"),
      failed: () => {
        code.value = "";
        box.querySelector("input")?.focus();
      },
    },
  );
  const again = action(() => wait(), { done: () => toast(`A new code is on its way to ${email}`) });
  return (
    <div
      class="stack"
      ref={(el) => {
        box = el;
      }}
    >
      <PageHead title="Type the code">We sent six digits to {email}.</PageHead>
      <CodeField
        label="Code"
        value={code}
        onFull={(typed) => {
          void check.run(typed);
        }}
      />
      {() => check.error.value && <Alert tone="bad">{check.error.value}</Alert>}
      <div class="row">
        <Button busy={() => again.busy.value} onClick={() => again.run()}>
          Send a new code
        </Button>
        <Button kind="quiet" onClick={onBack}>
          Use another email
        </Button>
      </div>
    </div>
  );
}

export default function SignUp() {
  const typed = signal<Values>({}),
    sent = signal(false);
  const create = action(wait, {
    done: (_, v: Values) => {
      // kept for whoever comes back to change the address; the password is not
      typed.value = { ...v, password: "" };
      sent.value = true;
    },
  });
  return (
    <main style="display:grid;place-content:center;grid-template-columns:minmax(0,360px);min-height:100dvh;box-sizing:border-box;padding:var(--ui-space-5)">
      {() =>
        sent.value ? (
          <Code
            email={String(typed.peek().email)}
            onBack={() => {
              sent.value = false;
            }}
          />
        ) : (
          <>
            <PageHead title="Create an account" />
            <Form values={typed.peek()} action={create} actions="none">
              <Field name="name" label="Name" autocomplete="name" required />
              <Field name="email" label="Email" type="email" autocomplete="username" required />
              <PasswordField
                name="password"
                label="Password"
                autocomplete="new-password"
                minlength={12}
                hint="At least 12 characters."
                required
              />
              <Check name="news" label="Send me the news once a month" />
              <Button kind="main" type="submit" style="width:100%" busy={() => create.busy.value}>
                Create account
              </Button>
            </Form>
            <p style="margin:var(--ui-space-5) 0 0;color:var(--ui-muted)">
              Have an account? <a href="/sign-in">Sign in</a>
            </p>
          </>
        )
      }
    </main>
  );
}
