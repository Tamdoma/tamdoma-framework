/**
 * Blueprint Team Record Agreement (ecommerce-team-intake)
 *
 * write-content halts every in-scope prep run with MISSING_BUSINESS_DATA: team
 * when the team record is absent, so a website blueprint that runs
 * write-content must ask for that record at info-gathering. This file is the
 * agreement check between the two copies of that requirement:
 *
 * - The required path is read out of write-content's own instructions
 *   (subroutines/prep/extract-unit-specs.md), never a hand-copied list.
 * - Every shipped blueprint whose frontmatter phases run `skill:
 *   write-content` must list the record in its Phase 0 `/.spec/shared/business/`
 *   tree (ecommerce, local-business, national-brand today).
 * - The ecommerce blueprint's Phase 1 required-information block must name it.
 *
 * The planted-break case copies the local-business blueprint into scratch
 * with the tree's overview line removed and proves the scan reports it.
 */
import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

interface TeamRecordViolation {
  file: string;
  reason: string;
}

const sourceRoot = process.cwd();
const WORKSPACES_ROOT = path.join(sourceRoot, '.claude', 'workspaces');
const EXTRACT_UNIT_SPECS = path.join(
  sourceRoot,
  '.claude',
  'skills',
  'write-content',
  'subroutines',
  'prep',
  'extract-unit-specs.md'
);
const ECOMMERCE_BLUEPRINT = path.join(
  WORKSPACES_ROOT,
  'website',
  'blueprints',
  'ecommerce-website.md'
);

function blueprintSources(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry): string[] => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return blueprintSources(entryPath);
    }
    return entry.name.endsWith('.md') && path.basename(directory) === 'blueprints' ? [entryPath] : [];
  });
}

// The required path lives in write-content's instructions: extract-unit-specs.md
// names `team/overview.md` beside the MISSING_BUSINESS_DATA: team halt.
function requiredTeamRecordPath(): string {
  const specs = fs.readFileSync(EXTRACT_UNIT_SPECS, 'utf8');
  expect(specs).toContain('MISSING_BUSINESS_DATA: team');
  const match = specs.match(/team\/overview\.md/);
  if (!match) {
    throw new Error('extract-unit-specs.md no longer names the team record path');
  }
  return match[0];
}

// A blueprint runs write-content when its frontmatter phases declare
// `skill: write-content` (content-writing-prep / content-writing-finalize).
function runsWriteContent(source: string): boolean {
  const text = fs.readFileSync(source, 'utf8');
  if (!text.startsWith('---')) return false;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return false;
  const frontmatter = text.slice(0, end);
  return /^\s*skill:\s*write-content\s*$/m.test(frontmatter);
}

// The Phase 0 business tree is the fenced block whose first line is
// `/.spec/shared/business/`.
function businessTree(source: string): string | null {
  const lines = fs.readFileSync(source, 'utf8').split('\n');
  for (let i = 0; i + 1 < lines.length; i++) {
    if (lines[i].trim() === '```' && lines[i + 1].trim() === '/.spec/shared/business/') {
      const end = lines.indexOf('```', i + 1);
      return end === -1 ? null : lines.slice(i + 1, end).join('\n');
    }
  }
  return null;
}

// A depth-1 entry is `├── <entry>/` or `└── <entry>` at column 0; the first
// line is the root `/.spec/shared/business/` itself. Children carry at least
// one `│` level before their `──` marker.
function treeLines(tree: string): { depth1: boolean; entry: string | null }[] {
  return tree.split('\n').map((line) => {
    const depth1 = /^[├└]──\s/.test(line);
    const match = line.match(/──\s+(.+?)\s*$/);
    return { depth1, entry: match ? match[1] : null };
  });
}

