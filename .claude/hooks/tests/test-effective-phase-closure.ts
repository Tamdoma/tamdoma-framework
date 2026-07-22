#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

function productionTypeScriptFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'tests' ? [] : productionTypeScriptFiles(fullPath);
    }
    return entry.isFile() && entry.name.endsWith('.ts') ? [fullPath] : [];
  });
}

function hasRawFrontmatterPhaseRead(source: string): boolean {
  const assignments = source.matchAll(
    /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=[^;]*\bextractFrontmatter\s*\(/gs
  );
  for (const assignment of assignments) {
    const identifier = assignment[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phaseRead = new RegExp(`\\b${identifier}\\s*(?:\\.\\s*phases\\b|\\[['"]phases['"]\\])`);
    if (phaseRead.test(source.slice(assignment.index + assignment[0].length))) {
      return true;
    }
  }
  return /extractFrontmatter\s*\([^;]{0,500}\)\s*\.\s*phases\b/s.test(source);
}

test('runtime phase reasoning has no file-only phase consumers', () => {
  const hooksRoot = path.join(process.cwd(), '.claude', 'hooks');
  const violations = productionTypeScriptFiles(hooksRoot).flatMap((filePath) => {
    const normalizedPath = filePath.replace(/\\/g, '/');
    const source = fs.readFileSync(filePath, 'utf8');
    const approvedOwner = normalizedPath.endsWith('/infrastructure/phase-actor.ts');
    const parserUse = source.includes('parseBlueprintPhases(') && !approvedOwner;
    const rawFrontmatterPhases = hasRawFrontmatterPhaseRead(source) && !approvedOwner;
    return parserUse || rawFrontmatterPhases ? [normalizedPath] : [];
  });
  assert(violations.length === 0, `file-only runtime phase consumers: ${violations.join(', ')}`);
});

test('closure detector catches the prior indirect raw-frontmatter phase read', () => {
  const legacySource = `
    const blueprint = extractFrontmatter(blueprintSource.content);
    if (!blueprint || !Array.isArray(blueprint.phases)) return;
    const phases = blueprint['phases'];
  `;
  assert(hasRawFrontmatterPhaseRead(legacySource), 'legacy extract-then-read phase path must be rejected');
});

test('posttool mutation reuses one resolved workspace-state snapshot', () => {
  const posttoolRoot = path.join(process.cwd(), '.claude', 'hooks', 'posttool');
  const core = fs.readFileSync(path.join(posttoolRoot, 'posttool-core.ts'), 'utf8');
  const task = fs.readFileSync(path.join(posttoolRoot, 'posttool-agent.ts'), 'utf8');
  const skill = fs.readFileSync(path.join(posttoolRoot, 'posttool-skill.ts'), 'utf8');
  assert(core.includes('advancePhaseFromSnapshot(ctx.phaseSnapshot, progression.phases, ctx.phaseStateContent)'), 'progression must advance from its supplied snapshot and array');
  assert(!core.includes('advancePhase()'), 'progression must not re-read state through public advancePhase');
  assert((task.match(/readEffectivePhaseSnapshot\(\)/g) ?? []).length === 1, 'Agent completion must resolve one state snapshot');
  assert((skill.match(/readEffectivePhaseSnapshot\(\)/g) ?? []).length === 1, 'Skill completion must resolve one state snapshot');
});

finish();
