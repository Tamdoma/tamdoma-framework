import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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

/**
 * Insert application/ld+json blocks into a scratch static build before
 * write-profile runs. Keys are project-relative paths under dist/ (the
 * approved static output); each block's innerHTML is emitted as its own
 * script element ahead of </head>, in list order.
 */
export function stampJsonLd(projectDir: string, blocks: Readonly<Record<string, string[]>>): void {
  for (const [rel, entries] of Object.entries(blocks)) {
    const file: string = path.join(projectDir, 'dist', ...rel.split('/'));
    const html: string = readFileSync(file, 'utf8');
    const scripts: string = entries.map((block: string): string => '<script type="application/ld+json">' + block + '</script>').join('');
    if (!html.includes('</head>')) throw new Error('stampJsonLd: no </head> in ' + rel);
    writeFileSync(file, html.replace('</head>', scripts + '</head>'));
  }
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
