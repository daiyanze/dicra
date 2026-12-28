/** @jsxRuntime automatic */
/** @jsxImportSource preact */
import { render } from "preact";
import { memo } from "preact/compat";
import { useState } from "preact/hooks";
import { Chat, Composer, Markdown, Message } from "../../src/preact";
import { go, type Turn } from "./page";

const One = ({ turn: t }: { turn: Turn }) =>
  t.from === "user" ? (
    <Message from="user">{t.text}</Message>
  ) : (
    <Message from="assistant" live={t.live} copy={t.text}>
      <Markdown text={t.text} live={t.live} />
    </Message>
  );
/** ?memo: a message is drawn again only when it changed. */
const Turn = location.search.includes("memo") ? memo(One) : One;
let set!: (turns: readonly Turn[]) => void;
function App({ start }: { start: readonly Turn[] }) {
  const [turns, setTurns] = useState(start);
  set = setTurns;
  return (
    <Chat label="Orders" foot={<Composer onSend={() => {}} busy />}>
      {turns.map((t) => (
        <Turn key={t.id} turn={t} />
      ))}
    </Chat>
  );
}
go((el, start) => {
  render(<App start={start} />, el);
  return { set: (t) => set(t), stop: () => render(null, el) };
});
