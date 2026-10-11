#!/usr/bin/env bun
// seed.ts — copies the U6 declared-surfaces recordings' output/ files into
// this fixture's source dirs and writes provenance.json mapping each seeded
// file to {recording, output_path, sha256}. Refuses (SEED_MISSING_OUTPUT, exit 1)
// when a needed recorded output is absent: nothing under src/seeded/ or
// composition-maps/ may be hand-authored.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// SEED_RECORDINGS_DIR overrides the location when this script runs from a
// copied fixture root outside the repo.
const recordings = process.env['SEED_RECORDINGS_DIR'] ??
  path.resolve(here, '../../../../hooks/tests/fixtures/declared-surfaces/recordings');

interface CopySpec {
  recording: string;
  output_path: string;
  dest: string;
}

const COPIES: CopySpec[] = [
  { recording: 'design-system', output_path: 'output/tokens.yaml', dest: 'src/seeded/tokens.yaml' },
  { recording: 'design-system', output_path: 'output/design-system.md', dest: 'src/seeded/design-system.md' },
  { recording: 'composer', output_path: 'output/custom/home.json', dest: 'composition-maps/custom/home.json' },
  { recording: 'components', output_path: 'output/_component-library.html', dest: 'src/seeded/component-library.html' },
  { recording: 'components', output_path: 'output/_component-map.json', dest: 'src/seeded/component-map.json' },
];

let missing = 0;
for (const spec of COPIES) {
  if (!fs.existsSync(path.join(recordings, spec.recording, spec.output_path))) {
    console.error('SEED_MISSING_OUTPUT: ' + spec.recording + '/' + spec.output_path);
    missing += 1;
  }
}
if (missing > 0) process.exit(1);

const files: Record<string, { recording: string; output_path: string; sha256: string }> = {};
for (const spec of COPIES) {
  const source = path.join(recordings, spec.recording, spec.output_path);
  const dest = path.join(here, spec.dest);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const bytes = fs.readFileSync(source);
  fs.writeFileSync(dest, bytes);
  files[spec.dest] = {
    recording: spec.recording,
    output_path: spec.output_path,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  };
}

const provenance = {
  generated_by: 'seed.ts',
  recordings: path.relative(here, recordings).split(path.sep).join('/'),
  files,
};
fs.writeFileSync(path.join(here, 'provenance.json'), JSON.stringify(provenance, null, 2) + '\n');
console.log('seeded ' + COPIES.length + ' files from ' + path.relative(here, recordings));