// The record is listed when its directory exists as a depth-1 tree entry and
// carries the file as a child before the next depth-1 sibling.
function treeListsRecord(tree: string, recordPath: string): boolean {
  const slash = recordPath.indexOf('/');
  const dir = recordPath.slice(0, slash);
  const file = recordPath.slice(slash + 1);
  const lines = treeLines(tree);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].depth1 || lines[i].entry !== `${dir}/`) continue;
    for (let j = i + 1; j < lines.length && !lines[j].depth1; j++) {
      if (lines[j].entry !== null && lines[j].entry!.startsWith(file)) return true;
    }
    return false;
  }
  return false;
}

function teamRecordViolations(workspacesRoot: string, recordPath: string): TeamRecordViolation[] {
  const violations: TeamRecordViolation[] = [];
  for (const source of blueprintSources(workspacesRoot)) {
    if (!runsWriteContent(source)) continue;
    const rel = path.relative(sourceRoot, source).replace(/\\/g, '/');
    const tree = businessTree(source);
    if (tree === null) {
      violations.push({ file: rel, reason: 'no /.spec/shared/business/ tree fence' });
      continue;
    }
    if (!treeListsRecord(tree, recordPath)) {
      violations.push({ file: rel, reason: `${recordPath} not listed in the Phase 0 business tree` });
    }
  }
  return violations;
}

// Phase 1 required information: the `**Required information:**` list ending at
// the next `---` rule or heading.
function requiredInformationBlock(source: string): string {
  const text = fs.readFileSync(source, 'utf8');
  const start = text.indexOf('**Required information:**');
  if (start === -1) return '';
  const rest = text.slice(start);
  const end = rest.search(/\n\s*---\s*\n|\n#{2,3}\s/);
  return end === -1 ? rest : rest.slice(0, end);
}

test('blueprints running write-content list the team record write-content requires', () => {
  const recordPath = requiredTeamRecordPath();
  const violations = teamRecordViolations(WORKSPACES_ROOT, recordPath);
  expect(violations).toEqual([]);
});

test('ecommerce info-gathering asks for the team record write-content requires', () => {
  const recordPath = requiredTeamRecordPath();
  const block = requiredInformationBlock(ECOMMERCE_BLUEPRINT);
  expect(block.length > 0, 'ecommerce blueprint has no Required information block').toBe(true);
  expect(block).toContain(recordPath);
});

test('the team-record check reports a blueprint whose business tree drops the record', () => {
  const recordPath = requiredTeamRecordPath();
  const scratch = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'team-record-planted-'));
  try {
    const dir = path.join(scratch, 'workspaces', 'website', 'blueprints');
    fs.mkdirSync(dir, { recursive: true });
    const intact = fs.readFileSync(
      path.join(WORKSPACES_ROOT, 'website', 'blueprints', 'local-business-website.md'),
      'utf8'
    );
    // Remove the `overview.md` child line that belongs to the `team/` subtree —
    // the tree still has team/, only the record line is gone.
    const lines = intact.split('\n');
    const removed = lines.filter((line, index) => {
      const entry = line.match(/──\s+(.+?)\s*$/)?.[1] ?? null;
      if (entry === null || !entry.startsWith('overview.md') || /^[├└]──/.test(line)) {
        return true;
      }
      const parent = lines
        .slice(0, index)
        .reverse()
        .find((candidate) => /^[├└]──\s/.test(candidate));
      return !(parent !== undefined && /──\s+team\//.test(parent));
    });
    const broken = removed.join('\n');
    expect(broken).not.toBe(intact);
    const brokenTree = (() => {
      const scratchFile = path.join(scratch, 'probe.md');
      fs.writeFileSync(scratchFile, broken);
      return businessTree(scratchFile);
    })();
    expect(brokenTree === null ? false : /──\s+team\//.test(brokenTree)).toBe(true);
    fs.writeFileSync(path.join(dir, 'intact-business.md'), intact);
    fs.writeFileSync(path.join(dir, 'broken-business.md'), broken);
    const violations = teamRecordViolations(path.join(scratch, 'workspaces'), recordPath);
    expect(violations.map((violation) => path.basename(violation.file))).toEqual(['broken-business.md']);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});
