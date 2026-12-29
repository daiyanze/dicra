import { useRef, useState } from "preact/hooks";
import { BarChart, Chat, Composer, Markdown, Message, Suggestions } from "dicranum/preact";

interface Turn { id: number; from: "user" | "assistant"; text: string; live?: boolean; error?: string }
const series = [{ key: "sales", label: "Sales" }] as const;
// ```chart in an answer is drawn by the page
const draw = {
  chart: (code: string) => <BarChart label="Sales" data={JSON.parse(code) as { month: string; sales: number }[]} x="month" series={series} />,
};

export function Ask() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const run = useRef<AbortController | null>(null);

  async function ask(text: string) {
    const { signal } = (run.current = new AbortController()), id = Date.now();
    const put = (to: (t: Turn) => Partial<Turn>) =>
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...to(t) } : t)));
    setTurns((all) => [...all, { id: id - 1, from: "user", text }, { id, from: "assistant", text: "", live: true }]);
    try {
      await read(text, signal, (words) => put((t) => ({ text: t.text + words })));
    } catch (e) {
      if (!signal.aborted) put(() => ({ error: (e as Error).message }));
    }
    put(() => ({ live: false }));
  }
  return (
    <Chat
      label="Ask the shop"
      foot={<Composer label="Question" onSend={ask} busy={turns.some((t) => t.live)} onStop={() => run.current?.abort()} />}
    >
      {!turns.length && <Suggestions label="Try asking" items={["Sales by month"]} onPick={ask} />}
      {turns.map((t) => (
        <Message key={t.id} from={t.from} live={t.live} error={t.error} copy={t.from === "assistant" ? t.text : undefined}>
          {t.from === "user" ? t.text : <Markdown text={t.text} live={t.live} draw={draw} />}
        </Message>
      ))}
    </Chat>
  );
}

/** The words of your server's answer, as they come. */
async function read(question: string, signal: AbortSignal, more: (words: string) => void) {
  const r = await fetch("/api/ask", { method: "POST", body: question, signal });
  if (!r.ok || !r.body) throw new Error("There is no answer now.");
  const words = r.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let p = await words.read(); !p.done; p = await words.read()) more(p.value);
}
