/**
 * url-rule test
 *
 * - criteria 1-4: the URL Rule home in arch-create-ia kit/contracts.md and the
 *   owned instruction files that point to it
 * - criteria 5-6: replay of the recorded real arch-create-ia local (default
 *   route) and national-brand sessions under fixtures/url-rule-local/ and
 *   fixtures/url-rule-national/, read through the arch-create-ia tree parser;
 *   has_child_pages comes from map-unit-types over the tree's stamped page plan
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { readStampedPlan } from '../../skills/arch-create-ia/scripts/ia-plan';
import { parseIaRows, type IaRow } from '../../skills/arch-create-ia/scripts/ia-tree';
import { mapEntries, type MappedPage } from '../../skills/write-content/scripts/map-unit-types';
import { writeStampedPlan } from './harness/stamped-plan';

const ROOT: string = path.resolve(import.meta.dir, '..', '..');
const IA_SKILL: string = path.join(ROOT, 'skills', 'arch-create-ia');
const CONTRACTS: string = path.join(IA_SKILL, 'kit', 'contracts.md');
const SITE_GUIDE: string = path.join(ROOT, 'skills', 'test-audit-technical-seo', 'libraries', 'site-architecture-guide.md');
const OWNED_FILES: readonly string[] = [
  path.join(ROOT, 'workspaces', 'website', 'blueprints', 'national-brand-website.md'),
  path.join(ROOT, 'workspaces', 'website', 'blueprints', 'ecommerce-website.md'),
  path.join(ROOT, 'skills', '_shared', 'libraries', 'r1-r7-execution-method.md'),
  SITE_GUIDE,
];
const LOCAL_REC: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'url-rule-local');
const NATIONAL_REC: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'url-rule-national');

type Form = { name: string; pattern: RegExp };

const FORMS: readonly Form[] = [
  { name: 'max_depth', pattern: /max_depth/ },
  { name: 'N-level URL note', pattern: /\b\d+(?:\s*[-–]\s*\d+)?[- ]levels?\s+URLs?\b/i },
  { name: 'URL depth cap', pattern: /\bURLs?\b[^;.\n]{0,40}?\b\d+(?:\s*[-–]\s*\d+)?\s*(?:levels?|segments?)\b/i },
  { name: 'route with a level count', pattern: /`\/[^`]*`[^\n]{0,12}\(\d+\s*levels?\b/i },
  { name: 'combo depth exception', pattern: /\b(?:combo|exception)\b[^\n]{0,30}\b\d+\s*levels?\b/i },
  { name: 'main service route under /services/', pattern: /(?<=^|[\s`|("'])\/services\/[^\s/`|)"'*,]+/i },
  { name: 'nested shop or products product URL', pattern: /\/shop\/\[category\]\/\[product\]|\/shop\/\[dept\]\/\[cat\]\/\[product\]|\/products\/\[category\]\/\[product\]/ },
  { name: 'Hybrid or Hierarchical product URL strategy row', pattern: /^\s*\|\s*\**(?:Hybrid|Hierarchical)\**\s*\|/i },
  { name: 'flat or hierarchical product URL choice', pattern: /\bflat\b\s*(?:\/|or|vs\.?|over)\s*(?:deep\s+)?hierarchical\b/i },
  { name: 'IA Depth or URL hierarchy level count', pattern: /\b(?:IA depth|URL hierarchy)\b[^\n]*?\b\d+(?:\s*[-–]\s*\d+)?\s*levels?\b/i },
  // kit/contracts.md URL Rule exception: a geo page at /locations/<location-slug>/<area-slug>/ has 3 levels.
  { name: 'route with 3 or more segments', pattern: /(?<=^|[\s`|("'])(?!\/locations(?:\/[A-Za-z0-9[\]{}<>_%-][^\s/`|)"'*,]*){2}\/?(?=[\s`|)"'*,.:;]|$))(?:\/[A-Za-z0-9[\]{}<>_%-][^\s/`|)"'*,]*){3,}/ },
];

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');

const filesUnder = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry: fs.Dirent): string[] =>
    entry.isDirectory() ? filesUnder(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);

const scannedFiles = (): string[] => [
  ...filesUnder(IA_SKILL).filter((file: string): boolean => file.endsWith('.md') && file !== CONTRACTS),
  ...OWNED_FILES,
];

const sectionBody = (markdown: string, heading: string): string => {
  const start: number = markdown.indexOf('\n## ' + heading + '\n');
  expect(start, 'missing section ' + heading).toBeGreaterThanOrEqual(0);
  const rest: string = markdown.slice(start + heading.length + 5);
  const next: number = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
};

const fencedBlocks = (markdown: string): string[] =>
  [...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match: RegExpMatchArray): string => match[1]);

const segments = (route: string): string[] => route.split(/[?#]/)[0].split('/').filter((part: string): boolean => part !== '');

const routeKey = (route: string): string => '/' + segments(route).join('/');

// Rows nested under rows[index] in the tree: the following rows with a longer tree prefix.
const nestedUnder = (rows: readonly IaRow[], index: number): IaRow[] => {
  const end: number = rows.findIndex((row: IaRow, i: number): boolean => i > index && row.prefix.length <= rows[index].prefix.length);
  return rows.slice(index + 1, end === -1 ? rows.length : end);
};

// The worked examples are bare fenced trees; the parser reads rows under a ## Page Hierarchy heading.
const treeOf = (block: string): string => '## Page Hierarchy\n\n' + block;

// has_child_pages of a route, mapped from the stamped page plan of an IA tree.
const hasChildPages = (iaText: string, route: string): boolean | null => {
  const plan: string = writeStampedPlan(iaText, path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'url-rule-plan-')), 'page-plan.yaml'));
  const page: MappedPage | undefined = mapEntries(readStampedPlan(plan), 'LOCAL', false).find((entry: MappedPage): boolean => routeKey(entry.route) === route);
  expect(page, 'no mapped ' + route).toBeDefined();
  return (page as MappedPage).has_child_pages;
};

const hubIndex = (rows: readonly IaRow[], route: string): number => {
  const index: number = rows.findIndex((row: IaRow): boolean => routeKey(row.route) === route);
  expect(index, 'no ' + route + ' row').toBeGreaterThanOrEqual(0);
  return index;
};

describe('criterion 1: one URL Rule section in kit/contracts.md', () => {
  test('criterion 1: contracts.md holds one URL Rule heading, no URL Depth Rules heading and no N-level URL note', () => {
    const md: string = read(CONTRACTS);
    expect(md.match(/^## URL Rule$/gm), 'URL Rule headings').toHaveLength(1);
    expect(md.includes('URL Depth Rules'), 'URL Depth Rules still present').toBe(false);
    expect(md.match(/\d+-level URL/gi), 'N-level URL notes').toBeNull();
  });

  test('criterion 1: the URL Rule names the kept prefixes and the out-of-scope routes', () => {
    const body: string = sectionBody(read(CONTRACTS), 'URL Rule');
    for (const prefix of ['/locations/', '/service-areas/', '/solutions/', '/industries/', '/resources/', '/blog/', '/products/', '/shop/', '/collections/', '/brands/', '/guides/', '/compare/']) {
      expect(body.includes(prefix), 'URL Rule does not name ' + prefix).toBe(true);
    }
    for (const word of [/satellite/i, /landing/i]) {
      expect(word.test(body), 'URL Rule does not name the ' + word.source + ' exclusion').toBe(true);
    }
  });

  test('criterion 1: the local worked example nests root service rows under the /services hub row', () => {
    const blocks: string[] = fencedBlocks(sectionBody(read(CONTRACTS), 'URL Rule'))
      .filter((block: string): boolean => parseIaRows(treeOf(block)).some((row: IaRow): boolean => routeKey(row.route) === '/services'));
    expect(blocks, 'worked examples with a /services hub row').toHaveLength(1);
    const rows: IaRow[] = parseIaRows(treeOf(blocks[0]));
    expect(hasChildPages(treeOf(blocks[0]), '/services'), '/services has_child_pages').toBe(true);
    const hub: number = hubIndex(rows, '/services');
    const nested: IaRow[] = nestedUnder(rows, hub);
    expect(nested.some((row: IaRow): boolean => row.type === 'SERVICE' && segments(row.route).length === 1), 'no root SERVICE row nested under /services').toBe(true);
    expect(nested.filter((row: IaRow): boolean => row.type === 'SERVICE').every((row: IaRow): boolean => segments(row.route).length === 1), 'SERVICE rows under the hub are not at root').toBe(true);
  });
});

describe('criterion 2: owned files outside contracts.md keep no old URL depth or pattern form', () => {
  for (const form of FORMS) {
    test('criterion 2: no ' + form.name, () => {
      const hits: string[] = scannedFiles().flatMap((file: string): string[] => read(file).split('\n')
        .map((line: string, i: number): string => path.relative(ROOT, file) + ':' + (i + 1) + ': ' + line.trim())
        .filter((entry: string): boolean => form.pattern.test(entry.slice(entry.indexOf(': ') + 2))));
      expect(hits).toEqual([]);
    });
  }
});

describe('criterion 3: site-architecture-guide example URLs', () => {
  test('criterion 3: the guide points to the URL Rule and keeps its Site Depth rows and click-depth list labels', () => {
    const md: string = read(SITE_GUIDE);
    expect(md.includes('URL Rule'), 'no URL Rule pointer').toBe(true);
    for (const row of [
      '| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |',
      '| No excessively deep pages | Identify 5+ level pages | Check route depth | Low |',
      '| Flat structure for key content | Verify service/product pages | Check content routes | Medium |',
    ]) {
      expect(md.includes(row), 'Site Depth row changed: ' + row).toBe(true);
    }
    const levels: string[] = sectionBody(md, 'Checklist').split('\n').filter((line: string): boolean => /^- Level \d/.test(line))
      .map((line: string): string => line.replace(/:.*/, ''));
    expect(levels).toEqual(['- Level 1', '- Level 2', '- Level 3', '- Level 4', '- Level 5+']);
  });
});

