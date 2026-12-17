import { z } from "zod";
import { CHAT_LIMITS } from "../../domain/chat.js";

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(CHAT_LIMITS.maxCharsPerMessage),
      }),
    )
    .min(1)
    .max(CHAT_LIMITS.maxMessages),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
