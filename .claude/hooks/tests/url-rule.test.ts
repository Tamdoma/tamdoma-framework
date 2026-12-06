/**
 * url-rule test
 *
 * criterion 6: replay of the recorded real arch-create-ia national-brand
 * session under fixtures/url-rule-national/, read through the arch-create-ia
 * tree parser. The doc-wording pins of criteria 1-4 and the skipped stale
 * local recording of criterion 5 were deleted under the hook-lane trim.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { parseIaRows, type IaRow } from '../../skills/arch-create-ia/scripts/ia-tree';

const ROOT: string = path.resolve(import.meta.dir, '..', '..');
const NATIONAL_REC: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'url-rule-national');

const segments = (route: string): string[] => route.split(/[?#]/)[0].split('/').filter((part: string): boolean => part !== '');

const routeKey = (route: string): string => '/' + segments(route).join('/');

// Rows nested under rows[index] in the tree: the following rows with a longer tree prefix.
const nestedUnder = (rows: readonly IaRow[], index: number): IaRow[] => {
  const end: number = rows.findIndex((row: IaRow, i: number): boolean => i > index && row.prefix.length <= rows[index].prefix.length);
  return rows.slice(index + 1, end === -1 ? rows.length : end);
};

type Records = { live_urls: string[] };
type Meta = { framework_revision: string; launch_command: string[] };

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');

const recording = (dir: string): { rows: IaRow[]; ia: string } => {
  for (const rel of ['info.md', 'handoff.json', 'meta.json', 'result.json', 'transcript-child.jsonl', 'output/ia.md']) {
    expect(fs.existsSync(path.join(dir, rel)), path.relative(ROOT, path.join(dir, rel)) + ' missing').toBe(true);
  }
  const meta: Meta = JSON.parse(read(path.join(dir, 'meta.json'))) as Meta;
  expect(meta.framework_revision).toMatch(/^[0-9a-f]{40}$/);
  expect(meta.launch_command).toContain('claude-opus-5-5');
  expect(meta.launch_command).toContain('medium');
  const transcript: string = read(path.join(dir, 'transcript-child.jsonl'));
  expect(transcript.includes('## URL Rule'), 'the session did not load the URL Rule').toBe(true);
  expect(transcript.includes('URL Depth Rules'), 'the session loaded the old URL Depth Rules').toBe(false);
  const ia: string = read(path.join(dir, 'output', 'ia.md'));
  return { rows: parseIaRows(ia), ia };
};

// Text from the first line naming decisions up to the next level-2 heading.
describe('criterion 6: recorded arch-create-ia national-brand session', () => {
  test('criterion 6: the recording holds records, handoff, revision, launch command, transcript and IA, and ran on the URL Rule', () => {
    expect(recording(NATIONAL_REC).rows.length).toBeGreaterThan(0);
  });

  test('criterion 6: every route has at most 2 segments', () => {
    const { rows } = recording(NATIONAL_REC);
    expect(rows.filter((row: IaRow): boolean => segments(row.route).length > 2).map((row: IaRow): string => row.route)).toEqual([]);
  });

  test('criterion 6: solutions sit at /solutions/<s> and feature pages at /solutions/<s>-<feature>', () => {
    const { rows } = recording(NATIONAL_REC);
    const solutions: IaRow[] = rows.filter((row: IaRow): boolean => row.type === 'SOLUTION');
    expect(solutions.length, 'no SOLUTION rows').toBeGreaterThan(0);
    expect(solutions.filter((row: IaRow): boolean => !/^\/solutions\/[^/]+$/.test(routeKey(row.route))).map((row: IaRow): string => row.route)).toEqual([]);
    const features: string[] = solutions.flatMap((parent: IaRow): string[] => nestedUnder(rows, rows.indexOf(parent))
      .filter((row: IaRow): boolean => routeKey(row.route).startsWith('/solutions/'))
      .filter((row: IaRow): boolean => !routeKey(row.route).startsWith(routeKey(parent.route) + '-'))
      .map((row: IaRow): string => row.route + ' under ' + parent.route));
    expect(features, 'feature pages not spelled /solutions/<s>-<feature>').toEqual([]);
  });

  test('criterion 6: articles sit at /resources/<slug> or /blog/<slug>', () => {
    const { rows } = recording(NATIONAL_REC);
    const articles: IaRow[] = rows.filter((row: IaRow): boolean => row.type === 'RESOURCE' && segments(row.route)[0] !== 'case-studies');
    expect(articles.length, 'no article rows').toBeGreaterThan(0);
    expect(articles.filter((row: IaRow): boolean => !/^\/(?:resources|blog)\/[^/]+$/.test(routeKey(row.route))).map((row: IaRow): string => row.route)).toEqual([]);
  });
});