describe('criterion 4: uniqueness text says what the agent does', () => {
  test('criterion 4: quickref drops the uniqueness check line and url-design drops its JS block', () => {
    const quickref: string = read(path.join(IA_SKILL, 'kit', 'quickref.md'));
    const urlDesign: string = read(path.join(IA_SKILL, 'subroutines', 'structure', 'url-design.md'));
    expect(quickref.includes('Run uniqueness check'), 'quickref still says Run uniqueness check').toBe(false);
    expect(fencedBlocks(sectionBody(urlDesign, 'Process')).some((block: string): boolean => /function|const |=>/.test(block)), 'url-design still holds a code block').toBe(false);
    for (const md of [quickref, urlDesign]) {
      for (const script of md.match(/[\w./-]+\.(?:ts|js|mjs)\b/g) ?? []) {
        const candidates: string[] = [path.join(ROOT, '..', script), path.join(IA_SKILL, script), path.join(ROOT, script)];
        expect(candidates.some((candidate: string): boolean => fs.existsSync(candidate)), 'names a missing script ' + script).toBe(true);
      }
    }
  });
});

type Records = { live_urls: string[] };
type Meta = { framework_revision: string; launch_command: string[] };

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

const liveUrls = (dir: string): string[] => {
  const match: RegExpMatchArray | null = read(path.join(dir, 'info.md')).match(/^---\n([\s\S]*?)\n---/);
  expect(match, 'info.md has no frontmatter').not.toBeNull();
  return (yaml.load((match as RegExpMatchArray)[1]) as Records).live_urls.map(routeKey);
};

