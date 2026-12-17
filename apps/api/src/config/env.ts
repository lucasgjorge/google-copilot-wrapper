import { z } from "zod";

const envSchema = z.object({
  GITHUB_TOKEN: z.string().min(1, "GITHUB_TOKEN é obrigatório"),
  MODEL: z.string().default("openai/gpt-4.1-mini"),
  MODELS_URL: z.string().url().default("https://models.github.ai/inference/chat/completions"),
  PORT: z.coerce.number().int().positive().default(3001),
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(800),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(10),
});

export type Config = z.infer<typeof envSchema>;

/** Único ponto do backend que lê `process.env`. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Configuração inválida:\n- ${issues.join("\n- ")}`);
  }
  return parsed.data;
}
