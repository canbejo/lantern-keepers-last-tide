import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const ROOT_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const outGame = join(OUTPUT_DIR, 'game');
  const outShots = join(OUTPUT_DIR, 'screenshots');

  rmSync(outGame, { recursive: true, force: true });
  rmSync(outShots, { recursive: true, force: true });

  cpSync(join(ROOT_DIR, 'game'), outGame, { recursive: true });
  cpSync(join(ROOT_DIR, 'screenshots'), outShots, { recursive: true });

  const dossierBytes = buildDossier(OUTPUT_DIR, CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
} catch (err: unknown) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
}