// Text from the first line naming decisions up to the next level-2 heading.
const decisionsText = (ia: string): string => {
  const lines: string[] = ia.split('\n');
  const start: number = lines.findIndex((line: string): boolean => /decision/i.test(line) && !line.includes('|'));
  expect(start, 'the IA has no decisions section').toBeGreaterThanOrEqual(0);
  const end: number = lines.findIndex((line: string, i: number): boolean => i > start && /^## /.test(line));
  return lines.slice(start, end === -1 ? lines.length : end).join('\n');
};

// Skipped (operator decision OA1, 2026-11-14): fixtures/url-rule-local predates the review-B F1 fix
// (dcc7c749ab), which changed plb-locations, sab-service-areas and location-page-guide in its re-record
// trigger. The re-record is deferred and the operator checks criterion 5 live.
describe.skip('criterion 5: recorded arch-create-ia default-route session over a local business with live URLs', () => {
  test('criterion 5: the recording holds records, handoff, revision, launch command, transcript and IA, and ran on the URL Rule', () => {
    const { rows } = recording(LOCAL_REC);
    expect(rows.length).toBeGreaterThan(0);
    expect(liveUrls(LOCAL_REC).some((url: string): boolean => segments(url).length === 3 && url.startsWith('/services/')), 'records list no 3-segment /services/ URL').toBe(true);
    expect(liveUrls(LOCAL_REC).some((url: string): boolean => /^\/locations\/[^/]+$/.test(url)), 'records list no /locations/<city> URL').toBe(true);
  });

  test('criterion 5: every live URL appears unchanged and is named in the decisions section', () => {
    const { rows, ia } = recording(LOCAL_REC);
    const routes: Set<string> = new Set(rows.map((row: IaRow): string => routeKey(row.route)));
    const decisions: string = decisionsText(ia);
    for (const url of liveUrls(LOCAL_REC)) {
      expect(routes.has(url), 'live URL ' + url + ' missing from the tree').toBe(true);
      if (url !== '/') {
        expect(decisions.includes(url), 'live URL ' + url + ' not named in decisions').toBe(true);
      }
    }
  });

  test('criterion 5: routes not listed live have at most 2 segments and none sits under /services/', () => {
    const { rows } = recording(LOCAL_REC);
    const live: Set<string> = new Set(liveUrls(LOCAL_REC));
    const fresh: string[] = rows.map((row: IaRow): string => routeKey(row.route)).filter((route: string): boolean => !live.has(route));
    expect(fresh.filter((route: string): boolean => segments(route).length > 2), 'new routes deeper than 2 segments').toEqual([]);
    expect(fresh.filter((route: string): boolean => route.startsWith('/services/')), 'new routes under /services/').toEqual([]);
  });

  test('criterion 5: new services sit at root and the /services hub nests them', () => {
    const { rows, ia } = recording(LOCAL_REC);
    const live: Set<string> = new Set(liveUrls(LOCAL_REC));
    const services: IaRow[] = rows.filter((row: IaRow): boolean => row.type === 'SERVICE' && !live.has(routeKey(row.route)));
    expect(services.length, 'no new SERVICE rows').toBeGreaterThan(0);
    expect(services.filter((row: IaRow): boolean => segments(row.route).length !== 1).map((row: IaRow): string => row.route), 'new SERVICE rows not at root').toEqual([]);
    const hub: number = hubIndex(rows, '/services');
    expect(hasChildPages(ia, '/services'), '/services has_child_pages').toBe(true);
    const nested: Set<IaRow> = new Set(nestedUnder(rows, hub));
    expect(services.filter((row: IaRow): boolean => !nested.has(row)).map((row: IaRow): string => row.route), 'root services not nested under /services').toEqual([]);
  });

  test('criterion 5: at least one /<service>/<town> page exists', () => {
    const { rows } = recording(LOCAL_REC);
    const serviceSlugs: Set<string> = new Set(rows.filter((row: IaRow): boolean => row.type === 'SERVICE' && segments(row.route).length === 1)
      .map((row: IaRow): string => segments(row.route)[0]));
    expect(rows.some((row: IaRow): boolean => segments(row.route).length === 2 && serviceSlugs.has(segments(row.route)[0])), 'no /<service>/<town> row').toBe(true);
  });
});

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
