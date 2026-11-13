import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'bun:test';

const repoRoot = process.cwd();
const subroutinePath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'dev-build-astro',
  'subroutines',
  'prep',
  'forms-provision.md'
);

// The `ok: true` branch of Step 3 is the only place a successful run's result
// is consumed; printing instructions must live inside it to apply to success.
const okBranchSection = (subroutine: string): string => {
  const match = subroutine.match(/- `ok: true`[\s\S]*?(?=\n- `)/);
  if (match === null) throw new Error('forms-provision.md Step 3 has no `ok: true` branch bullet');
  return match[0];
};

describe('forms-provision subroutine info printing (criterion 5)', () => {
  test('the ok:true branch of Step 3 prints every info entry with its type and detail', () => {
    const branch = okBranchSection(fs.readFileSync(subroutinePath, 'utf8'));
    expect(branch).toContain('info');
    expect(branch).toMatch(/print/i);
    expect(branch).toMatch(/type/);
    expect(branch).toMatch(/detail/);
    expect(branch).toMatch(/log/i);
  });

  test('the action-needed halt still prints problems and actions verbatim and never mentions info', () => {
    const subroutine = fs.readFileSync(subroutinePath, 'utf8');
    expect(subroutine).toContain('HALT: FORMSPARK_PROVISION_ACTION_NEEDED');
    const halt = subroutine.match(/- `ok: false`[\s\S]*?(?=\n- `|\n## )/);
    if (halt === null) throw new Error('forms-provision.md Step 3 has no `ok: false` branch bullet');
    expect(halt[0]).toContain('problems');
    expect(halt[0]).toContain('actions');
    expect(halt[0]).not.toContain('info');
  });
});
