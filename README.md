# GoogleCopy

App web com cara de Google que, em vez de links, devolve **respostas de IA em streaming**.
É apenas um wrapper de chatbot sobre a API de IA do GitHub (GitHub Models).

![stack](https://img.shields.io/badge/Node-22-green) ![stack](https://img.shields.io/badge/Next.js-16-black) ![stack](https://img.shields.io/badge/Fastify-TypeScript-blue)

## Como funciona

```
Navegador (Next.js) ──POST /api/chat──▶ API (Fastify) ──▶ GitHub Models
        ▲                                   │
        └──────── SSE (streaming) ◀──────────┘
```

- `apps/web` — frontend Next.js (home de busca + tela de resposta com follow-up).
- `apps/api` — backend Fastify (valida, limita consumo, repassa o stream).
- `docs/` — [PRD](docs/PRD.md), [guardrails do backend](docs/architecture/backend.md), [guardrails do frontend](docs/architecture/frontend.md), [decisões](docs/adr/0001-decisoes-iniciais.md). Índice para agentes de IA: [AGENTS.md](AGENTS.md).

## Pré-requisitos

- Node.js 22+ e npm 10+
- Uma conta no GitHub para gerar um token de acesso pessoal

## Como rodar

**1. Instale as dependências**
```bash
npm install
```

**2. Crie seu token** em <https://github.com/settings/personal-access-tokens>
(fine-grained, com a permissão **Models: read**). Cada pessoa usa o próprio token.

**3. Configure o backend**
```bash
cp apps/api/.env.example apps/api/.env      # no Windows PowerShell: Copy-Item apps/api/.env.example apps/api/.env
```
Edite `apps/api/.env` e preencha `GITHUB_TOKEN`.

**4. Suba tudo**
```bash
npm run dev
```
Abra <http://localhost:3000>. A API fica em <http://localhost:3001> (`GET /health`).

## Variáveis de ambiente

| Arquivo | Variável | Padrão | Descrição |
|---------|----------|--------|-----------|
| `apps/api/.env` | `GITHUB_TOKEN` | — (obrigatória) | Token com permissão *Models: read* |
| | `MODEL` | `openai/gpt-4.1-mini` | Modelo do GitHub Models |
| | `PORT` | `3001` | Porta da API |
| | `WEB_ORIGIN` | `http://localhost:3000` | Origem permitida no CORS |
| | `MAX_OUTPUT_TOKENS` | `800` | Limite de tokens por resposta |
| | `RATE_LIMIT_PER_MINUTE` | `10` | Requisições por minuto por IP |
| `apps/web/.env.local` | `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | URL da API |

## Scripts

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | API + frontend em modo desenvolvimento |
| `npm run check` | Type check + checagem de arquitetura + testes unitários |
| `npm run typecheck` | Type check do backend e do frontend |
| `npm run arch:check` | Valida as regras de camadas (dependency-cruiser) |
| `npm test` | Testes unitários do backend (Vitest) |
| `npm run build` | Build de produção dos dois apps |

## Cuidado com tokens e custos

- A chave existe **somente no backend**; `.env` está no `.gitignore`. **Nunca commite o token.**
- Limites embutidos: `max_tokens`, no máx. 12 mensagens de 2000 caracteres por requisição e rate limit por IP.
- O GitHub Models tem free tier com limites próprios; ao excedê-los o app mostra uma mensagem de limite atingido.
- Não hospede publicamente o backend com o seu token pessoal.

## Qualidade e CI

Todo PR e push na `main` roda o GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)):
type check, checagem de arquitetura, testes do backend e build do frontend e do backend.
Antes de abrir um PR, rode `npm run check && npm run build`.

## Solução de problemas

| Sintoma | Causa provável |
|---------|----------------|
| API não sobe: "Configuração inválida: GITHUB_TOKEN" | `apps/api/.env` ausente ou sem token |
| Mensagem "Falha ao consultar a IA do GitHub" | Token sem permissão *Models: read* ou expirado |
| "Limite da API do GitHub atingido" | Cota do free tier ou rate limit; aguarde |
| Erro de CORS no navegador | `WEB_ORIGIN` diferente da URL do frontend |
