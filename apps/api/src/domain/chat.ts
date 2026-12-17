export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** Políticas de negócio que limitam o consumo de tokens. */
export const CHAT_LIMITS = {
  maxMessages: 12,
  maxCharsPerMessage: 2000,
} as const;

export const SYSTEM_PROMPT =
  "Você é um assistente de busca inteligente no estilo do Google. " +
  "Responda em português do Brasil, de forma direta e organizada, " +
  "usando Markdown (listas e negrito quando ajudar). Seja conciso.";
