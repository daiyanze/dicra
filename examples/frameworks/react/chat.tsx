/** @jsxImportSource react */
/** Ask the shop's data, in React: the parts of a talk from dicranum/react, the table and the chart in the answers too. */
import "dicranum/filters";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Approval,
  BarChart,
  Chat,
  Composer,
  DataTable,
  Markdown,
  Message,
  Sources,
  Suggestions,
  Thinking,
  ToolCall,
} from "dicranum/react";
import { series } from "../sample";
import { late, query, questions, salesOf, talk, type Turn } from "../talk";

const draw = {
  chart: (code: string) => (
    <BarChart label="Sales by month" data={salesOf(code)} x="month" series={series} height={160} />
  ),
};

function App() {
  const [turns, setTurns] = useState<Turn[]>([]),
    [draft, setDraft] = useState("");
  // the newest, for what comes between two renders
  const now = useRef<Turn[]>([]);
  const [{ ask, stop, agree }] = useState(() =>
    talk(
      () => now.current,
      (next) => {
        now.current = next;
        setTurns(next);
      },
    ),
  );
  return (
    <Chat
      label="Ask the shop"
      foot={
        <Composer
          label="Question"
          value={draft}
          onChange={setDraft}
          onSend={ask}
          busy={turns.some((t) => t.live)}
          onStop={stop}
        />
      }
    >
      {!turns.length && <Suggestions label="Questions to try" items={questions} onPick={ask} />}
      {turns.map((t) =>
        t.from === "user" ? (
          <Message key={t.id} from="user">
            {t.text}
          </Message>
        ) : (
          <Message
            key={t.id}
            from="assistant"
            live={t.live}
            copy={t.text}
            onRetry={() => ask(turns.find((q) => q.id === t.id - 1)!.text)}
          >
            {t.thought && <Thinking text={t.thought} live={t.live && !t.tool} />}
            {t.tool && <ToolCall label="Look up the open orders" state={t.tool} input={query} />}
            {t.rows && <DataTable label="Open orders" rows={t.rows} columns={late} rowKey="id" />}
            <Markdown text={t.text} live={t.live} sources={t.sources} draw={draw} />
            {t.agreed !== undefined && (
              <Approval
                title="Write to 5 customers?"
                yes="Send 5 emails"
                answer={t.agreed}
                onAnswer={(yes) => agree(t.id, yes)}
              >
                Each gets a link to pay with.
              </Approval>
            )}
            {!t.live && t.sources && <Sources items={t.sources} />}
          </Message>
        ),
      )}
    </Chat>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
