import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('skill scaffold declares required runtime contract', async () => {
  const skill = await readFile('.claude/skills/design-bootstrap-image-slots/SKILL.md', 'utf8');
  assert.match(skill, /name: design-bootstrap-image-slots/);
  assert.match(skill, /workspace: seo/);
  assert.match(skill, /output_scope: workspace/);
  assert.match(skill, /disable-model-invocation: true/);
  assert.match(skill, /argument-hint: "\[handoff-json-path\]"/);
  assert.match(skill, /targeted\/regenerate-svg-only/);
  assert.match(skill, /targeted\/regenerate-manifest-only/);
});

test('meta-create-skill handoff uses canonical orchestrator path and selected targets', async () => {
  const raw = await readFile('.spec/orchestrator/handoffs/design-bootstrap-image-slots.json', 'utf8');
  const handoff = JSON.parse(raw);
  assert.equal(handoff.$schema, 'handoff-v1');
  assert.equal(handoff.skill, 'meta-create-skill');
  assert.deepEqual(handoff.inputs.subroutines, [
    'targeted/regenerate-svg-only',
    'targeted/regenerate-manifest-only'
  ]);
  assert.equal(handoff.outputs.deliverable_dir, '.claude/skills/design-bootstrap-image-slots/');
});

test('targeted subroutine specs exist', async () => {
  const svg = await readFile('.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md', 'utf8');
  const manifest = await readFile('.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md', 'utf8');
  assert.match(svg, /Files Touched/);
  assert.match(svg, /06-images\/logo\.svg/);
  assert.match(manifest, /06-images\/image-manifest\.json/);
  assert.match(manifest, /ANATOMY_SCHEMA_DRIFT/);
});
