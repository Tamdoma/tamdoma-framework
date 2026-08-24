import { runExecFileSync } from './child-process';

export function readFixerGit(cwd: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 10_000 }).trim();
}

export function readFixerHerdrSnapshot(binaryPath: string, cwd: string): string {
  return runExecFileSync(binaryPath, ['api', 'snapshot'], { cwd, encoding: 'utf8', timeout: 10_000 });
}
