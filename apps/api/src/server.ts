// Composition root: único lugar que conhece todas as camadas e as conecta.
import { buildApp } from "./http/app.js";
import { loadConfig } from "./config/env.js";
import { GithubModelsProvider } from "./providers/github-models.provider.js";
import { ChatService } from "./services/chat.service.js";

const config = loadConfig();

const provider = new GithubModelsProvider({
  token: config.GITHUB_TOKEN,
  model: config.MODEL,
  url: config.MODELS_URL,
  maxOutputTokens: config.MAX_OUTPUT_TOKENS,
});

const app = await buildApp({
  chatService: new ChatService(provider),
  webOrigin: config.WEB_ORIGIN,
  rateLimitPerMinute: config.RATE_LIMIT_PER_MINUTE,
});

await app.listen({ port: config.PORT, host: "0.0.0.0" });
