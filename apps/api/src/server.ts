import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { z } from "zod";

const PORT = Number(process.env.PORT ?? 3001);
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const MODEL = process.env.MODEL ?? "openai/gpt-4.1-mini";
const MODELS_URL =
  process.env.MODELS_URL ?? "https://models.github.ai/inference/chat/completions";
const WEB_ORIGIN = process.env.WEB_ORIGIN ?? "http://localhost:3000";

// Limites para evitar consumo excessivo de tokens.
const MAX_OUTPUT_TOKENS = Number(process.env.MAX_OUTPUT_TOKENS ?? 800);
const MAX_MESSAGES = 12;
const MAX_CHARS_PER_MESSAGE = 2000;
const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 10);

const SYSTEM_PROMPT =
  "Você é um assistente de busca inteligente no estilo do Google. " +
  "Responda em português do Brasil, de forma direta e organizada, " +
  "usando Markdown (listas e negrito quando ajudar). Seja conciso.";

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(MAX_CHARS_PER_MESSAGE),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES),
});

const app = Fastify({ logger: true });

await app.register(cors, { origin: WEB_ORIGIN });
await app.register(rateLimit, {
  max: RATE_LIMIT_PER_MINUTE,
  timeWindow: "1 minute",
});

app.get("/health", async () => ({ ok: true, model: MODEL }));

app.post("/api/chat", async (request, reply) => {
  if (!GITHUB_TOKEN) {
    return reply
      .code(500)
      .send({ error: "GITHUB_TOKEN não configurado no servidor." });
  }

  const parsed = chatSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send({ error: "Requisição inválida." });
  }

  const upstream = await fetch(MODELS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      max_tokens: MAX_OUTPUT_TOKENS,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...parsed.data.messages],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    request.log.error({ status: upstream.status, detail }, "upstream error");
    const status = upstream.status === 429 ? 429 : 502;
    return reply.code(status).send({
      error:
        upstream.status === 429
          ? "Limite da API do GitHub atingido. Tente novamente em instantes."
          : "Falha ao consultar a IA do GitHub.",
    });
  }

  // Repassa o stream SSE (formato OpenAI) direto para o navegador.
  reply.hijack();
  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": WEB_ORIGIN,
  });

  const abort = new AbortController();
  request.raw.on("close", () => abort.abort());

  try {
    const reader = upstream.body.getReader();
    while (!abort.signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      reply.raw.write(value);
    }
    if (abort.signal.aborted) await reader.cancel();
  } catch (err) {
    request.log.error(err, "stream error");
  } finally {
    reply.raw.end();
  }
});

await app.listen({ port: PORT, host: "0.0.0.0" });
