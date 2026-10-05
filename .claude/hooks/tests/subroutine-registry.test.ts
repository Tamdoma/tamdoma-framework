import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, describe, expect, test } from 'bun:test';

const project = createTempProjectRoot('subroutine-registry-');
const tempRoot = project.root;

const SKILL = 'test-skill';
const SUBROUTINES_DIR = path.join(tempRoot, '.claude', 'skills', SKILL, 'subroutines');
fs.mkdirSync(SUBROUTINES_DIR, { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.claude', 'skills', SKILL, 'SKILL.md'), '---\nname: test-skill\nargument-kind: handoff\nroutes:\n  alpha:\n    - with-inputs\n  beta:\n    - with-outputs\n---\n# stub\n', 'utf8');

function writeFixture(name: string, content: string): void {
  fs.writeFileSync(path.join(SUBROUTINES_DIR, name), content, 'utf8');
}

writeFixture('no-fm.md', '# No frontmatter\n\nBody only.\n');
writeFixture('bad-yaml.md', '---\nfoo: [unclosed\n---\n');
writeFixture('no-inputs.md', '---\ndescription: test\n---\nBody\n');
writeFixture('no-outputs.md', '---\ndescription: test\n---\nBody\n');
writeFixture('with-inputs.md', '---\ninputs:\n  required:\n    - key: foo\n      type: string\n---\nBody\n');
writeFixture('with-outputs.md', '---\noutputs_written:\n  - path: some/path\n    ownership: test\n    description: test entry\n---\nBody\n');
writeFixture('bad-outputs.md', '---\noutputs_written: notanarray\n---\nBody\n');
fs.mkdirSync(path.join(SUBROUTINES_DIR, 'dir-as-file.md'), { recursive: true });

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
resetRepoRootCache();
const skillRegistry = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
skillRegistry.invalidateCache();
const reg = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const fmUtils = require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
  skillRegistry.invalidateCache();
});

function withWarnCaptureString(fn: () => void): string[] {
  const warns: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]): void => {
    warns.push(args.map((a) => String(a)).join(' '));
  };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return warns;
}

function expectedParseError(): string {
  const content = fs.readFileSync(path.join(SUBROUTINES_DIR, 'bad-yaml.md'), 'utf8');
  const parsed = fmUtils.extractFrontmatter(content);
  if (!fmUtils.isFrontmatterError(parsed)) {
    throw new Error('expected frontmatter error for bad-yaml fixture');
  }
  return parsed._error;
}

function expectedReadError(): string {
  try {
    fs.readFileSync(path.join(SUBROUTINES_DIR, 'dir-as-file.md'), 'utf8');
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('expected read throw for dir-as-file fixture');
}

describe('outputs result', () => {
  test('missing file is file-missing', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'does-not-exist');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('file-missing');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'does-not-exist'));
  });

  test('no frontmatter is absent', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'no-fm');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('absent');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'no-fm'));
  });

  test('malformed yaml is frontmatter-unparseable', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'bad-yaml');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('frontmatter-unparseable');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'bad-yaml'));
    if (r.status !== 'frontmatter-unparseable') throw new Error('wrong status');
    expect(r.error).toBe(expectedParseError());
  });

  test('missing field is absent', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'no-outputs');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('absent');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'no-outputs'));
  });

  test('read throw is frontmatter-unparseable', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'dir-as-file');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('frontmatter-unparseable');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'dir-as-file'));
    if (r.status !== 'frontmatter-unparseable') throw new Error('wrong status');
    expect(r.error).toBe(expectedReadError());
  });

  test('non-array outputs is frontmatter-unparseable', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'bad-outputs');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('frontmatter-unparseable');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'bad-outputs'));
    if (r.status !== 'frontmatter-unparseable') throw new Error('wrong status');
    expect(r.error).toBe('outputs_written must be an array');
  });

  test('present passes entries through', () => {
    let result: ReturnType<typeof reg.loadSubroutineOutputsWrittenResult> | null = null;
    const warns = withWarnCaptureString(() => {
      result = reg.loadSubroutineOutputsWrittenResult(SKILL, 'with-outputs');
    });
    expect(warns).toEqual([]);
    if (result === null) throw new Error('no result');
    const r = result as ReturnType<typeof reg.loadSubroutineOutputsWrittenResult>;
    expect(r.status).toBe('present');
    expect(r.path).toBe(reg.resolveSubroutinePath(SKILL, 'with-outputs'));
    if (r.status !== 'present') throw new Error('wrong status');
    expect(r.entries).toEqual([{ path: 'some/path', ownership: 'test', description: 'test entry' }]);
  });
});

describe('inputs loader', () => {
  test('missing file is null no warn', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'does-not-exist');
    });
    expect(out).toBeNull();
    expect(warns).toEqual([]);
  });

  test('no frontmatter is null no warn', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'no-fm');
    });
    expect(out).toBeNull();
    expect(warns).toEqual([]);
  });

  test('malformed yaml warns byte-exact', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'bad-yaml');
    });
    expect(out).toBeNull();
    const want = '[validate-handoff-schema] Could not parse subroutine frontmatter for ' + SKILL + '/bad-yaml: ' + expectedParseError();
    expect(warns).toEqual([want]);
  });

  test('missing field is null no warn', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'no-inputs');
    });
    expect(out).toBeNull();
    expect(warns).toEqual([]);
  });

  test('read throw warns byte-exact', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'dir-as-file');
    });
    expect(out).toBeNull();
    const want = '[validate-handoff-schema] Could not load subroutine inputs for ' + SKILL + '/dir-as-file: ' + expectedReadError();
    expect(warns).toEqual([want]);
  });

  test('present passes inputs through', () => {
    let out: unknown = 'unset';
    const warns = withWarnCaptureString(() => {
      out = reg.loadSubroutineInputs(SKILL, 'with-inputs');
    });
    expect(warns).toEqual([]);
    expect(out).toEqual({ required: [{ key: 'foo', type: 'string' }] });
  });
});

describe('outputs wrapper', () => {
  test('present returns entries', () => {
    expect(reg.loadSubroutineOutputsWritten(SKILL, 'with-outputs')).toEqual([
      { path: 'some/path', ownership: 'test', description: 'test entry' },
    ]);
  });

  test('non-present returns empty', () => {
    expect(reg.loadSubroutineOutputsWritten(SKILL, 'does-not-exist')).toEqual([]);
  });
});

describe('resolveRouteEntries', () => {
  const phase = (route?: string): Parameters<typeof reg.resolveRouteEntries>[1] => ({
    name: 'p',
    skill: SKILL,
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    ...(route === undefined ? {} : { route })
  });

  test('override beats phase route', () => {
    const resolved = reg.resolveRouteEntries(SKILL, phase('alpha'), 'beta');
    expect(resolved.route).toBe('beta');
    expect(resolved.entries).toEqual(['with-outputs']);
  });

  test('phase route resolves when no override', () => {
    const resolved = reg.resolveRouteEntries(SKILL, phase('alpha'));
    expect(resolved.route).toBe('alpha');
    expect(resolved.entries).toEqual(['with-inputs']);
  });

  test('routeless phase resolves null route with empty entries', () => {
    const resolved = reg.resolveRouteEntries(SKILL, phase());
    expect(resolved.route).toBeNull();
    expect(resolved.entries).toEqual([]);
  });

  test('null phase without override resolves null route with empty entries', () => {
    const resolved = reg.resolveRouteEntries(SKILL, null);
    expect(resolved.route).toBeNull();
    expect(resolved.entries).toEqual([]);
  });
});
