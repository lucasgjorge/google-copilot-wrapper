# AGENTS.md — índice do projeto

Leia esta página primeiro. Ela diz **onde está cada coisa** e **o que nunca pode ser quebrado**.

## O que é
GoogleCopy: app web estilo Google que é só um wrapper de chat sobre a API de IA do GitHub (GitHub Models).
Monorepo npm: `apps/api` (Node + Fastify + TS) e `apps/web` (Next.js + TS).

## Mapa (onde está cada capítulo)

| Preciso de…                                   | Vá para |
|-----------------------------------------------|---------|
| Entender o produto, requisitos, riscos        | [docs/PRD.md](docs/PRD.md) |
| Mexer no backend (`apps/api`)                 | [docs/architecture/backend.md](docs/architecture/backend.md) |
| Mexer no frontend (`apps/web`)                | [docs/architecture/frontend.md](docs/architecture/frontend.md) |
| Saber por que uma decisão foi tomada          | [docs/adr/](docs/adr/) |
| Rodar o app e configurar o token              | [README.md](README.md) |
| Ver o que o CI executa                        | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| Regras de dependência do backend / frontend   | `apps/api/.dependency-cruiser.cjs` / `apps/web/.dependency-cruiser.cjs` |

### Onde colocar código

| Pasta (backend)  | Responsabilidade |
|------------------|------------------|
| `apps/api/src/domain`    | tipos, portas, erros, políticas (não importa nada) |
| `apps/api/src/services`  | regras de negócio (só importa domain) |
| `apps/api/src/providers` | integrações externas, ex.: GitHub Models (só importa domain) |
| `apps/api/src/http`      | rotas, schemas zod, erro→status, SSE (rotas finas) |
| `apps/api/src/config`    | único lugar que lê `process.env` |
| `apps/api/src/server.ts` | composition root (liga tudo, sem lógica) |

| Pasta (frontend)             | Responsabilidade |
|------------------------------|------------------|
| `apps/web/app`               | rotas/layout do Next, finas |
| `apps/web/features/<f>`      | componentes, hooks e tipos de uma feature |
| `apps/web/components/ui`     | UI genérica, sem conhecer o produto |
| `apps/web/lib`               | TS puro: cliente da API (único `fetch`) |

## Regras inegociáveis
1. Dependências só descem/entram nas camadas; nunca contorne ou enfraqueça `arch:check` sem justificar no PR.
2. `process.env` só em `apps/api/src/config`.
3. Nunca commitar `.env`, tokens ou chaves. O token do GitHub vive só no backend.
4. Manter limites de custo: `max_tokens`, tamanho/qtd de mensagens, rate limit.
5. Services novos/alterados têm teste unitário com provider falso.
6. Mudou o contrato HTTP/SSE? Atualize backend, frontend (`lib/api/chat-client.ts`) e docs no mesmo PR.
7. TypeScript 5 fixo (dependency-cruiser não suporta TS 7). Textos de UI e docs em português.

## Verificação antes de concluir
```
npm run check    # typecheck + arch:check + testes
npm run build
```
O CI repete isso em todo PR e push na `main`.
