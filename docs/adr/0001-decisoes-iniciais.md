# ADR 0001 — Decisões iniciais

Status: aceito · Data: 2026-12-17

## Contexto
O enunciado pede um wrapper estilo Google sobre a API do GitHub Copilot, sem publicar a chave e com atenção ao consumo de tokens.

## Decisões

| # | Decisão | Alternativas | Motivo |
|---|---------|--------------|--------|
| 1 | **GitHub Models API** como provedor | `@github/copilot-sdk`; ambos via adaptador | Copilot não tem API REST pública de chat. Models é REST, compatível com OpenAI, tem streaming e free tier com limites (protege contra gasto). |
| 2 | **Fastify + TypeScript** no backend | Express (TS/JS) | Streaming SSE simples, validação e plugins (CORS, rate limit) maduros. |
| 3 | **Next.js (App Router) + TypeScript** no frontend | Vite + React | Preferência do autor; estrutura de rotas e build padronizados. |
| 4 | **Monorepo com npm workspaces** | pnpm | npm já instalado; sem ferramentas extras. |
| 5 | **Arquitetura em camadas** (`domain/services/providers/http/config`) | Hexagonal; por feature | Suficiente para o tamanho do projeto, fácil de explicar e de verificar automaticamente. |
| 6 | **dependency-cruiser** + CI como guardrail | ESLint `no-restricted-imports`; só documentação | Regras de camada expressivas e verificáveis. |
| 7 | **Vitest** com provider falso | sem testes | Prova a vantagem da segregação: services testados sem rede. |
| 8 | **TypeScript 5** fixado | TypeScript 7 | dependency-cruiser ainda não suporta a API do TS 7. |
| 9 | Docs em **português** | inglês | Trabalho acadêmico em pt-BR. |

## Consequências
- Trocar de provedor de IA custa um arquivo em `providers/` e uma linha em `server.ts`.
- Reavaliar a decisão 8 quando o dependency-cruiser suportar TS 7.
