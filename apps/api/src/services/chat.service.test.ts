import { describe, expect, it } from "vitest";
import type { AiProvider } from "../domain/ai-provider.js";
import type { ChatMessage } from "../domain/chat.js";
import { ProviderError, ValidationError } from "../domain/errors.js";
import { ChatService } from "./chat.service.js";

function fakeProvider(chunks: string[] = ["Olá", " mundo"]) {
  const calls: ChatMessage[][] = [];
  const provider: AiProvider = {
    async stream(messages) {
      calls.push(messages);
      return (async function* () {
        for (const c of chunks) yield c;
      })();
    },
  };
  return { provider, calls };
}

async function collect(it: AsyncIterable<string>) {
  let out = "";
  for await (const c of it) out += c;
  return out;
}

describe("ChatService", () => {
  it("prefixa o system prompt e devolve os trechos do provider", async () => {
    const { provider, calls } = fakeProvider();
    const service = new ChatService(provider);
    const out = await collect(await service.streamAnswer([{ role: "user", content: "oi" }]));
    expect(out).toBe("Olá mundo");
    expect(calls[0]![0]!.role).toBe("system");
    expect(calls[0]!.at(-1)).toEqual({ role: "user", content: "oi" });
  });

  it("rejeita conversa vazia, role system e última mensagem do assistente", async () => {
    const service = new ChatService(fakeProvider().provider);
    await expect(service.streamAnswer([])).rejects.toBeInstanceOf(ValidationError);
    await expect(service.streamAnswer([{ role: "system", content: "x" }])).rejects.toBeInstanceOf(ValidationError);
    await expect(service.streamAnswer([{ role: "assistant", content: "x" }])).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejeita mensagens acima do limite", async () => {
    const service = new ChatService(fakeProvider().provider);
    await expect(
      service.streamAnswer([{ role: "user", content: "a".repeat(2001) }]),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("propaga erros do provider", async () => {
    const provider: AiProvider = {
      async stream() {
        throw new ProviderError("rate_limited", "x");
      },
    };
    await expect(new ChatService(provider).streamAnswer([{ role: "user", content: "oi" }])).rejects.toBeInstanceOf(
      ProviderError,
    );
  });
});
