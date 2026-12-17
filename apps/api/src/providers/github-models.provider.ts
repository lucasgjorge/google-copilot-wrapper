import type { AiProvider } from "../domain/ai-provider.js";
import type { ChatMessage } from "../domain/chat.js";
import { ProviderError } from "../domain/errors.js";

export interface GithubModelsOptions {
  token: string;
  model: string;
  url: string;
  maxOutputTokens: number;
  fetchImpl?: typeof fetch;
}

export class GithubModelsProvider implements AiProvider {
  constructor(private readonly options: GithubModelsOptions) {}

  async stream(messages: ChatMessage[], signal?: AbortSignal): Promise<AsyncIterable<string>> {
    const { token, model, url, maxOutputTokens, fetchImpl = fetch } = this.options;

    let res: Response;
    try {
      res = await fetchImpl(url, {
        method: "POST",
        signal,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, stream: true, max_tokens: maxOutputTokens, messages }),
      });
    } catch {
      throw new ProviderError("unavailable", "Falha ao conectar com a IA do GitHub.");
    }

    if (res.status === 429) throw new ProviderError("rate_limited", "Limite da API do GitHub atingido.");
    if (!res.ok || !res.body) throw new ProviderError("unavailable", `IA do GitHub respondeu ${res.status}.`);

    return parseSse(res.body);
  }
}

/** Converte o SSE no formato OpenAI em trechos de texto. */
async function* parseSse(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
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
          if (typeof delta === "string" && delta) yield delta;
        } catch {
          // linha parcial/ignorável
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
