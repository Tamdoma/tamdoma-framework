import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { gateRunStoreDir } from './gate-memo';

export function backupGateCertificates(root: string, store: string): string {
  if (!fs.lstatSync(store).isFile()) throw new Error(`Certificate output is not a regular file: ${store}`);
  const bytes: Buffer = fs.readFileSync(store);
  const digest: string = createHash('sha256').update(bytes).digest('hex');
  const backup: string = path.join(gateRunStoreDir(root), 'certificate-sync', `${digest}.jsonl`);
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.writeFileSync(backup, bytes);
  return backup;
}
