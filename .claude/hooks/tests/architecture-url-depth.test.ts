/**
 * architecture-url-depth.test.ts
 *
 * Leaf block-changes criterion 1: the test-audit-deliverable URL Depth rule
 * follows the arch-create-ia kit/contracts.md URL Rule. The audit is
 * model-run, so the checked surface is the rule text itself: it must name
 * non-empty path segments, the limit of 2 and the kept-existing-live-URL
 * exemption, keep severity High, and carry no combo exception, slash count,
 * prefix check or shape check.
 *
 * Pure read: no writes, no network.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, test } from 'bun:test';

const RULES: string = path.resolve(
  import.meta.dir,
  '../../skills/test-audit-deliverable/libraries/rules/architecture.md',
);

function urlDepthBlock(): string[] {
  const lines: string[] = fs.readFileSync(RULES, 'utf8').split('\n');
  const start: number = lines.findIndex((line) => line.trim() === '### URL Depth');
  expect(start, '### URL Depth heading exists').toBeGreaterThan(-1);
  let end: number = lines.findIndex((line, index) => index > start && line.startsWith('### '));
  if (end === -1) end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  if (end === -1) end = lines.length;
  return lines.slice(start, end);
}

describe('criterion 1: URL Depth follows the URL Rule', () => {
  test('the rule counts non-empty path segments at a limit of 2', () => {
    const block: string = urlDepthBlock().join('\n').toLowerCase();
    expect(block).toContain('non-empty path segments');
    expect(block).toContain('at most 2');
  });

  test('the rule exempts routes the IA keeps as existing live URLs', () => {
    const block: string = urlDepthBlock().join('\n').toLowerCase();
    expect(block).toContain('existing live url');
    expect(block).toContain('exempt');
  });

  test('severity stays High', () => {
    expect(urlDepthBlock().some((line) => line.includes('Severity:') && line.includes('High'))).toBe(true);
  });

  test('no combo exception, slash count, prefix check or shape check remains', () => {
    const block: string = urlDepthBlock().join('\n').toLowerCase();
    expect(block).not.toContain('combo');
    expect(block).not.toContain('slash');
    expect(block).not.toContain('prefix');
    expect(block).not.toContain('shape');
  });
});
