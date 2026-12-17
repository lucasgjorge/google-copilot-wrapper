import type { AiProvider } from "../domain/ai-provider.js";
import { CHAT_LIMITS, SYSTEM_PROMPT, type ChatMessage } from "../domain/chat.js";
import { ValidationError } from "../domain/errors.js";

export class ChatService {
  constructor(private readonly provider: AiProvider) {}

  /** Aplica as regras de negócio e devolve o fluxo de texto da resposta. */
  async streamAnswer(history: ChatMessage[], signal?: AbortSignal): Promise<AsyncIterable<string>> {
    if (history.length === 0) throw new ValidationError("A conversa está vazia.");
    if (history.length > CHAT_LIMITS.maxMessages) throw new ValidationError("Conversa longa demais.");
    if (history.some((m) => m.role === "system")) throw new ValidationError("Papel não permitido.");
    if (history.at(-1)?.role !== "user") throw new ValidationError("A última mensagem deve ser do usuário.");
    if (history.some((m) => !m.content.trim() || m.content.length > CHAT_LIMITS.maxCharsPerMessage)) {
      throw new ValidationError("Mensagem vazia ou longa demais.");
    }

    return this.provider.stream([{ role: "system", content: SYSTEM_PROMPT }, ...history], signal);
  }
}
