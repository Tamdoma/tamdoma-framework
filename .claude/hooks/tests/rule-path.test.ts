import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { repoRoot, rootSpecDir } from '../infrastructure/paths';
import { resolveRulePath } from '../infrastructure/enforcement/rule-path';

const project = createTempProjectRoot('rule-path-');

test('dot-spec path resolves under spec root', () => {
  expect(resolveRulePath('.spec/orchestrator/state.md')).toBe(
    path.join(rootSpecDir(), 'orchestrator', 'state.md')
  );
});

test('backslash dot-spec path normalizes to spec root', () => {
  expect(resolveRulePath('.spec\\orchestrator\\state.md')).toBe(
    path.join(rootSpecDir(), 'orchestrator', 'state.md')
  );
});

test('leading-slash path resolves under repo root', () => {
  expect(resolveRulePath('/.temp/x.yaml')).toBe(
    path.join(repoRoot(), '.temp', 'x.yaml')
  );
});

test('relative path resolves under repo root', () => {
  expect(resolveRulePath('relative/dir/file.md')).toBe(
    path.join(repoRoot(), 'relative/dir/file.md')
  );
});

test('absolute path outside repo follows verbatim policy per platform', () => {
  const abs = path.join(os.tmpdir(), 'rule-path-abs', 'f.md');
  if (process.platform === 'win32') {
    expect(resolveRulePath(abs)).toBe(abs);
  } else {
    // On POSIX every absolute path starts with '/', so the verbatim policy
    // routes it through the leading-slash branch. The final passthrough
    // return is only reachable on Windows (drive-absolute).
    expect(resolveRulePath(abs)).toBe(path.join(repoRoot(), abs.slice(1)));
  }
});

afterAll(() => {
  project.cleanup();
});
