import type { FastifyInstance } from "fastify";
import type { ChatService } from "../../services/chat.service.js";
import { chatRequestSchema } from "../schemas/chat.schema.js";
import { openSse, sseEvent } from "../sse.js";

export function chatRoutes(app: FastifyInstance, deps: { chatService: ChatService; webOrigin: string }): void {
  app.post("/api/chat", async (request, reply) => {
    const parsed = chatRequestSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Requisição inválida." });

    const abort = new AbortController();
    request.raw.on("close", () => abort.abort());

    // Erros de conexão acontecem aqui, antes de abrir o stream, e viram status HTTP.
    const stream = await deps.chatService.streamAnswer(parsed.data.messages, abort.signal);

    reply.hijack();
    openSse(reply.raw, deps.webOrigin);
    try {
      for await (const delta of stream) reply.raw.write(sseEvent({ delta }));
      reply.raw.write("data: [DONE]\n\n");
    } catch (err) {
      if (!abort.signal.aborted) {
        request.log.error(err, "stream error");
        reply.raw.write(sseEvent({ error: "A resposta foi interrompida." }));
      }
    } finally {
      reply.raw.end();
    }
  });
}
