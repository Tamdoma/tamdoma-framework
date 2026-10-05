import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect, test } from 'bun:test';
import { prepareAcceptanceFont } from './run-context-acceptance';

test('the fresh-site driver supplies a decodable font', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'acceptance-font-'));
  try {
    prepareAcceptanceFont(root);
    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
      'fc-scan', '--format', '%{family}', path.join(root, 'fonts/acceptance-serif.woff2'),
    ], { stdout: 'pipe', stderr: 'pipe' });
    expect(result.exitCode).toBe(0);
    expect(String(result.stdout).length).toBeGreaterThan(0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
