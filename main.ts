// STARFALL RUSH — entrypoint: copies game/ and screenshots/ into the
// output directory and writes dossier.json with the kit's library.
// Node standard library only; runs twice and writes the same bytes.
//
// The output directory itself is a mount point in the grader and must
// never be removed or renamed — only the entries inside it are cleared.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const root = new URL('.', import.meta.url).pathname;

function clearInside(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
clearInside(join(outDir, 'game'));
clearInside(join(outDir, 'screenshots'));
if (existsSync(join(outDir, 'dossier.json'))) {
  rmSync(join(outDir, 'dossier.json'), { force: true });
}
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`STARFALL RUSH dossier written: ${dossier.length} bytes`);
