/**
 * Guardrails de arquitetura do backend. Veja docs/architecture/backend.md.
 * Camadas: domain <- (services, providers, config) <- http <- server (composition root).
 */
const SRC = "^src";
const layer = (name) => `${SRC}/${name}/`;

module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Dependências circulares são proibidas.",
      from: {},
      to: { circular: true },
    },
    {
      name: "domain-is-pure",
      severity: "error",
      comment: "domain não importa nenhuma outra camada nem pacotes npm.",
      from: { path: layer("domain") },
      to: { pathNot: layer("domain"), dependencyTypesNot: ["core"] },
    },
    {
      name: "services-only-domain",
      severity: "error",
      comment: "services dependem só de domain (nada de Fastify, zod, providers ou config).",
      from: { path: layer("services"), pathNot: "\\.test\\.ts$" },
      to: { pathNot: [layer("domain"), layer("services")], dependencyTypesNot: ["core"] },
    },
    {
      name: "providers-only-domain",
      severity: "error",
      comment: "providers implementam portas do domain; não conhecem http, services ou config.",
      from: { path: layer("providers"), pathNot: "\\.test\\.ts$" },
      to: { pathNot: [layer("domain"), layer("providers")], dependencyTypesNot: ["core"] },
    },
    {
      name: "config-isolated",
      severity: "error",
      comment: "config só depende de zod.",
      from: { path: layer("config") },
      to: { path: SRC + "/", pathNot: layer("config") },
    },
    {
      name: "http-no-providers-no-config",
      severity: "error",
      comment: "http não conhece providers nem config; recebe tudo por injeção.",
      from: { path: layer("http"), pathNot: "\\.test\\.ts$" },
      to: { path: [layer("providers"), layer("config")] },
    },
    {
      name: "only-server-wires",
      severity: "error",
      comment: "Somente server.ts (composition root) importa providers e config.",
      from: { path: layer("(http|services|domain)"), pathNot: "\\.test\\.ts$" },
      to: { path: [layer("providers"), layer("config")] },
    },
    {
      name: "nobody-imports-server",
      severity: "error",
      from: {},
      to: { path: `${SRC}/server\\.ts$` },
    },
  ],
  options: {
    tsConfig: { fileName: "tsconfig.json" },
    doNotFollow: { path: "node_modules" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
  },
};
