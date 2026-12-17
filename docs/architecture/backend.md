# Guardrails do Backend (`apps/api`)

Este documento é **normativo**: define como o backend é organizado e o que cada pasta pode (e não pode) fazer.
Toda mudança em `apps/api` deve respeitá-lo. As regras de dependência são **verificadas automaticamente**
(`npm run arch:check -w apps/api`) e bloqueiam o PR no CI.

## 1. Princípio central

> Cada pasta tem **uma** responsabilidade. Dependências só apontam "para dentro", em direção ao `domain`.

```
server.ts  (composition root: único que conhece tudo e conecta as peças)
   │
   ├── http/        → traduz HTTP <-> casos de uso (Fastify, zod, SSE)
   │     └── usa ──→ services/
   ├── providers/   → fala com o mundo externo (GitHub Models)
   ├── config/      → lê e valida variáveis de ambiente
   │
services/           → regras de negócio (puro TypeScript)
   └── usa ──→ domain/

domain/             → tipos, portas (interfaces), erros, políticas. Não importa nada.
```

Setas permitidas (quem pode importar quem):

| Pasta        | Pode importar                         | Não pode importar                               |
|--------------|---------------------------------------|-------------------------------------------------|
| `domain/`    | nada (nem pacotes npm)                | qualquer outra camada, `fastify`, `zod`, SDKs ou clientes HTTP |
| `services/`  | `domain/`                             | `http/`, `providers/`, `config/`, `fastify`, `zod` |
| `providers/` | `domain/`                             | `http/`, `services/`, `config/`                 |
| `config/`    | `zod`                                 | qualquer pasta de `src/`                        |
| `http/`      | `domain/`, `services/`, `fastify`, `zod` | `providers/`, `config/`                      |
| `server.ts`  | tudo                                  | — (e ninguém importa `server.ts`)               |

## 2. Responsabilidade de cada pasta

### `src/domain/` — o vocabulário do negócio
- **O que vive aqui:** tipos (`ChatMessage`), constantes de política (`CHAT_LIMITS`, `SYSTEM_PROMPT`),
  **portas** (`AiProvider`) e **erros de domínio** (`ValidationError`, `ProviderError`).
- **Regras:** sem I/O, sem framework, sem pacotes npm. Se der para escrever sem `import`, está certo.
- **Teste:** não precisa; é declarativo.

### `src/services/` — regras de negócio
- **O que vive aqui:** casos de uso (`ChatService`): validar a conversa, montar o prompt de sistema, orquestrar o provider.
- **Regras:** recebe dependências **por construtor** (injeção), sempre via interface do `domain`.
  Não sabe que existe HTTP, Fastify, GitHub ou variáveis de ambiente. Lança erros de domínio.
- **Teste:** **obrigatório**, unitário, com provider falso (`*.test.ts` ao lado do arquivo). Sem rede, sem Fastify.

### `src/providers/` — adaptadores para o mundo externo
- **O que vive aqui:** implementações das portas do domínio (`GithubModelsProvider implements AiProvider`).
- **Regras:** toda chamada de rede/SDK externo fica **somente aqui**. Traduz respostas e falhas externas
  para o vocabulário do domínio (status 429 → `ProviderError("rate_limited")`). Não vaza tipos do fornecedor para fora.
  Recebe configuração pelo construtor (token, modelo, URL); `fetch` é injetável para teste.
- **Trocar de provedor** (OpenAI, Azure, Copilot SDK) = criar outro arquivo aqui e trocar uma linha em `server.ts`.

### `src/http/` — borda HTTP
- **O que vive aqui:** `app.ts` (monta o Fastify: CORS, rate limit, rotas), `routes/*.routes.ts`,
  `schemas/*.schema.ts` (zod), `error-handler.ts` (erro de domínio → status HTTP), `sse.ts` (formato do stream).
- **Regras:** rotas são **finas**: validar entrada com zod → chamar um service → formatar saída.
  **Nenhuma regra de negócio em rota.** Recebe o service pronto por injeção (`buildApp({ chatService, ... })`).
- **Teste:** com `app.inject()` do Fastify e service/provider falso (`*.routes.test.ts`).

### `src/config/` — configuração
- **Regras:** é o **único** lugar que lê `process.env`. Valida tudo com zod na inicialização (falha rápida)
  e exporta um objeto tipado `Config`. Ninguém mais importa `config/` exceto o `server.ts`.

