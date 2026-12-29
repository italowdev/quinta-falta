import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "dist-desktop");

const INCLUDE = ["index.html", "styles.css", "js", "assets"];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const entry of INCLUDE) {
  const src = path.join(root, entry);
  const dest = path.join(outDir, entry);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo/pasta obrigatória ausente: ${entry}`);
  }
  fs.cpSync(src, dest, {
    recursive: true,
    filter: (source) => !source.endsWith(`${path.sep}downloads`) && !source.includes(`${path.sep}downloads${path.sep}`)
  });
}

console.log(`[desktop:prepare] Web assets sincronizados em ${outDir}`);
