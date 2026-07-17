import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../../infrastructure/paths';

const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hooks-spec-'));
setTestSpecRoot(specRoot);
