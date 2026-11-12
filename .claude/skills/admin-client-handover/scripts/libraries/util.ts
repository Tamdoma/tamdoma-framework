import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface CmdResult {
  status: number;
  stdout: string;
  stderr: string;
}

export const run = (
  cmd: string,
  args: readonly string[],
  opts: { cwd?: string; input?: string; env?: Record<string, string> } = {},
): CmdResult => {
  const res = spawnSync(cmd, [...args], {
    cwd: opts.cwd,
    input: opts.input,
    env: opts.env === undefined ? process.env : { ...process.env, ...opts.env },
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: (res.stderr ?? '') + (res.error === undefined ? '' : ' ' + res.error.message),
  };
};

// Declaration form (not arrow): tsc treats calls to declaration-form
// never-functions as terminating for control-flow narrowing.
export function fail(message: string): never {
  process.stderr.write(message + '\n');
  process.exit(1);
}

// Preview stop conditions and apply/write precondition failures.
export function stop(reason: string): never {
  const line = 'stop ' + reason;
  process.stdout.write(line + '\n');
  process.stderr.write(line + '\n');
  process.exit(1);
}

export const out = (line: string): void => {
  process.stdout.write(line + '\n');
};

export const mkdirp = (dir: string): void => {
  fs.mkdirSync(dir, { recursive: true });
};

export const rmrf = (target: string): void => {
  fs.rmSync(target, { recursive: true, force: true });
};

// Relative file paths (posix separators) under root, sorted.
export const walkFiles = (root: string): string[] => {
  const found: string[] = [];
  const visit = (dir: string, rel: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const relPath = rel === '' ? entry.name : rel + '/' + entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(full, relPath);
      } else {
        found.push(relPath);
      }
    }
  };
  if (fs.existsSync(root)) visit(root, '');
  return found;
};

// Recursive copy; keep(rel, isDir) excludes entries when it returns false.
// Symlinks are recreated as symlinks.
export const copyTree = (src: string, dst: string, keep?: (rel: string, isDir: boolean) => boolean): void => {
  const visit = (srcDir: string, rel: string): void => {
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
      const relPath = rel === '' ? entry.name : rel + '/' + entry.name;
      const full = path.join(srcDir, entry.name);
      if (entry.isDirectory()) {
        if (keep !== undefined && !keep(relPath, true)) continue;
        visit(full, relPath);
        continue;
      }
      if (keep !== undefined && !keep(relPath, false)) continue;
      if (entry.isSymbolicLink() || fs.lstatSync(full).isSymbolicLink()) continue;
      const target = path.join(dst, relPath);
      mkdirp(path.dirname(target));
      fs.copyFileSync(full, target);
    }
  };
  if (fs.existsSync(src)) visit(src, '');
};

export const tempRoot = (repo: string): string => {
  const dir = path.join(repo, '.temp');
  if (!fs.existsSync(dir)) {
    mkdirp(dir);
    fs.writeFileSync(path.join(dir, '.gitignore'), '*\n');
  }
  return dir;
};

export const runRoot = (repo: string): string => path.join(tempRoot(repo), 'client-handover', 'run');
export const packageRoot = (repo: string): string => path.join(tempRoot(repo), 'client-handover');

export const repoRootOf = (): string => path.resolve(import.meta.dir, '..', '..', '..', '..', '..');

export const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
export const writeJson = (file: string, value: unknown): void => {
  mkdirp(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
};

export const isProbablyText = (bytes: Buffer): boolean => !bytes.includes(0);
