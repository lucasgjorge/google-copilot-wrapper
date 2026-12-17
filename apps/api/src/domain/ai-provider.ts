import type { ChatMessage } from "./chat.js";

/**
 * Porta para qualquer provedor de IA. A conexão acontece dentro de `stream`
 * (falhas lançam ProviderError antes do primeiro chunk); o resultado é um
 * fluxo de trechos de texto já extraídos.
 */
export interface AiProvider {
  stream(messages: ChatMessage[], signal?: AbortSignal): Promise<AsyncIterable<string>>;
}
