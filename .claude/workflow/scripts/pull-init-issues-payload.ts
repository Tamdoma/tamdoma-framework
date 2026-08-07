#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const syncScript = path.join(os.homedir(), '.claude', 'skills', 'init-issues', 'scripts', 'sync-payload.ts');
if (!fs.existsSync(syncScript)) {
  throw new Error(`Missing payload origin sync script: ${syncScript}`);
}
const repoRoot = path.resolve(__dirname, '../../..');
execFileSync('bun', [syncScript, 'payload-refresh', '--into', repoRoot], { stdio: 'inherit' });
