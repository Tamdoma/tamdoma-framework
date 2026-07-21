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

test('skill manifest declares the wired five-input contract', async () => {
  const skill = await readFile('.claude/skills/design-bootstrap-image-slots/SKILL.md', 'utf8');
  for (const key of ['persona_path', 'page_schema_path', 'design_tokens_path', 'geography', 'output_path']) {
    assert.match(skill, new RegExp(`key: ${key}`));
  }
});

test('targeted subroutine specs exist', async () => {
  const svg = await readFile('.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md', 'utf8');
  const manifest = await readFile('.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md', 'utf8');
  assert.match(svg, /Files Touched/);
  assert.match(svg, /06-images\/logo\.svg/);
  assert.match(manifest, /06-images\/image-manifest\.json/);
  assert.match(manifest, /PAGE_SCHEMA_DRIFT/);
});
