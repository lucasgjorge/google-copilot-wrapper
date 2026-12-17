"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

type Message = { role: "user" | "assistant"; content: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

function Logo({ small }: { small?: boolean }) {
  const letters = [
    ["G", "#4285f4"],
    ["o", "#ea4335"],
    ["o", "#fbbc05"],
    ["g", "#4285f4"],
    ["l", "#34a853"],
    ["e", "#ea4335"],
    ["C", "#4285f4"],
    ["o", "#ea4335"],
    ["p", "#fbbc05"],
    ["y", "#34a853"],
  ];
  return (
    <h1 className={small ? "logo logo-small" : "logo"}>
      {letters.map(([l, c], i) => (
        <span key={i} style={{ color: c }}>
          {l}
        </span>
      ))}
    </h1>
  );
}

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || loading) return;

    const history: Message[] = [...messages, { role: "user", content: question }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setError(null);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? `Erro ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
            if (delta) {
              answer += delta;
              setMessages([...history, { role: "assistant", content: answer }]);
            }
          } catch {
            // linha parcial/ignorável
          }
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError((e as Error).message);
        setMessages(history);
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    setError(null);
    setLoading(false);
  }

  const started = messages.length > 0;

  const searchBox = (
    <form
      className="searchbox"
      onSubmit={(e) => {
        e.preventDefault();
        send(input);
      }}
    >
      <span className="icon" aria-hidden>
        🔍
      </span>
      <input
        autoFocus
        value={input}
        maxLength={2000}
        onChange={(e) => setInput(e.target.value)}
        placeholder={started ? "Faça uma pergunta de acompanhamento" : "Pesquise ou pergunte qualquer coisa"}
        aria-label="Pesquisar"
      />
    </form>
  );

  if (!started) {
    return (
      <main className="home">
        <Logo />
        {searchBox}
        <div className="buttons">
          <button onClick={() => send(input)} disabled={!input.trim()}>
            Pesquisa GoogleCopy
          </button>
          <button onClick={() => send("Me conte uma curiosidade interessante")}>
            Estou com sorte
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="results">
      <header>
        <button className="logo-btn" onClick={reset} aria-label="Voltar ao início">
          <Logo small />
        </button>
        {searchBox}
      </header>

      <section className="conversation">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <h2 key={i} className="question">
              {m.content}
            </h2>
          ) : (
            <article key={i} className="answer">
              {m.content ? (
                <ReactMarkdown>{m.content}</ReactMarkdown>
              ) : (
                <p className="muted">Pensando…</p>
              )}
            </article>
          ),
        )}
        {error && <p className="error">⚠️ {error}</p>}
        {loading && (
          <button className="stop" onClick={() => abortRef.current?.abort()}>
            Parar
          </button>
        )}
        <div ref={endRef} />
      </section>
    </main>
  );
}
