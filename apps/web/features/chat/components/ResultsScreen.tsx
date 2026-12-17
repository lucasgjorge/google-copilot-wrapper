import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { Logo } from "../../../components/ui/Logo";
import { SearchBox } from "../../../components/ui/SearchBox";
import type { ChatMessage } from "../types";

interface ResultsScreenProps {
  messages: ChatMessage[];
  input: string;
  loading: boolean;
  error: string | null;
  onInputChange: (value: string) => void;
  onSearch: (text: string) => void;
  onStop: () => void;
  onReset: () => void;
}

export function ResultsScreen(props: ResultsScreenProps) {
  const { messages, input, loading, error, onInputChange, onSearch, onStop, onReset } = props;
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <main className="results">
      <header>
        <button className="logo-btn" onClick={onReset} aria-label="Voltar ao início">
          <Logo small />
        </button>
        <SearchBox
          value={input}
          placeholder="Faça uma pergunta de acompanhamento"
          onChange={onInputChange}
          onSubmit={() => onSearch(input)}
        />
      </header>

      <section className="conversation">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <h2 key={i} className="question">
              {m.content}
            </h2>
          ) : (
            <article key={i} className="answer">
              {m.content ? <ReactMarkdown>{m.content}</ReactMarkdown> : <p className="muted">Pensando…</p>}
            </article>
          ),
        )}
        {error && <p className="error">⚠️ {error}</p>}
        {loading && (
          <button className="stop" onClick={onStop}>
            Parar
          </button>
        )}
        <div ref={endRef} />
      </section>
    </main>
  );
}
