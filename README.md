# GoogleCopy

Aplicativo web no estilo "Google" que é só um wrapper de chatbot sobre a API de IA do GitHub (GitHub Models).

- `apps/api`: Node.js + TypeScript + Fastify. Faz proxy com streaming (SSE) para `models.github.ai`.
- `apps/web`: Next.js (App Router) com home de busca e respostas em streaming com follow-up.

## Como rodar

1. `npm install`
2. Crie um PAT em https://github.com/settings/personal-access-tokens com a permissão **Models: read**.
3. `cp apps/api/.env.example apps/api/.env` e preencha `GITHUB_TOKEN`.
4. `npm run dev` e abra http://localhost:3000.

## Cuidado com tokens (custos)

A chave fica só no backend (`apps/api/.env`, ignorado pelo git). Para limitar consumo:
`max_tokens` por resposta (`MAX_OUTPUT_TOKENS`), máximo de 12 mensagens de 2000 caracteres
por requisição e rate limit por IP (`RATE_LIMIT_PER_MINUTE`). O modelo padrão é
`openai/gpt-4.1-mini`, configurável em `MODEL`.

**Nunca commite o `.env`.**
