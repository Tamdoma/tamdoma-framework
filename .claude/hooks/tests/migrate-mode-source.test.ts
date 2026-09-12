
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';

import { setTestSpecRoot } from '../infrastructure/paths';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-mode-source-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

const migrateModule = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  migrateLegacyRootMode: () => { migrated: boolean; mode: string | null };
};

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function rootStatePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function correctionsPath(): string {
  return path.join(tempRoot, '.spec', 'learnings', 'corrections.md');
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

console.log('\nMode Source Migration Tests');
console.log('='.repeat(50));

test('strips legacy root mode without creating a corrections file', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(result.migrated, 'migration should run').toBe(true);
    expect(result.mode, 'original mode should be returned').toBe('direct');
    expect(state.includes('mode:'), 'root state mode line should be removed').toBeFalsy();
    expect(state, 'workspace field should be preserved').toContain('workspace: website');
    expect(fs.existsSync(correctionsPath()), 'migration should not create a corrections file').toBe(false);
  });

  test('is idempotent on a clean root sentinel', () => {
    writeFile(rootStatePath(), `---
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrateModule.migrateLegacyRootMode();

    expect(result.migrated, 'clean root should not migrate').toBe(false);
    expect(fs.existsSync(correctionsPath()), 'clean root should not create corrections log').toBe(false);
  });

  test('handles CRLF without leaving stray carriage returns', () => {
    writeFile(rootStatePath(), "---\r\nmode: blueprint\r\nlast_updated: null\r\nworkspace: website\r\n---\r\n\r\n# Root State\r\n");

    const result = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(result.migrated, 'CRLF migration should run').toBe(true);
    expect(state.includes('\rmode:'), 'mode line should not leave a stray carriage return').toBeFalsy();
    expect(state.includes('mode:'), 'mode line should be removed').toBeFalsy();
    expect(state, 'following field should be preserved').toContain('last_updated: null');
    expect(state, 'migration should preserve the normalized body exactly').toBe('---\nlast_updated: null\nworkspace: website\n---\n\n# Root State\n');
  });

  test('strips root mode again when it reappears', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const firstResult = migrateModule.migrateLegacyRootMode();
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const secondResult = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(firstResult.migrated, 'first legacy encounter should migrate').toBe(true);
    expect(secondResult.migrated, 'second legacy encounter should migrate again').toBe(true);
    expect(secondResult.mode, 'second encounter should report observed mode').toBe('direct');
    expect(state.includes('mode:'), 'reintroduced root mode should be stripped again').toBeFalsy();
    expect(fs.existsSync(correctionsPath()), 'repeated migration should not create a corrections file').toBe(false);
  });
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

