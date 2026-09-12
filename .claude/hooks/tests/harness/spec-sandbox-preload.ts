import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../../infrastructure/paths';

const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hooks-spec-'));
setTestSpecRoot(specRoot);
// Hooks spawned by tests inherit this spec root; git automation must stay inert there.
fs.mkdirSync(path.join(specRoot, 'orchestrator'));
fs.writeFileSync(path.join(specRoot, 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
