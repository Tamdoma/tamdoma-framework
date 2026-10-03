import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('skill scaffold declares required runtime contract', async () => {
  const skill = await readFile('.claude/skills/design-bootstrap-image-slots/SKILL.md', 'utf8');
  assert.match(skill, /name: design-bootstrap-image-slots/);
  assert.match(skill, /workspace: seo/);
  assert.match(skill, /output_scope: workspace/);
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
