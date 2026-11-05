/**
 * heading-only-ref leaf, instructions lane: the candidate-binding contract
 * and both composition build subroutines teach the exact heading-only ref
 * form `<source-id>#<slug>@heading` and its use — a heading bound beside
 * its own steps or rows.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect, describe } from 'bun:test';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const SKILL: string = path.join(ROOT, '.claude', 'skills', 'design-create-compositions');

const SURFACES: { name: string; file: string }[] = [
  { name: 'kit/contracts.md', file: path.join(SKILL, 'kit', 'contracts.md') },
  { name: 'page-composition.md', file: path.join(SKILL, 'subroutines', 'build', 'page-composition.md') },
  { name: 'template-composition.md', file: path.join(SKILL, 'subroutines', 'build', 'template-composition.md') },
];

describe('heading-only ref instructions', () => {
  for (const surface of SURFACES) {
    test(`${surface.name} states the @heading form`, () => {
      const text: string = fs.readFileSync(surface.file, 'utf8');
      expect(text.includes('#')).toBe(true);
      expect(/#\S*@heading|#<[^>]*>@heading/.test(text), `${surface.name} lacks a <source>#<slug>@heading example`).toBe(true);
    });
  }

  test('contracts.md ref grammar names the form and its bound-beside-steps use', () => {
    const text: string = fs.readFileSync(SURFACES[0].file, 'utf8');
    expect(text).toContain('@heading');
    expect(/@heading[^\n]*(steps|rows)|(?:steps|rows)[^\n]*@heading/i.test(text)).toBe(true);
  });
});
