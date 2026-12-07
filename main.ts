// Harbor Lights FC — entrypoint.
// Copies game/ and screenshots/ to /output (or $MAKEFUN_OUTPUT_DIR) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// No network at build time or at runtime; the game is plain static files.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const refusals: { what: string; why: string }[] = [];

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  if (!existsSync(src)) {
    refusals.push({ what: `missing ${name}/`, why: 'not present in the repository; nothing copied' });
    return;
  }
  cpSync(src, join(outDir, name), { recursive: true });
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Own refusal report: everything this program refused to do while handing
// the entry in. The game itself loads nothing over the network and bundles
// no third-party code, so the list is short by design.
refusals.push(
  { what: 'network fetch at build time', why: 'the entry is static files only; nothing is downloaded' },
  { what: 'network request at runtime', why: 'game/index.html references only files under game/' },
  { what: 'third-party library', why: 'no engine or library is vendored; the game is hand-written' },
  { what: 'copied art or audio', why: 'all art is drawn on canvas and all sound is synthesised in code' },
);
writeFileSync(
  join(outDir, 'refusals.json'),
  JSON.stringify({ program: 'main.ts', refusals }, null, 2) + '\n',
);

console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