### `src/server.ts` — composition root
- Carrega a config, instancia provider → service → app e sobe o servidor. **Sem lógica.**
  É o único arquivo autorizado a conhecer `providers/` e `config/` ao mesmo tempo.

## 3. Contrato HTTP

| Rota            | Descrição                                           |
|-----------------|-----------------------------------------------------|
| `GET /health`   | `{ ok: true }`                                      |
| `POST /api/chat`| Body `{ messages: [{ role: "user"\|"assistant", content }] }`. Resposta `text/event-stream` |

Eventos SSE: `data: {"delta":"texto"}` (vários), `data: {"error":"msg"}` (falha no meio do stream) e `data: [DONE]`.
Erros **antes** do stream viram JSON `{ "error": "..." }` com status `400` (validação), `429` (limite do provedor) ou `502`.
Mudar este contrato exige atualizar `docs/architecture/frontend.md` e `apps/web/lib/api/chat-client.ts` no mesmo PR.

## 4. Boas práticas obrigatórias

1. **Injeção de dependências por construtor**; nada de `new` de dependência externa dentro de service/rota.
2. **Programar contra interfaces do domínio**, não contra implementações.
3. **Validar na borda** (zod em `http/schemas`) e **reforçar regras** no service (defesa em profundidade).
4. **Erros tipados**: serviços e providers lançam erros de `domain/errors.ts`; só o `error-handler` conhece status HTTP.
5. **Segredos só por ambiente.** O token vive em `apps/api/.env` (ignorado pelo git) e nunca é logado nem enviado ao frontend.
6. **Custo de tokens é requisito.** Qualquer chamada ao modelo precisa de `max_tokens`, limite de tamanho/quantidade
   de mensagens e rate limit por IP. Não remova esses limites sem justificar no PR.
7. **Streaming sem buffer:** a resposta é encaminhada em fluxo; cancelamento do cliente aborta a chamada ao provedor.
8. **Logs** sem conteúdo sensível (sem token, sem texto integral das conversas).
9. **TypeScript estrito**, sem `any`; imports relativos com extensão `.js` (ESM/NodeNext).
10. **Nomes:** `*.service.ts`, `*.routes.ts`, `*.schema.ts`, `*.provider.ts`, testes em `*.test.ts` ao lado do código.
11. **Funções pequenas e coesas**; um arquivo, um motivo para mudar.

## 5. Como estender (receitas)

**Novo caso de uso (ex.: histórico de buscas):**
1. Tipos/erros novos em `domain/` (e uma porta, se precisar de armazenamento).
2. Service em `services/` + teste com falso.
3. Adaptador (ex.: `providers/` ou nova pasta `repositories/` seguindo a mesma regra de `providers`) — atualize as regras do dependency-cruiser.
4. Rota fina + schema em `http/`.
5. Conectar tudo em `server.ts`.

**Nova pasta de camada:** deve ser adicionada a este documento **e** a `apps/api/.dependency-cruiser.cjs` no mesmo PR.

## 6. Como as regras são garantidas

| Mecanismo                         | O que garante                                            |
|-----------------------------------|----------------------------------------------------------|
| `apps/api/.dependency-cruiser.cjs`| Direção das dependências entre camadas, sem ciclos       |
| `scripts/check-env-access.mjs`    | `process.env` somente em `src/config`                    |
| `tsc --noEmit` (strict)           | Tipagem                                                  |
| Vitest                            | Services e rotas testados sem rede                       |
| GitHub Actions (`ci.yml`)         | Roda tudo acima em todo PR e push na `main`              |

Rodar localmente: `npm run typecheck -w apps/api && npm run arch:check -w apps/api && npm test -w apps/api`.

> Nota: o dependency-cruiser não suporta TypeScript 7; por isso o projeto fixa **TypeScript 5**.

## 7. Checklist de PR (backend)

- [ ] Cada arquivo novo está na pasta da sua responsabilidade.
- [ ] `npm run arch:check` passa (não "contornei" a regra, não a enfraqueci sem justificativa).
- [ ] Service novo/alterado tem teste unitário.
- [ ] Nenhum `process.env` fora de `config/`; nenhum segredo no código ou nos logs.
- [ ] Limites de tokens/tamanho mantidos.
- [ ] Contrato HTTP alterado? Documentação e frontend atualizados.
