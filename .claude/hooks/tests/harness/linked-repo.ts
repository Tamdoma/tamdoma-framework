import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';

export interface LinkedRepo {
  readonly root: string;
  cleanup(): void;
}

export interface LinkedRepoOptions {
  // Defaults to the checkout this helper lives in.
  readonly source?: string;
  // Trees materialized as real directories whose entries are symlinks to the
  // source, so a consumer commit archives links, not the checkout's bytes.
  readonly dirs?: readonly string[];
  // Entries materialized as one symlink (node_modules and friends).
  readonly links?: readonly string[];
  // Prefixes inside dirs whose directory is real while its children stay
  // links: writes into it create real entries, and rmSync on a linked child
  // removes the link, never the source file.
  readonly realDirs?: readonly string[];
  // Files copied with content so in-place rewrites never reach the source.
  readonly realFiles?: readonly string[];
  // git add -A + commit: indexes symlink entries only, never whole-tree bytes.
  readonly commit?: boolean;
}

const SECRET = (name: string): boolean => name === '.env' || name.startsWith('.env.');

/**
 * A git repo in a fresh os.tmpdir() root whose declared trees are real
 * directories of symlinks to the checkout. Spawned CLIs read the live source
 * through the links; writes land only on realFiles copies or inside realDirs.
 * cleanup() removes the whole root; register it per test or in afterAll.
 */
export function createLinkedRepo(prefix: string, opts: LinkedRepoOptions): LinkedRepo {
  const source = path.resolve(opts.source ?? path.resolve(__dirname, '..', '..', '..', '..'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));

  const realDirs = new Set((opts.realDirs ?? []).map((p) => p.replace(/\/+$/, '')));
  const realFiles = new Set(opts.realFiles ?? []);
  // A directory is real when declared, or when it is an ancestor of a declared
  // real dir or file so the real leaf has somewhere real to live.
  const dirIsReal = (rel: string): boolean => {
    for (const p of realDirs) if (rel === p || p.startsWith(rel + '/')) return true;
    for (const f of realFiles) if (f.startsWith(rel + '/')) return true;
    return false;
  };

  const materialize = (srcAbs: string, dstAbs: string, rel: string, forceReal: boolean): void => {
    const st = fs.lstatSync(srcAbs);
    if (st.isDirectory()) {
      if (forceReal || dirIsReal(rel)) {
        fs.mkdirSync(dstAbs, { recursive: true });
        for (const child of fs.readdirSync(srcAbs)) {
          if (SECRET(child)) continue;
          materialize(path.join(srcAbs, child), path.join(dstAbs, child), rel + '/' + child, false);
        }
        return;
      }
      fs.symlinkSync(srcAbs, dstAbs, 'dir');
      return;
    }
    if (realFiles.has(rel)) {
      fs.copyFileSync(srcAbs, dstAbs);
      return;
    }
    fs.symlinkSync(srcAbs, dstAbs);
  };

  for (const rel of opts.dirs ?? []) {
    const srcAbs = path.join(source, rel);
    if (!fs.statSync(srcAbs).isDirectory()) throw new Error('createLinkedRepo: ' + rel + ' is not a directory in ' + source);
    materialize(srcAbs, path.join(root, rel), rel, true);
  }
  for (const rel of opts.links ?? []) {
    fs.symlinkSync(path.join(source, rel), path.join(root, rel), 'dir');
  }
  for (const rel of opts.realFiles ?? []) {
    if (rel.includes('/')) continue; // inside a dirs tree, handled above
    fs.copyFileSync(path.join(source, rel), path.join(root, rel));
  }

  execFileSync('git', ['init', '-q'], { cwd: root });
  if (opts.commit) {
    execFileSync('git', ['add', '-A'], { cwd: root });
    execFileSync('git', ['-c', 'user.name=Linked Fixture', '-c', 'user.email=linked@example.invalid', 'commit', '-qm', 'fixture'], { cwd: root });
  }

  let completed = false;
  return Object.freeze({
    root,
    cleanup(): void {
      if (completed) return;
      fs.rmSync(root, { recursive: true, force: true });
      completed = true;
    }
  });
}
