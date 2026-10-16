import { afterAll } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../../infrastructure/paths';

process.env.TAMDOMA_TEST_RUN ??= 'bun-test';

const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hooks-spec-'));
const removeSpecRoot = (): void => fs.rmSync(specRoot, { recursive: true, force: true });
// Both preload modes own this root's removal. Under `bun test` exit handlers
// never fire (runner exits natively), so removal must run in afterAll; when
// the preload lands in a plain `bun --preload` process, afterAll throws and
// process.on('exit') does run there, so it removes the root instead.
try {
  afterAll(removeSpecRoot);
} catch {
  process.on('exit', removeSpecRoot);
}
setTestSpecRoot(specRoot);
// Hooks spawned by tests inherit this spec root; git automation must stay inert there.
fs.mkdirSync(path.join(specRoot, 'orchestrator'));
fs.writeFileSync(path.join(specRoot, 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
