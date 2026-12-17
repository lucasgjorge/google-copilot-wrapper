"use client";

import { useState } from "react";
import { useChat } from "../hooks/useChat";
import { HomeScreen } from "./HomeScreen";
import { ResultsScreen } from "./ResultsScreen";

export function SearchPage() {
  const { messages, loading, error, send, stop, reset } = useChat();
  const [input, setInput] = useState("");

  function search(text: string) {
    setInput("");
    void send(text);
  }

  function resetAll() {
    setInput("");
    reset();
  }

  if (messages.length === 0) {
    return <HomeScreen input={input} onInputChange={setInput} onSearch={search} />;
  }

  return (
    <ResultsScreen
      messages={messages}
      input={input}
      loading={loading}
      error={error}
      onInputChange={setInput}
      onSearch={search}
      onStop={stop}
      onReset={resetAll}
    />
  );
}
