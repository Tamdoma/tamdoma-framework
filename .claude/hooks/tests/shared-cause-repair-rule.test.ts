/**
 * shared-cause-repair-rule.test.ts
 *
 * Done-criterion proofs of the shared-cause-repair-rule leaf: each targeted
 * repair kind a dev-assemble-batch worker can be handed selects its mapped
 * subroutine, so the shared-cause rule reaches the worker's context. The
 * rule's instruction content is judged on the diff by the reviewing seat;
 * this file holds mechanical dispatch coverage only.
 *
 * The boundary is the real buildSlotRender on handoff files written into an
 * os.tmpdir() folder; assertions name the rendered ## Subroutine section
 * headers and the subroutine file's own frontmatter name.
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

// Criterion 1's mechanical half: each repair kind dispatches its mapped
// subroutine file, identified by the frontmatter name the file declares.
test('each repair kind selects its mapped subroutine in the injected context (criterion 1 dispatch)', () => {
  for (const [kind, entry, name] of [
    ['failing_checks', 'targeted/failing-checks', 'failing-checks'],
    ['rendered_review', 'targeted/rendered-review', 'rendered-review'],
  ] as const) {
    const r = build(writeHandoff(kind, [{ unit_id: 'u', repair: { kind } }]));
    const s = section(r.text, entry);
    expect(s.includes(`name: ${name}`), `${entry} section carries the ${name} file`).toBe(true);
  }
});
