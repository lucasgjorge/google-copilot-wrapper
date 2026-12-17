import { describe, expect, it } from "vitest";
import { ProviderError } from "../../domain/errors.js";
import type { AiProvider } from "../../domain/ai-provider.js";
import { ChatService } from "../../services/chat.service.js";
import { buildApp } from "../app.js";

async function appWith(provider: AiProvider) {
  return buildApp({
    chatService: new ChatService(provider),
    webOrigin: "http://localhost:3000",
    rateLimitPerMinute: 100,
    logger: false,
  });
}

const okProvider: AiProvider = {
  async stream() {
    return (async function* () {
      yield "Oi";
      yield "!";
    })();
  },
};

describe("POST /api/chat", () => {
  it("transmite deltas em SSE e termina com [DONE]", async () => {
    const app = await appWith(okProvider);
    const res = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: { messages: [{ role: "user", content: "oi" }] },
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toContain('data: {"delta":"Oi"}');
    expect(res.body).toContain("data: [DONE]");
  });

  it("retorna 400 para corpo inválido", async () => {
    const app = await appWith(okProvider);
    const res = await app.inject({ method: "POST", url: "/api/chat", payload: { messages: [] } });
    expect(res.statusCode).toBe(400);
  });

  it("mapeia rate limit do provider para 429", async () => {
    const app = await appWith({
      async stream() {
        throw new ProviderError("rate_limited", "x");
      },
    });
    const res = await app.inject({
      method: "POST",
      url: "/api/chat",
      payload: { messages: [{ role: "user", content: "oi" }] },
    });
    expect(res.statusCode).toBe(429);
  });
});
