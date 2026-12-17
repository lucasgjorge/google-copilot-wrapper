# PRD — GoogleCopy

| Campo    | Valor                                              |
|----------|----------------------------------------------------|
| Produto  | GoogleCopy                                         |
| Tipo     | Trabalho acadêmico (MBA — Intelligent Web Dev)     |
| Status   | MVP em desenvolvimento                             |
| Versão   | 0.1                                                |

## 1. Visão geral

GoogleCopy é um aplicativo web que **se parece com o Google** (página inicial minimalista com logo e barra de busca),
mas em vez de listar links devolve **uma resposta de IA em linguagem natural**, no estilo chatbot inteligente.
O app não implementa busca própria nem modelo próprio: é um **wrapper** sobre a API de IA do GitHub
(GitHub Models, a mesma família de modelos usada pelo ecossistema Copilot).

## 2. Contexto e objetivo

O trabalho pede: *construir um aplicativo web que se assemelhe ao "Google", sem ser nada além de um wrapper para
uma integração com a API do GitHub Copilot, no melhor estilo chatbot inteligente; não publicar a chave; ter cuidado com o consumo de tokens.*

**Objetivos**
1. Entregar uma experiência de busca → resposta simples e fluida, visualmente familiar.
2. Demonstrar integração segura (chave só no servidor) com a IA do GitHub.
3. Demonstrar boa engenharia: arquitetura em camadas, testes, CI e documentação.

**Fora do escopo (não-objetivos)**
- Indexar a web ou devolver resultados de busca tradicionais.
- Contas de usuário, login, histórico persistente, banco de dados.
- Treinar/ajustar modelos; busca em tempo real na internet.
- Monetização, analytics, multi-idioma (o app responde em pt-BR).

## 3. Personas

| Persona | Necessidade |
|---------|-------------|
| **Usuário final** | Fazer uma pergunta em linguagem natural e receber uma resposta curta e organizada, podendo continuar a conversa. |
| **Avaliador (professor)** | Rodar o projeto, ver a integração funcionando, ler a arquitetura e confirmar que nenhuma chave foi publicada. |
| **Desenvolvedor** | Evoluir o código sem quebrar a separação de responsabilidades (guardrails + CI). |

## 4. Jornada principal

1. O usuário abre a home: logo "GoogleCopy", barra de busca e botões **Pesquisa GoogleCopy** / **Estou com sorte**.
2. Digita uma pergunta e pressiona Enter (ou clica no botão).
3. A tela muda para o modo resultado: a pergunta aparece como título e a resposta é escrita **em streaming**.
4. O usuário pode **parar** a geração, fazer **perguntas de acompanhamento** (contexto mantido) ou clicar no logo para **recomeçar**.

## 5. Requisitos funcionais

| ID | Requisito | Prioridade |
|----|-----------|-----------|
| RF-01 | Home com logo, campo de busca e botões de ação no estilo Google. | Must |
| RF-02 | Enviar a pergunta ao backend e exibir a resposta da IA em streaming (token a token). | Must |
| RF-03 | Renderizar a resposta em Markdown (listas, negrito, código). | Must |
| RF-04 | Manter o contexto da conversa para perguntas de acompanhamento durante a sessão. | Must |
| RF-05 | Permitir interromper uma resposta em andamento. | Should |
| RF-06 | "Estou com sorte" dispara uma pergunta de curiosidade pré-definida. | Could |
| RF-07 | Voltar ao início limpando a conversa (clique no logo). | Must |
| RF-08 | Exibir mensagens de erro claras (limite atingido, falha do provedor, erro de rede). | Must |
| RF-09 | Responder em português do Brasil, de forma concisa. | Must |

## 6. Requisitos não funcionais

| ID | Requisito |
|----|-----------|
| RNF-01 | **Segurança:** o token do GitHub existe apenas no backend (`.env` fora do git). Nenhum segredo no repositório público nem no bundle do frontend. |
| RNF-02 | **Controle de custo/tokens:** `max_tokens` por resposta (padrão 800), no máx. 12 mensagens de 2000 caracteres por requisição, rate limit por IP (padrão 10/min), modelo econômico por padrão (`openai/gpt-4.1-mini`). |
| RNF-03 | **Arquitetura:** backend em camadas (domain/services/providers/http/config) e frontend em camadas (app/features/components/lib), com regras verificadas automaticamente. Ver `docs/architecture/`. |
| RNF-04 | **Qualidade:** type check estrito, testes unitários do backend e CI em todo PR. |
| RNF-05 | **Desempenho:** primeiro trecho da resposta exibido assim que o provedor começa a transmitir (sem buffer no servidor). |
| RNF-06 | **Acessibilidade:** HTML semântico, foco visível, uso por teclado. |
| RNF-07 | **Portabilidade:** trocar o provedor de IA exige alterar apenas `providers/` e `server.ts`. |

## 7. Arquitetura (resumo)

```
Navegador (Next.js)  ──POST /api/chat (JSON)──▶  API Fastify  ──HTTPS──▶  GitHub Models
        ▲                                            │
        └────────── SSE: {"delta":"…"} … [DONE] ◀─────┘
```

- **Frontend** `apps/web`: Next.js (App Router) + TypeScript.
- **Backend** `apps/api`: Node.js + Fastify + TypeScript, proxy com streaming SSE.
- **Provedor de IA:** GitHub Models (`models.github.ai`), API compatível com OpenAI, autenticada por PAT com permissão *Models: read*.
- Detalhes e regras: [`architecture/backend.md`](architecture/backend.md), [`architecture/frontend.md`](architecture/frontend.md).

## 8. Decisões e premissas

- O GitHub Copilot não expõe uma API REST pública de chat; usa-se a **GitHub Models API**. Ver [`adr/0001-decisoes-iniciais.md`](adr/0001-decisoes-iniciais.md).
- Sem banco de dados: a conversa vive apenas no estado do navegador e se perde ao recarregar.
- O projeto é público: **chaves nunca são commitadas**; cada pessoa usa seu próprio token.

## 9. Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| Vazamento do token em repositório público | `.env` no `.gitignore`, `.env.example` sem valores, token só no backend, documentação explícita. |
| Consumo excessivo de tokens/cota | Limites de saída, de entrada e rate limit; modelo econômico; free tier do GitHub Models com limites próprios. |
| Rate limit/indisponibilidade do provedor | Erros mapeados para 429/502 com mensagem amigável. |
| Abuso do endpoint público (se hospedado) | Rate limit por IP; recomenda-se não hospedar publicamente com a chave pessoal. |
| Código virar um "monolito" com o tempo | Guardrails de arquitetura automatizados + CI. |

## 10. Critérios de aceite do MVP

- [ ] Com um token válido, perguntar algo na home exibe resposta em streaming.
- [ ] Pergunta de acompanhamento considera a anterior.
- [ ] "Parar" interrompe a resposta; clicar no logo volta à home.
- [ ] Sem token configurado, o backend não sobe e informa o motivo.
- [ ] Excesso de requisições retorna mensagem de limite (429).
- [ ] `npm run check` e `npm run build` passam; CI verde no PR.
- [ ] Nenhum segredo no histórico do repositório.

## 11. Possíveis evoluções

Histórico local de buscas, tema escuro, "sugestões" de perguntas, citação de fontes, troca de modelo pela UI,
deploy com autenticação/limite por usuário.
