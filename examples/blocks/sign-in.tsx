/** Sign in with a password or a passkey. What the server says about a wrong password stands in the form. */
import {
  action,
  Button,
  Check,
  Divider,
  Field,
  Form,
  go,
  PageHead,
  PasswordField,
  type Values,
} from "dicranum";

/** Your server's answers go here: const signIn = action((v: Values) => send("/api/sign-in", v), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 600));
async function check(v: Values) {
  await wait();
  if (v.password === "wrong") throw new Error("That email and password do not belong together.");
}

export default function SignIn() {
  const signIn = action(check, { done: () => go("/") }),
    passkey = action(wait, { done: () => go("/") });
  return (
    <main style="display:grid;place-content:center;grid-template-columns:minmax(0,360px);min-height:100dvh;box-sizing:border-box;padding:var(--ui-space-5)">
      <PageHead title="Sign in to Corner shop" />
      <Form action={signIn} actions="none">
        <Field name="email" label="Email" type="email" autocomplete="username" required />
        <PasswordField name="password" label="Password" autocomplete="current-password" required />
        <div class="row" style="align-items:center;justify-content:space-between">
          <Check name="stay" label="Stay signed in" />
          <a href="/password">Forgot the password?</a>
        </div>
        <Button
          kind="main"
          type="submit"
          style="width:100%"
          busy={() => signIn.busy.value}
          disabled={() => passkey.busy.value}
        >
          Sign in
        </Button>
        <Divider label="or" />
        <Button style="width:100%" busy={() => passkey.busy.value} onClick={() => passkey.run()}>
          Sign in with a passkey
        </Button>
      </Form>
      <p style="margin:var(--ui-space-5) 0 0;color:var(--ui-muted)">
        No account? <a href="/sign-up">Create one</a>
      </p>
    </main>
  );
}
