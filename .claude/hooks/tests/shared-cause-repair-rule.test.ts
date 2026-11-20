/**
 * shared-cause-repair-rule.test.ts
 *
 * Done-criterion proofs of the shared-cause-repair-rule leaf: both targeted
 * repair subroutines a dev-assemble-batch worker can be handed carry the same
 * shared-cause rule — a finding whose cause sits outside the page file changes
 * nothing and reports the unit failed, naming the outside file, the missing
 * behavior and the line when the evidence shows it — and neither names a
 * remedy lane the worker runs.
 *
 * The boundary is the real buildSlotRender on handoff files written into an
 * os.tmpdir() folder; assertions read the rendered ## Subroutine sections the
 * worker's context receives.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { buildSlotRender, type BuildResult } from '../../skills/_shared/scripts/context-build';

const filesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-cause-repair-rule-'));
afterAll(() => {
  fs.rmSync(filesDir, { recursive: true, force: true });
});

const writeHandoff = (name: string, items: Record<string, unknown>[]): string => {
  const file = path.join(filesDir, name + '.json');
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        $schema: 'handoff-v1',
        id: 'scrr-' + name,
        skill: 'dev-assemble-batch',
        mode: 'direct',
        inputs: {},
        outputs: { log_path: '/.spec/x/log.md' },
        work: { items },
      },
      null,
      2
    ) + '\n'
  );
  return file;
};

const build = (handoff: string): Extract<BuildResult, { status: 'ok' }> => {
  const r = buildSlotRender('meta-batch-slot-1', handoff);
  if (r.status !== 'ok') {
    throw new Error('slot render failed: ' + r.reason);
  }
  return r;
};

// A section ends at the '\n---\n\n## ' boundary before the next header; the
// subroutine file's own frontmatter --- lines sit inside the section.
const section = (text: string, header: string): string => {
  const start = text.indexOf('## Subroutine: ' + header);
  expect(start, 'subroutine section ' + header + ' present').toBeGreaterThanOrEqual(0);
  const rest = text.slice(start);
  const boundary = rest.indexOf('\n---\n\n## ');
  return boundary < 0 ? rest : rest.slice(0, boundary);
};

// Each clause the brief's criterion names, as a phrase the rule paragraph
// must carry; exact wording stays free for the reviewing seat.
const RULE_CLAUSES = [
  'change nothing',
  'failed',
  'shared component',
  'util',
  'layout',
  'approved data',
  'extraction output',
  'checker',
  'the file',
  'missing behavior',
  'the line',
  'the import',
  'finding',
  'data citation',
  'route- or unit-specific branch',
  'prop override',
  'layout swap',
  'not a repair',
] as const;

// The rule paragraph alone; the preexisting step-3 'Change nothing else' line
// and step-2 fix instruction stay outside it.
const RULE_MARKER = 'cause sits outside';

const ruleLines = (s: string): string =>
  s
    .split('\n')
    .filter((l) => l.includes(RULE_MARKER))
    .join('\n');

// Remedy lanes live with the parent and operator, never in worker text; any
// one of these names would send the worker to run a lane it cannot.
const REMEDY_LANES = ['apply-change', 'gate-exits', 'Selected-page rewrite'] as const;

test('both repair subroutines carry the shared-cause rule in the injected context (criterion 1)', () => {
  const sections: Record<string, string> = {};
  for (const [kind, entry] of [
    ['failing_checks', 'targeted/failing-checks'],
    ['rendered_review', 'targeted/rendered-review'],
  ] as const) {
    const r = build(writeHandoff(kind, [{ unit_id: 'u', repair: { kind } }]));
    sections[entry] = section(r.text, entry);
    const rule = ruleLines(sections[entry]);
    expect(rule.length, `${entry} carries a shared-cause paragraph`).toBeGreaterThan(0);
    for (const clause of RULE_CLAUSES) {
      expect(rule.includes(clause), `${entry} rule carries clause: ${clause}`).toBe(true);
    }
    for (const lane of REMEDY_LANES) {
      expect(sections[entry].includes(lane), `${entry} names no remedy lane: ${lane}`).toBe(false);
    }
  }
  expect(
    ruleLines(sections['targeted/failing-checks']).replace(/\s+/g, ' '),
    'the same rule paragraph in both files'
  ).toBe(ruleLines(sections['targeted/rendered-review']).replace(/\s+/g, ' '));
});
