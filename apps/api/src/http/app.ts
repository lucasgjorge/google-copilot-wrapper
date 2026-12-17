import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import type { ChatService } from "../services/chat.service.js";
import { registerErrorHandler } from "./error-handler.js";
import { chatRoutes } from "./routes/chat.routes.js";
import { healthRoutes } from "./routes/health.routes.js";

export interface AppOptions {
  chatService: ChatService;
  webOrigin: string;
  rateLimitPerMinute: number;
  logger?: boolean;
}

export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger ?? true });
  registerErrorHandler(app);
  await app.register(cors, { origin: options.webOrigin });
  await app.register(rateLimit, { max: options.rateLimitPerMinute, timeWindow: "1 minute" });
  healthRoutes(app);
  chatRoutes(app, { chatService: options.chatService, webOrigin: options.webOrigin });
  return app;
}
