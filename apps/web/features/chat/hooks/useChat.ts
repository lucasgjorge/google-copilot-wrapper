"use client";

import { useCallback, useRef, useState } from "react";
import { streamChat, type ChatMessage } from "../../../lib/api/chat-client";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || loading) return;

      const history: ChatMessage[] = [...messages, { role: "user", content: question }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setError(null);
      setLoading(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let answer = "";

      try {
        await streamChat(
          history,
          (delta) => {
            answer += delta;
            setMessages([...history, { role: "assistant", content: answer }]);
          },
          controller.signal,
        );
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError((e as Error).message);
          setMessages(answer ? [...history, { role: "assistant", content: answer }] : history);
        }
      } finally {
        setLoading(false);
        abortRef.current = null;
      }
    },
    [messages, loading],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setLoading(false);
  }, []);

  return { messages, loading, error, send, stop, reset };
}
