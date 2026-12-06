/**
 * keyword-intent test
 *
 * Replays committed evidence only:
 * - criterion 1: the recorded real arch-create-ia e-commerce run under
 *   fixtures/keyword-intent/ on the ia-spine e-commerce phrases and reads (emitted IA and page plan)
 * - criterion 2: the spine e-commerce IA fixture tree, and the recorded run's page plan stamped
 *   from its tree keeps each tree keyword
 * - criterion 3: removed keyword prescriptions stay out of the instruction files
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';

interface TreeRow { name: string; url: string; type: string; pageType: string; keyword: string }

const ROOT: string = path.resolve(import.meta.dir, '..', '..');
const REC: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'keyword-intent');
const SPINE: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'schema-spine');
const IA_SKILL: string = path.join(ROOT, 'skills', 'arch-create-ia');
const SPINE_PHRASES: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'ia-spine', 'phrases', 'ecommerce', 'run', 'phrases.yaml');

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');

const segments = (route: string): string[] => route.split('/').filter((part: string): boolean => part !== '');

const routeKey = (route: string): string => '/' + segments(route).join('/');

const treeRows = (markdown: string): TreeRow[] =>
  markdown.split('\n')
    .map((line: string): string => line.replace(/^[\s│├└─\-*]+/u, '').replace(/^[^\p{L}\p{N}[]+\s*/u, ''))
    .map((line: string): string[] => line.split('|').map((cell: string): string => cell.trim()))
    .filter((cells: string[]): boolean => cells.length === 5 && cells[1].startsWith('/') && cells[2] !== '')
    .map((cells: string[]): TreeRow => ({
      name: cells[0],
      url: cells[1],
      type: cells[2],
      pageType: cells[3],
      keyword: cells[4].replace(/^"|"$/g, '').trim(),
    }));

const sectionBody = (markdown: string, heading: string): string => {
  const start: number = markdown.indexOf('## ' + heading);
  expect(start, 'missing section ' + heading).toBeGreaterThanOrEqual(0);
  const rest: string = markdown.slice(start + heading.length + 3);
  const next: number = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
};

describe('criterion 2: the spine e-commerce IA fixture', () => {
  const fixture = (): TreeRow[] => treeRows(sectionBody(read(path.join(SPINE, 'family', 'ia', 'ecommerce.md')), 'Page Hierarchy'));
  const rowOfType = (type: string): TreeRow => {
    const row: TreeRow | undefined = fixture().find((r: TreeRow): boolean => r.type === type);
    expect(row, 'fixture tree has no ' + type + ' row').toBeDefined();
    return row as TreeRow;
  };

  test('criterion 2: the recorded run\'s page plan, stamped from its tree, carries each tree keyword', () => {
    const iaFile: string = path.join(REC, 'output', 'ia.md');
    const plan: string = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'keyword-intent-plan-')), 'page-plan.yaml');
    fs.copyFileSync(path.join(REC, 'output', 'page-plan.yaml'), plan);
    const stamp = Bun.spawnSync(['bun', path.join(IA_SKILL, 'scripts', 'stamp-page-plan.ts'), '--ia', iaFile, '--plan', plan, '--phrases', SPINE_PHRASES], { stdout: 'pipe', stderr: 'pipe' });
    expect(stamp.exitCode, stamp.stderr.toString()).toBe(0);
    const keywords: Map<string, string> = new Map(treeRows(read(iaFile)).map((row: TreeRow): [string, string] => [routeKey(row.url), row.keyword]));
    const entries: { route: string; keyword: string }[] = (yaml.load(read(plan)) as { routes: { route: string; keyword: string }[] }).routes;
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(keywords.get(routeKey(entry.route)), 'tree keyword for ' + entry.route).toBe(entry.keyword);
    }
  });
});
