// Guardrail: somente src/config pode ler process.env.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src", import.meta.url));
const offenders = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (full.endsWith(".ts") && !full.includes(`${sep}config${sep}`)) {
      if (/process\.env/.test(readFileSync(full, "utf8"))) offenders.push(full);
    }
  }
}
walk(root);

if (offenders.length) {
  console.error("process.env só pode ser lido em src/config:\n" + offenders.join("\n"));
  process.exit(1);
}
console.log("OK: process.env restrito a src/config");
