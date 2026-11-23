import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CHECKOUT_ROOT: string = resolve(import.meta.dir, '../../..');

export function writeLinkedInstallShim(folder: string): void {
  mkdirSync(folder, { recursive: true });
  const script: string = [
    '#!/bin/sh',
    'if [ "$1" = "install" ]; then',
    '  ln -s "' + CHECKOUT_ROOT + '/node_modules" node_modules && exit 0',
    '  exit 1',
    'fi',
    'exec "' + process.execPath + '" "$@"',
    '',
  ].join('\n');
  const file: string = join(folder, 'bun');
  writeFileSync(file, script);
  chmodSync(file, 0o755);
}
