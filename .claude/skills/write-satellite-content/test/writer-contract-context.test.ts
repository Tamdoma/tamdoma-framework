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
 *     dropped, while the untouched routes and a prose-less batch stay
 *     byte-for-byte the base build's output.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext } from '../../_shared/scripts/context-build';
import { createLinkedRepo } from '../../../hooks/tests/harness/linked-repo';

const SKILL = resolve(import.meta.dir, '..');
const REPO_ROOT = resolve(SKILL, '..', '..', '..');
const TARGETED = join(SKILL, 'subroutines/targeted');
const SHARED = join(SKILL, 'subroutines/shared');
const KIT = join(SKILL, 'kit');
const CITATION_RULE = join(SKILL, 'subroutines/shared/citation-rule.md');
const TOPIC_HUB = join(TARGETED, 'page-kind-topic_hub.md');
const CONTEXT_BUILD_REL = '.claude/skills/_shared/scripts/context-build.ts';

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
  const COPY_RULE_TEXT = "repeats another network site's authored sentence verbatim";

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

describe('contexts without page-prose writers are untouched', () => {
  test('routes and a prose-less batch are byte-for-byte the base build', async () => {
    const base = process.env.AKROGON_BASE ?? 'HEAD';
    let source = execFileSync('git', ['show', `${base}:${CONTEXT_BUILD_REL}`], { cwd: REPO_ROOT, encoding: 'utf8' });
    // satellite-spread-copy: a base build predating the cap removal imports
    // MAX_LABEL_LENGTH, which the live chrome-copy library no longer
    // exports; shim the deleted export so the base build stays comparable.
    source = source.replace(
      "import { MAX_LABEL_LENGTH } from '../libraries/chrome-copy';",
      'const MAX_LABEL_LENGTH = 22;',
    );
    const linked = createLinkedRepo('writer-contract-base-', {
      dirs: ['.claude'],
      links: ['node_modules'],
      realFiles: [CONTEXT_BUILD_REL],
    });
    try {
      writeFileSync(join(linked.root, CONTEXT_BUILD_REL), source);
      const baseBuild = (await import(join(linked.root, CONTEXT_BUILD_REL))) as typeof import('../../_shared/scripts/context-build');
      // satellite-spread-copy: chrome-writer contexts (the prep route and
      // the chrome repair batch) drop the `## Chrome facts` label-limit
      // section and the instruction wording changed — they left this
      // byte-equal set. Their new shapes are asserted in
      // chrome-label-context.test.ts.
      const cases: { name: string; args: BuildArgs }[] = [
        { name: 'dilutor-only batch', args: { skillName: 'write-satellite-batch', handoffPath: dilutorBatchHandoff } },
        // satellite-body-routes: the article batch is a writer context —
        // page-kind-article carries the route rule, so it differs by design.
        { name: 'verify route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'verify' } },
        { name: 'finalize route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'finalize' } },
        { name: 'default route', args: { skillName: 'write-satellite-content', handoffPath: routedHandoff, routeArg: 'default' } },
      ];
      for (const c of cases) {
        const live = buildContext(c.args);
        const baseResult = baseBuild.buildContext(c.args);
        expect(live.status === 'fail' ? live.reason : 'ok', c.name + ' live').toBe('ok');
        expect(baseResult.status === 'fail' ? baseResult.reason : 'ok', c.name + ' base').toBe('ok');
        if (live.status === 'ok' && baseResult.status === 'ok') {
          expect(live.text, c.name + ' differs from the base context').toBe(baseResult.text);
        }
      }
    } finally {
      linked.cleanup();
    }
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
