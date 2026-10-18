import { existsSync } from 'node:fs';
import { cp, mkdtemp } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const TEST_DIR = path.resolve(HERE, '..');

function assertOutsideGitRepo(dest: string): void {
  let cur: string = dest;
  while (true) {
    if (existsSync(path.join(cur, '.git'))) {
      throw new Error('copyFixture: scratch dir inside git repo: ' + dest);
    }
    const parent: string = path.dirname(cur);
    if (parent === cur) {
      break;
    }
    cur = parent;
  }
}

export async function copyFixture(name: string, scratchRoot: string): Promise<string> {
  const source: string = path.join(TEST_DIR, name);
  if (!existsSync(source)) {
    throw new Error('copyFixture: unknown fixture ' + name);
  }
  const prefix: string = path.join(scratchRoot, name + '-');
  const root: string = await mkdtemp(prefix);
  const dest: string = path.join(root, name);
  await cp(source, dest, {recursive: true});
  assertOutsideGitRepo(dest);
  return dest;
}

export function freePort(): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (address === null || typeof address === 'string') {
        probe.close(() => reject(new Error('freePort: listen(0) returned no port')));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}
