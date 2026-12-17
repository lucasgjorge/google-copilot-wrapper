/**
 * Guardrails de arquitetura do frontend. Veja docs/architecture/frontend.md.
 * app -> features -> (components/ui, lib). Tipos e UI nunca sobem de volta.
 */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    {
      name: "lib-is-framework-free",
      severity: "error",
      comment: "lib/ é TypeScript puro: sem React/Next e sem importar camadas de UI.",
      from: { path: "^lib/" },
      to: { path: ["^(app|features|components)/", "node_modules/(react|react-dom|next)/"] },
    },
    {
      name: "ui-is-generic",
      severity: "error",
      comment: "components/ui é genérico: não conhece features, lib nem app.",
      from: { path: "^components/ui/" },
      to: { path: "^(app|features|lib)/" },
    },
    {
      name: "components-no-direct-api",
      severity: "error",
      comment: "Componentes não chamam a API; usam hooks da feature.",
      from: { path: "^(features/[^/]+/components|components)/" },
      to: { path: "^lib/api/" },
    },
    {
      name: "hooks-no-components",
      severity: "error",
      from: { path: "^features/[^/]+/hooks/" },
      to: { path: "^(features/[^/]+/components|components)/" },
    },
    {
      name: "features-isolated",
      severity: "error",
      comment: "Uma feature não importa outra feature.",
      from: { path: "^features/([^/]+)/" },
      to: { path: "^features/([^/]+)/", pathNot: "^features/$1/" },
    },
    {
      name: "app-thin",
      severity: "error",
      comment: "app/ só compõe features e components; não acessa lib/ diretamente.",
      from: { path: "^app/" },
      to: { path: "^lib/" },
    },
    {
      name: "no-features-from-below",
      severity: "error",
      from: { path: "^(components|lib)/" },
      to: { path: "^(app|features)/" },
    },
  ],
  options: {
    tsConfig: { fileName: "tsconfig.json" },
    doNotFollow: { path: "node_modules" },
    exclude: { path: "^(\\.next|node_modules)/" },
  },
};
