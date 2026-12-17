# Guardrails do Frontend (`apps/web`)

Documento **normativo** para `apps/web` (Next.js App Router + React + TypeScript). As regras de dependência são
verificadas por `npm run arch:check -w apps/web` e bloqueiam o PR no CI.

## 1. Princípio central

> Páginas compõem, componentes apresentam, hooks orquestram estado, `lib` fala com o mundo externo.
> Dependências só descem; nunca sobem.

```
app/                 → rotas e layout do Next (finas: só compõem features)
  └─ features/       → pedaços de produto, cada um com seus componentes, hooks e tipos
        ├─ components/  → UI específica da feature (sem fetch)
        └─ hooks/       → estado e casos de uso da feature (usa lib/)
components/ui/       → UI genérica, reutilizável, sem conhecer o produto
lib/                 → TypeScript puro: cliente da API, utilitários (sem React/Next)
```

| Pasta                        | Pode importar                                  | Não pode importar                          |
|------------------------------|------------------------------------------------|--------------------------------------------|
| `app/`                       | `features/`, `components/`                     | `lib/` direto                              |
| `features/<f>/components/`   | `features/<f>/hooks`, `components/ui`, tipos   | `lib/api` (chamar API), outras features    |
| `features/<f>/hooks/`        | `lib/`, React                                  | componentes, outras features               |
| `features/<f>/types.ts`      | `lib/` (re-export de tipos)                    | —                                          |
| `components/ui/`             | React                                          | `app/`, `features/`, `lib/`                |
| `lib/`                       | TypeScript/`fetch`                             | React, Next, `app/`, `features/`, `components/` |

## 2. Responsabilidade de cada pasta

### `app/`
Rotas, `layout.tsx`, metadados e CSS global. `page.tsx` apenas renderiza uma feature
(`<SearchPage />`). Nada de `fetch`, estado complexo ou regra de negócio.

### `features/chat/`
Tudo do produto "buscar e conversar com a IA".
- `components/SearchPage.tsx` — componente-contêiner (`"use client"`): liga o hook às telas.
- `components/HomeScreen.tsx`, `ResultsScreen.tsx` — **apresentacionais**: recebem dados e callbacks por props.
- `hooks/useChat.ts` — estado da conversa (mensagens, loading, erro), envio, cancelamento, reset.
- `types.ts` — tipos públicos da feature.

### `components/ui/`
Peças genéricas (`Logo`, `SearchBox`). Se precisar saber o que é "chat", não pertence aqui.

### `lib/api/`
`chat-client.ts` é o **único** arquivo que faz `fetch` ao backend e interpreta o SSE
(`{"delta"}`, `{"error"}`, `[DONE]`). Mudou o contrato com a API? Muda só aqui + `docs/architecture/backend.md`.

## 3. Boas práticas obrigatórias

1. **Server Components por padrão**; use `"use client"` só onde há estado/efeitos/eventos (contêineres e hooks).
2. **Componentes apresentacionais puros:** dados via props, sem `fetch`, sem `useEffect` de dados.
3. **Uma fonte de verdade para estado remoto:** o hook da feature. Sem estado duplicado entre componentes.
4. **Tratar loading, erro e cancelamento** em toda chamada (`AbortController`). Mostrar mensagem amigável em português.
5. **Nunca colocar segredos no frontend.** Só variáveis `NEXT_PUBLIC_*` públicas (ex.: `NEXT_PUBLIC_API_URL`).
   O token do GitHub existe somente no backend.
6. **Sanitização:** respostas da IA são renderizadas com `react-markdown` (sem `dangerouslySetInnerHTML`).
7. **Acessibilidade:** elementos semânticos (`main`, `header`, `article`, `form`), `aria-label` em controles sem texto,
   foco visível, navegação por teclado, contraste adequado.
8. **TypeScript estrito**, sem `any`; props tipadas com `interface`.
9. **Nomes:** componentes em `PascalCase.tsx`, hooks `useXxx.ts`, utilitários em `camelCase.ts`; um componente por arquivo.
10. **Estilo:** CSS global enxuto em `app/globals.css`; classes semânticas. Evitar estilos inline, exceto valores dinâmicos.
11. **Limites de entrada** espelham o backend (`maxLength` 2000 no campo de busca) para dar feedback rápido, mas o backend é quem decide.
12. **Performance:** não re-renderizar a conversa inteira sem necessidade; manter componentes pequenos; evitar dependências pesadas.

## 4. Como estender (receitas)

**Nova feature (ex.: `history/`):** criar `features/history/{components,hooks}/` e `types.ts`; consumir `lib/` só nos hooks;
compor em `app/<rota>/page.tsx`. Uma feature **não importa outra**; se duas precisam do mesmo código, suba-o para
`components/ui` (visual) ou `lib/` (lógica).

**Novo endpoint:** função nova em `lib/api/`, usada por um hook.

## 5. Como as regras são garantidas

| Mecanismo                          | O que garante                                        |
|------------------------------------|------------------------------------------------------|
| `apps/web/.dependency-cruiser.cjs` | Direção das dependências, features isoladas, sem ciclos |
| `tsc --noEmit` (strict)            | Tipagem                                              |
| `next build`                       | Compilação de produção                               |
| GitHub Actions (`ci.yml`)          | Roda tudo acima em todo PR e push na `main`          |

Rodar localmente: `npm run typecheck -w apps/web && npm run arch:check -w apps/web && npm run build -w apps/web`.

## 6. Checklist de PR (frontend)

- [ ] Arquivos novos estão na pasta certa; nenhuma importação "para cima".
- [ ] `npm run arch:check` e `npm run typecheck` passam.
- [ ] Componente novo é apresentacional (ou justificado como contêiner).
- [ ] Loading, erro e cancelamento tratados.
- [ ] Sem segredo no código; sem `dangerouslySetInnerHTML`.
- [ ] Acessibilidade básica verificada (teclado, labels).
