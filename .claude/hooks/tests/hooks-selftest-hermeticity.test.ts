#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

interface SourceMatch {
  file: string;
  line: number;
  source: string;
}

const TEST_ROOT = path.join(process.cwd(), '.claude', 'hooks', 'tests');
const REPO_PATHS_FILE = path.join(process.cwd(), '.claude', 'skills', '_shared', 'libraries', 'repo-paths', 'index.ts');
const SANCTIONED_CONSTRUCTION_PROOFS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['.claude/hooks/tests/fixtures/spec-root-probe.ts', new Set(["path.join(repoRoot(), '.spec'"])],
  ['.claude/hooks/tests/spec-sandbox-paths.test.ts', new Set(["path.join(repoRoot(), '.spec'"])],
  ['.claude/hooks/tests/workspace-paths.test.ts', new Set(["path.join('.spec'"])],
  ['.claude/hooks/tests/validate-handoff-schema.test.ts', new Set(["path.join(repoRoot(), '.spec'"])]
]);
const FILESYSTEM_SPEC_PATTERNS: readonly RegExp[] = [
  /\bfs\.(?:promises\.)?[A-Za-z]\w*\(\s*['"]\/?\.spec(?:[/\\][^'"]*)?['"]/g,
  /\bfs\.(?:promises\.)?[A-Za-z]\w*\(\s*path\.join\(\s*['"]\/?\.spec(?:[/\\][^'"]*)?['"]/g,
  /\bBun\.(?:file|write)\(\s*['"]\/?\.spec(?:[/\\][^'"]*)?['"]/g,
  /\bBun\.(?:file|write)\(\s*path\.join\(\s*['"]\/?\.spec(?:[/\\][^'"]*)?['"]/g,
  /\bpath\.(?:join|resolve)\(\s*['"]\/?\.spec(?:[/\\][^'"]*)?['"]/g,
  /\bpath\.(?:join|resolve)\(\s*(?:process\.cwd\(\)|repoRoot\(\))\s*,\s*['"]\.spec['"]/g,
  /\bresolveInRepo\(\s*['"]\.spec['"]/g,
  /\bprocess\.cwd\(\)\s*\+\s*['"][/\\]\.spec/g,
  /\bpath\.join\(\s*process\.cwd\(\)\s*,\s*\w+\.replace\(/g
];

function tsFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return tsFiles(fullPath);
    }
    return entry.name.endsWith('.ts') ? [fullPath] : [];
  });
}

function matches(filePath: string, pattern: RegExp): SourceMatch[] {
  return fs.readFileSync(filePath, 'utf8').split(/\r?\n/).flatMap((source, index) =>
    pattern.test(source)
      ? [{ file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'), line: index + 1, source: source.trim() }]
      : []
  );
}

function sameFilePath(left: string, right: string): boolean {
  const normalizedLeft = path.resolve(left);
  const normalizedRight = path.resolve(right);
  return process.platform === 'win32'
    ? normalizedLeft.toLowerCase() === normalizedRight.toLowerCase()
    : normalizedLeft === normalizedRight;
}

function filesystemSpecMatches(filePath: string, source: string): SourceMatch[] {
  return FILESYSTEM_SPEC_PATTERNS.flatMap((expression) =>
    Array.from(source.matchAll(expression), (match) => {
      const matchIndex = match.index ?? 0;
      return {
        file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
        line: source.slice(0, matchIndex).split(/\r?\n/).length,
        source: match[0].replace(/\s+/g, ' ').trim()
      };
    })
  );
}

function isSanctionedConstructionProof(match: SourceMatch): boolean {
  return SANCTIONED_CONSTRUCTION_PROOFS.get(match.file)?.has(match.source) === true;
}

test('fixture lane has no direct control-root spec construction', () => {
  const offenders = tsFiles(TEST_ROOT)
    .filter((filePath) => !sameFilePath(filePath, __filename))
    .flatMap((filePath) =>
      filesystemSpecMatches(filePath, fs.readFileSync(filePath, 'utf8'))
    )
    .filter((match) => !isSanctionedConstructionProof(match));
  expect(offenders.length === 0, `live .spec construction found: ${JSON.stringify(offenders)}`).toBe(true);
});

test('hermeticity classifier rejects every filesystem-reaching construction family', () => {
  const redFixtures: readonly { name: string; source: string }[] = [
    { name: 'filesystem API literal', source: "fs.readFileSync('.spec/orchestrator/state.md', 'utf8');" },
    { name: 'filesystem API with joined literal', source: "fs.writeFileSync(path.join('.spec', 'state.md'), content);" },
    { name: 'Bun file literal', source: "Bun.file('.spec/orchestrator/state.md');" },
    { name: 'Bun write literal', source: "Bun.write('.spec/orchestrator/state.md', content);" },
    { name: 'Bun file with joined literal', source: "Bun.file(path.join('.spec', 'state.md'));" },
    { name: 'Bun write with joined literal', source: "Bun.write(path.join('.spec', 'state.md'), content);" },
    { name: 'joined path literal', source: "const statePath = path.join('.spec', 'state.md');" },
    { name: 'resolved path literal', source: "path.resolve('.spec/workspaces/website');" },
    { name: 'repo-root path construction', source: "path.join(repoRoot(), '.spec', 'orchestrator');" },
    { name: 'cwd-root path construction', source: "path.join(process.cwd(), '.spec', 'orchestrator');" },
    { name: 'resolveInRepo construction', source: "resolveInRepo('.spec', 'orchestrator');" },
    { name: 'cwd concatenation', source: "process.cwd() + '/.spec/orchestrator/state.md';" },
    { name: 'cwd plus rewritten path construction', source: "path.join(process.cwd(), handoffPath.replace(/^\\//, ''));" }
  ];
  for (const fixture of redFixtures) {
    const offenders = filesystemSpecMatches(`${fixture.name}.ts`, fixture.source);
    expect(offenders.length > 0, `hermeticity classifier missed ${fixture.name}`).toBe(true);
  }
});

test('hermeticity classifier permits logical handoff data strings', () => {
  const logicalData = `const handoff = {
    inputs: { unit_spec_path: '.spec/workspaces/website/unit-spec.md' },
    output: '/.spec/workspaces/website/deliverables/result.md'
  };`;
  expect(filesystemSpecMatches('logical-handoff-data.ts', logicalData).length === 0, 'logical .spec data strings must remain permitted').toBe(true);
});

test('repo paths owns the only production-default resolveInRepo spec construction', () => {
  const matchesInPaths = matches(REPO_PATHS_FILE, /resolveInRepo\(\s*['"]\.spec['"]\s*\)/);
  expect(matchesInPaths.length === 1 && matchesInPaths[0].source.includes('testRoot ? path.resolve(testRoot)'), `canonical spec resolver drift: ${JSON.stringify(matchesInPaths)}`).toBe(true);
});

test('parity repo-file fixtures use the canonical spec-aware resolver', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.claude/hooks/tests/harness/run-hook.ts'), 'utf8');
  expect(source.includes('const fullPath = resolveRepoPathField(repoRelativePath);'), 'run-hook repo-file fixtures must resolve through the spec-aware path seam').toBe(true);
});

test('explicit child project-root rebinds preserve or deliberately bind sandbox state', () => {
  const offenders: SourceMatch[] = [];
  for (const filePath of tsFiles(TEST_ROOT)) {
    if (sameFilePath(filePath, __filename)) {
      continue;
    }
    const source = fs.readFileSync(filePath, 'utf8');
    const lines = source.split(/\r?\n/);
    for (let index = 0; index < lines.length; index++) {
      if (!lines[index].includes('CLAUDE_PROJECT_DIR:')) {
        continue;
      }
      const window = lines.slice(Math.max(0, index - 4), index + 5).join('\n');
      if (
        !window.includes('...process.env')
        && !window.includes('TAMDOMA_TEST_SPEC_ROOT')
        && !window.includes('...invalidEnvironment')
      ) {
        offenders.push({
          file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
          line: index + 1,
          source: lines[index].trim()
        });
      }
    }
  }
  expect(offenders.length === 0, `child sandbox propagation drift: ${JSON.stringify(offenders)}`).toBe(true);
});

