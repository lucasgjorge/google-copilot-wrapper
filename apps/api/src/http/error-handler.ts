import type { FastifyInstance } from "fastify";
import { ProviderError, ValidationError } from "../domain/errors.js";

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ValidationError) return reply.code(400).send({ error: error.message });
    if (error instanceof ProviderError) {
      const rateLimited = error.kind === "rate_limited";
      return reply.code(rateLimited ? 429 : 502).send({
        error: rateLimited
          ? "Limite da API do GitHub atingido. Tente novamente em instantes."
          : "Falha ao consultar a IA do GitHub.",
      });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply.code(status).send({ error: status >= 500 ? "Erro interno." : (error as Error).message });
  });
}
