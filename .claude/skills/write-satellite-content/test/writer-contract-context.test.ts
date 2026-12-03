/**
 * writer-contract-context.test.ts
 *
 * The satellite-writer-contract leaf's instruction surface:
 * (a) the new shared/citation-rule.md exists and reaches the contexts the
 *     leaf touches — create units of the citation kinds (topn_list,
 *     comparison, provider_review) and paragraphs, links and review
 *     repairs — printed exactly once and nowhere else;
 * (b) the retired refusals are gone from what those contexts say: no
 *     "methodology note is required", no "never print a raw URL", and no
 *     retired lowercase code on a repair surface;
 * (c) the topic hub states "every child is linked" with the once-ness
 *     dropped.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext, buildSlotRender } from '../../_shared/scripts/context-build';

const SKILL = resolve(import.meta.dir, '..');
const TARGETED = join(SKILL, 'subroutines/targeted');
const SHARED = join(SKILL, 'subroutines/shared');
const KIT = join(SKILL, 'kit');
const CITATION_RULE = join(SKILL, 'subroutines/shared/citation-rule.md');
const TOPIC_HUB = join(TARGETED, 'page-kind-topic_hub.md');

const tmp = mkdtempSync(join(tmpdir(), 'writer-contract-context-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const writeHandoff = (name: string, body: Record<string, unknown>): string => {
  const file = join(tmp, name);
  writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
  return file;
};

const countOccurrences = (text: string, needle: string): number => text.split(needle).length - 1;

const pageBatchHandoff = writeHandoff('page-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      { unit_id: 'site-1/best-tucson-hvac', unit_type: 'topn_list', spec_path: 'site-1/04-content/briefs/best-tucson-hvac.json' },
      { unit_id: 'site-1/compare', unit_type: 'comparison', spec_path: 'site-1/04-content/briefs/compare.json' },
      { unit_id: 'site-1/client-review', unit_type: 'provider_review', spec_path: 'site-1/04-content/briefs/client-review.json' },
    ],
  },
});

const hubBatchHandoff = writeHandoff('hub-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      { unit_id: 'site-1/topics', unit_type: 'topic_hub', spec_path: 'site-1/04-content/briefs/topics.json' },
    ],
  },
});

const repairBatchHandoff = writeHandoff('repair-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/page-01',
        repair: { kind: 'paragraphs' },
        spec_path: 'site-1/04-content/briefs/repairs/page-01.json',
        path: 'site-1/04-content/bodies/page-01.body.md',
      },
      {
        unit_id: 'site-1/page-02',
        repair: { kind: 'links' },
        spec_path: 'site-1/04-content/briefs/repairs/page-02.json',
        path: 'site-1/04-content/bodies/page-02.body.md',
      },
      {
        unit_id: 'site-1/page-03',
        repair: { kind: 'review' },
        spec_path: 'site-1/04-content/briefs/repairs/page-03.json',
        path: 'site-1/04-content/bodies/page-03.body.md',
      },
    ],
  },
});

const articleBatchHandoff = writeHandoff('article-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      { unit_id: 'site-1/article-01', unit_type: 'article', spec_path: 'site-1/04-content/briefs/article-01.json' },
    ],
  },
});

const chromeRepairBatchHandoff = writeHandoff('chrome-repair-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/chrome',
        repair: { kind: 'chrome' },
        spec_path: 'site-1/04-content/briefs/repairs/chrome.json',
        path: 'site-1/04-content/chrome.json',
      },
    ],
  },
});

const displayRepairBatchHandoff = writeHandoff('display-repair-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/home',
        repair: { kind: 'display' },
        spec_path: 'site-1/04-content/briefs/repairs/home.json',
        path: 'site-1/04-content/home-display.json',
      },
    ],
  },
});

const dilutorBatchHandoff = writeHandoff('dilutor-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      { unit_id: 'site-1/dilutor-1', unit_type: 'dilutor_choice', spec_path: 'site-1/04-content/briefs/dilutor-1.json' },
    ],
  },
});

const dilutorChoiceRepairBatchHandoff = writeHandoff('dilutor-choice-repair-batch.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-batch',
  work: {
    items: [
      {
        unit_id: 'site-1/dilutor-choice-c1-d1',
        unit_type: 'dilutor_choice',
        repair: { kind: 'links' },
        spec_path: 'site-1/04-content/briefs/repairs/dilutor-choice-c1-d1.json',
        path: 'site-1/04-content/update-choices/c1/d1.json',
      },
    ],
  },
});

const routedHandoff = writeHandoff('routed.json', {
  $schema: 'handoff-v1',
  mode: 'direct',
  skill: 'write-satellite-content',
  inputs: {},
  outputs: {},
});

type BuildArgs = { skillName: string; handoffPath: string; routeArg?: string };

const build = (args: BuildArgs): string => {
  const result = buildContext(args);
  if (result.status !== 'ok') throw new Error('context build failed: ' + (result.status === 'fail' ? result.reason : 'unknown'));
  return result.text;
};

describe('citation rule delivery', () => {
  test('the shared citation rule file exists and is not blank', () => {
    expect(existsSync(CITATION_RULE), 'missing ' + CITATION_RULE).toBe(true);
    expect(readFileSync(CITATION_RULE, 'utf8').trim().length).toBeGreaterThan(0);
  });

  test('a batch of page units carries the citation rule once', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: pageBatchHandoff });
    expect(text).toContain('## Subroutine: targeted/page-kind-topn_list');
    expect(countOccurrences(text, '## Subroutine: shared/citation-rule')).toBe(1);
    expect(text).toContain(readFileSync(CITATION_RULE, 'utf8').trim());
  });

  test('a topic hub unit does not carry the citation rule', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: hubBatchHandoff });
    expect(text).toContain('## Subroutine: targeted/page-kind-topic_hub');
    expect(countOccurrences(text, '## Subroutine: shared/citation-rule')).toBe(0);
  });

  test('a display repair batch does not carry the citation rule', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: displayRepairBatchHandoff });
    expect(text).toContain('## Subroutine: targeted/repair-display');
    expect(countOccurrences(text, '## Subroutine: shared/citation-rule')).toBe(0);
  });

  test('a batch of prose repairs carries the citation rule once', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: repairBatchHandoff });
    expect(text).toContain('## Subroutine: targeted/repair-paragraphs');
    expect(text).toContain('## Subroutine: targeted/repair-links');
    expect(text).toContain('## Subroutine: targeted/repair-review');
    expect(countOccurrences(text, '## Subroutine: shared/citation-rule')).toBe(1);
  });
});

describe('rule statements reach each context once', () => {
  // satellite-writer-contract criterion 7: the shared files deliver each
  // rule once — no quickref or phase copy beside the Contracts section.
  const COPY_RULE_TEXT = "repeats another page, on this site or another network site";

  test('a create context carries the copy rule once', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: pageBatchHandoff });
    expect(text).toContain('## Contracts');
    expect(countOccurrences(text, COPY_RULE_TEXT), 'copy rule restated beside the shared file').toBe(1);
  });

  test('a repair context carries the copy rule once', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: repairBatchHandoff });
    expect(countOccurrences(text, COPY_RULE_TEXT), 'copy rule restated beside the shared file').toBe(1);
  });

  test('the verify route carries the copy rule once', () => {
    const text = build({ skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'verify' });
    expect(text).toContain('## Contracts');
    expect(countOccurrences(text, COPY_RULE_TEXT), 'copy rule restated beside the shared file').toBe(1);
  });

  test('a citation-kind context carries the inline-credit instruction once', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: pageBatchHandoff });
    expect(countOccurrences(text, 'link the supporting words in that sentence to the profile URL'), 'inline credit form restated beside the shared file').toBe(1);
  });
});

describe('retired wording leaves the writer surfaces', () => {
  // The printed sentences a writer could copy and the lowercase codes a
  // repair unit resolves. Both retire with this leaf.
  const RETIRED_SENTENCES = [/Never print a raw URL/i, /methodology note is required/i];
  const RETIRED_CODES = ['methodology_note_missing', 'raw_url_in_text', 'rank_item_link_forbidden'];

  test('no targeted subroutine or kit file states a retired refusal', () => {
    const files = [
      ...readdirSync(TARGETED).filter((name) => name.endsWith('.md')).map((name) => join(TARGETED, name)),
      ...readdirSync(SHARED).filter((name) => name.endsWith('.md')).map((name) => join(SHARED, name)),
      ...readdirSync(KIT).filter((name) => name.endsWith('.md')).map((name) => join(KIT, name)),
    ];
    for (const file of files) {
      const doc = readFileSync(file, 'utf8');
      for (const pattern of RETIRED_SENTENCES) {
        expect(pattern.test(doc), file + ' still states a retired refusal').toBe(false);
      }
      for (const code of RETIRED_CODES) {
        expect(doc.includes(code), file + ' still resolves retired code ' + code).toBe(false);
      }
    }
  });

  test('a page-unit context carries no retired refusal wording', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: pageBatchHandoff });
    for (const pattern of RETIRED_SENTENCES) {
      expect(pattern.test(text), 'page context still states a retired refusal').toBe(false);
    }
    for (const code of RETIRED_CODES) {
      expect(text.includes(code), 'page context still names retired code ' + code).toBe(false);
    }
  });

  test('a repair context resolves no retired code', () => {
    const text = build({ skillName: 'write-satellite-batch', handoffPath: repairBatchHandoff });
    for (const code of RETIRED_CODES) {
      expect(text.includes(code), 'repair context still resolves retired code ' + code).toBe(false);
    }
  });

  test('the topic hub links every child, with the once-ness dropped', () => {
    const doc = readFileSync(TOPIC_HUB, 'utf8');
    expect(doc).toContain('every child is linked');
    for (const line of doc.split('\n').filter((line) => /child/i.test(line))) {
      expect(line, 'child link line still demands exactly once').not.toContain('exactly once');
    }
    const text = build({ skillName: 'write-satellite-batch', handoffPath: hubBatchHandoff });
    expect(text).toContain('every child is linked');
  });
});

describe('evidence draft fields contract', () => {
  type Property = {
    description?: string;
    properties?: Record<string, Property>;
    items?: { $ref?: string };
    anyOf?: { const: string }[];
    enum?: string[];
    'x-script-stamped'?: true;
  };
  const schema = JSON.parse(readFileSync(join(SKILL, 'data/page-evidence.schema.json'), 'utf8')) as {
    properties: Record<string, Property>;
    $defs: Record<string, { properties: Record<string, Property> }>;
  };
  const heading = '## Evidence draft fields';
  const blocks = (handoffPath: string): string[] => {
    const result = buildSlotRender('meta-batch-slot-1', handoffPath);
    if (result.status === 'fail') throw new Error(result.reason);
    return result.text.split('\n---\n\n').filter((section) => section.startsWith(heading + '\n'));
  };

  test('page batches print the current schema fields and descriptions without stamps', () => {
    const sections = blocks(pageBatchHandoff);
    expect(sections).toHaveLength(1);
    const lines = sections[0].split('\n');
    for (const [name, prop] of Object.entries(schema.properties)) {
      const index = lines.findIndex((line) => new RegExp('^(?:- )?`' + name + '`').test(line));
      if (prop['x-script-stamped']) {
        expect(index, 'stamped root field: ' + name).toBe(-1);
        continue;
      }
      expect(index, 'missing root field: ' + name).toBeGreaterThan(-1);
      expect(prop.description?.trim(), 'missing schema meaning: ' + name).toBeTruthy();
      expect(lines[index]).toContain(prop.description!);
      const ref = prop.items?.$ref;
      if (ref === undefined) continue;
      const next = lines.findIndex((line, i) => i > index && /^(?:- )?`/.test(line));
      const entryLines = lines.slice(index + 1, next < 0 ? lines.length : next);
      const fields = Object.entries(schema.$defs[ref.slice('#/$defs/'.length)].properties);
      for (const [field, entry] of fields.flatMap(([field, entry]): [string, Property][] => [
        [field, entry], ...Object.entries(entry.properties ?? {}),
      ])) {
        const line = entryLines.find((candidate) => candidate.trimStart().startsWith('- `' + field + '`'));
        if (entry['x-script-stamped']) {
          expect(line, name + ' stamped entry: ' + field).toBeUndefined();
          continue;
        }
        expect(line, name + ' missing entry: ' + field).toBeDefined();
        expect(entry.description?.trim(), name + ' missing schema meaning: ' + field).toBeTruthy();
        expect(line).toContain(entry.description!);
        for (const value of entry.enum ?? entry.anyOf?.map((option) => option.const) ?? []) {
          expect(line!.replace(entry.description!, '')).toContain(value);
        }
      }
    }
    for (const field of ['generation', 'session_id', 'tool_use_id', '_schema_version', 'slug']) {
      expect(sections[0], 'non-writer field: ' + field).not.toContain('`' + field + '`');
    }
  });

  test('a review-only page receives the section', () => {
    const handoffPath = writeHandoff('review-evidence.json', {
      skill: 'write-satellite-batch',
      work: { items: [{ unit_type: 'article', review_only: true, spec_path: 'brief.json', path: 'article.md' }] },
    });
    expect(blocks(handoffPath)).toHaveLength(1);
  });

  test('an empty batch receives no section', () => {
    const handoffPath = writeHandoff('empty-evidence.json', { skill: 'write-satellite-batch', work: { items: [] } });
    expect(blocks(handoffPath)).toHaveLength(0);
  });

  test('a different page batch worker receives no section', () => {
    const handoffPath = writeHandoff('other-evidence.json', { skill: 'dev-assemble-batch', work: { items: [{ unit_type: 'page' }] } });
    expect(blocks(handoffPath)).toHaveLength(0);
  });

  test('page repairs receive the section', () => {
    expect(blocks(repairBatchHandoff)).toHaveLength(1);
  });

  test.each([
    ['dilutor choice', dilutorBatchHandoff],
    ['dilutor choice repaired as links', dilutorChoiceRepairBatchHandoff],
    ['chrome repair', chromeRepairBatchHandoff],
    ['display repair', displayRepairBatchHandoff],
  ])('%s does not receive the section', (_label, handoffPath) => {
    expect(blocks(handoffPath)).toHaveLength(0);
  });

  test('the non-batch content route does not receive the section', () => {
    expect(build({ skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'verify' })).not.toContain(heading);
  });
});

// satellite-body-routes criterion 7: every page-writing and page-repair
// subroutine states the copy-exact route rule; the article batch is a writer
// context so the rule reaches it, while a dilutor-only batch does not.
describe('internal link route rule', () => {
  const ROUTE_RULE = 'copy a `url_path` from the brief\'s `routes` list exactly';

  test('every page-kind and repair subroutine states the rule', () => {
    const files = [
      ...readdirSync(TARGETED).filter((name) => name.startsWith('page-kind-')).map((name) => join(TARGETED, name)),
      join(TARGETED, 'repair-links.md'),
      join(SHARED, 'repair-page-procedure.md'),
    ];
    expect(files.length).toBeGreaterThanOrEqual(17);
    for (const file of files) {
      const doc = readFileSync(file, 'utf8');
      expect(doc.includes(ROUTE_RULE), file + ' misses the route rule').toBe(true);
    }
  });

  test('a writer batch carries the rule; a dilutor batch does not', () => {
    const article = build({ skillName: 'write-satellite-batch', handoffPath: articleBatchHandoff });
    expect(article).toContain(ROUTE_RULE);
    const dilutor = build({ skillName: 'write-satellite-batch', handoffPath: dilutorBatchHandoff });
    expect(dilutor).not.toContain(ROUTE_RULE);
  });
});
