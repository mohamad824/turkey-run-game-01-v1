// main.ts — entry build program for turkey-run-game-01-v1 (Node 22 stdlib only).
// Copies game/ and screenshots/ from beside this script into the output
// directory, then writes dossier.json with buildDossier from the vendored
// make.fun game library. All paths derive from this script's own location,
// never from the working directory and never hardcoded. The output
// directory itself is never deleted; only its children are cleared, and
// two runs produce byte-identical output.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function clearChildren(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir).sort()) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(src, dest) {
  cpSync(src, dest, { recursive: true, dereference: false });
}

mkdirSync(outDir, { recursive: true });
clearChildren(outDir);
copyTree(join(here, 'game'), join(outDir, 'game'));
copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('wrote ' + join(outDir, 'dossier.json'));
