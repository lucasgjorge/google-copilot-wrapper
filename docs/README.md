# Documentação

| Documento | Para que serve |
|-----------|----------------|
| [PRD.md](PRD.md) | O que o app faz, para quem, requisitos, riscos e critérios de aceite. |
| [architecture/backend.md](architecture/backend.md) | Guardrails e boas práticas do backend (`apps/api`): camadas, regras de dependência, checklist. |
| [architecture/frontend.md](architecture/frontend.md) | Guardrails e boas práticas do frontend (`apps/web`). |
| [adr/0001-decisoes-iniciais.md](adr/0001-decisoes-iniciais.md) | Decisões técnicas tomadas e por quê. |

Os documentos de arquitetura são **normativos** e suas regras são verificadas por `npm run arch:check` e pelo CI (`.github/workflows/ci.yml`).
