/**
 * website-writer-context.test.ts
 *
 * Proves the real injector's context for the website writers (write-content
 * routes and the write-batch slot render) carries no deleted file, retired
 * name or word cap, carries the writer brief library and no Principles
 * section; that the meta-tag planning contexts carry no title formula; and
 * that the reference libraries the writers point at are free of the same
 * stock. Checks absence and one section's presence, never wording.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { load } from 'js-yaml';
import { afterAll, describe, expect, test } from 'bun:test';
import { RETIRED_NAMES, RETIRED_PATH_TOKENS, RETIRED_WORD_CAP } from './fixtures/client-voice-spine/replay';
import { PAGE_COUNT } from '../../skills/_shared/scripts/context-pages';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';

const { buildInventory } = candidateBinding as {
  buildInventory: (normalizedSources: { id: string; markdown: string }[]) => unknown;
};

const repoRoot: string = path.resolve(__dirname, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const librariesDir: string = path.join(repoRoot, '.claude/skills/_shared/libraries');
const tmpDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'website-writer-context-'));

afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

interface Forbidden { label: string; pattern: RegExp }

const escapeRegExp = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const pathForbidden: Forbidden[] = RETIRED_PATH_TOKENS.map(
  (t): Forbidden => ({ label: t, pattern: new RegExp(escapeRegExp(t), 'i') }),
);
// A name starting or ending in a non-word character ("21+ words") still needs its word edge on the other side.
const nameForbidden: Forbidden[] = [
  ...RETIRED_NAMES.map((t): Forbidden => ({
    label: t,
    pattern: new RegExp(`(?<![\\w])${escapeRegExp(t)}(?![\\w])`, 'i'),
  })),
  { label: 'word cap', pattern: RETIRED_WORD_CAP },
  { label: 'sentence count or placement', pattern: /\b(?:\d+(?:\s*[-–]\s*\d+)?|first|second)\s+sentences?\b/i },
];

const hits = (forbidden: Forbidden[], text: string, where: string): string[] =>
  forbidden.flatMap(({ label, pattern }): string[] => {
    const match = pattern.exec(text);
    return match ? [`"${label}" leaked in ${where}: matched "${match[0]}"`] : [];
  });

const leaks = (text: string, where: string): string[] => hits([...pathForbidden, ...nameForbidden], text, where);

interface RunResult { code: number; stdout: string; stderr: string }

// The CLI prints one page per call; the whole context is every page in order.
const runPaged = (args: string[]): RunResult => {
  const pages: RunResult[] = Array.from({ length: PAGE_COUNT }, (_, i): RunResult => {
    const proc = Bun.spawnSync(['bun', script, ...args, '--page', String(i + 1)], {
      cwd: repoRoot,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  });
  const failed: RunResult | undefined = pages.find((p) => p.code !== 0);
  return failed ?? { code: 0, stdout: pages.map((p) => p.stdout).join('\n'), stderr: '' };
};

const directHandoff = (name: string, route: string): string => {
  const file: string = path.join(tmpDir, `handoff-${name}-${route}.json`);
  fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', route, inputs: {}, outputs: {} }));
  return file;
};

const directContext = (skill: string, route: string): RunResult =>
  runPaged([skill, directHandoff(skill, route), route]);

interface BatchFrontmatter { batch: { units: Record<string, string>; repairs: Record<string, string> } }

const writeBatchFm = (): BatchFrontmatter['batch'] => {
  const src: string = fs.readFileSync(path.join(repoRoot, '.claude/skills/write-batch/SKILL.md'), 'utf8');
  const fm: string = (/^---\n([\s\S]*?)\n---/.exec(src) ?? ['', ''])[1];
  return (load(fm) as BatchFrontmatter).batch;
};

// One work item per unit type and per repair kind, each with every read key.
const batchRender = (): RunResult => {
  const { units, repairs } = writeBatchFm();
  const item = (unitId: string): Record<string, string | string[]> => ({
    unit_id: unitId,
    spec_path: `/.spec/x/specs/${unitId}.yaml`,
    path: `/.spec/x/pages/${unitId}.md`,
    output_path: `/.spec/x/pages/${unitId}.md`,
    source_paths: ['/.spec/shared/business/brand/voice.md'],
  });
  const items = [
    ...Object.keys(units).map((unitType) => ({ ...item(unitType), unit_type: unitType })),
    ...Object.keys(repairs).map((kind) => ({
      ...item(`repair-${kind}`),
      unit_type: 'service-page',
      repair: { kind, items: ['flagged item'] },
    })),
  ];
  const file: string = path.join(tmpDir, 'handoff-write-batch.json');
  fs.writeFileSync(
    file,
    JSON.stringify({
      $schema: 'handoff-v1',
      id: 'website-writer-context',
      skill: 'write-batch',
      mode: 'direct',
      inputs: {},
      outputs: { log_path: '/.spec/x/log.md' },
      work: { items },
    }),
  );
  return runPaged(['--render', 'meta-batch-slot-1', file]);
};

const writeContentRoutes = ['prep', 'default', 'finalize', 'apply-change'] as const;
const planningRoutes = ['planning-local', 'planning-national', 'planning-ecommerce'] as const;

const writerContexts: Record<string, RunResult> = {
  ...Object.fromEntries(writeContentRoutes.map((r) => [`write-content ${r}`, directContext('write-content', r)])),
  'write-batch render': batchRender(),
};

const planningContexts: Record<string, RunResult> = Object.fromEntries(
  planningRoutes.map((r) => [`test-audit-technical-seo ${r}`, directContext('test-audit-technical-seo', r)]),
);

describe('website writer injector context', () => {
  for (const [name, result] of Object.entries(writerContexts)) {
    test(`${name}: injector exits 0`, () => {
      expect(result.code, `${name} exit ${result.code}: ${result.stderr}`).toBe(0);
    });

    test(`${name}: no deleted file, retired name or word cap`, () => {
      expect(leaks(result.stdout, name)).toEqual([]);
    });

    test(`${name}: carries the writer brief library and no Principles section`, () => {
      expect(result.stdout).toMatch(/^## Library: libraries\/writer-brief\.md$/m);
      expect(result.stdout).not.toMatch(/^## Principles\s*$/m);
    });
  }
});

describe('meta-tag planning context', () => {
  const titleFormula: string[] = ['50-60', '[Primary Keyword]', '[Primary Value Prop]', '[Store Name]'];
  for (const [name, result] of Object.entries(planningContexts)) {
    test(`${name}: injector exits 0 and carries no title formula`, () => {
      expect(result.code, `${name} exit ${result.code}: ${result.stderr}`).toBe(0);
      expect(titleFormula.filter((t) => result.stdout.includes(t))).toEqual([]);
    });
  }
  for (const template of ['planning-meta-mapping-template.md', 'meta-mapping-template.md']) {
    test(`${template}: output guidance carries no title formula`, (): void => {
      const text: string = fs.readFileSync(path.join(repoRoot, '.claude/skills/test-audit-technical-seo/kit', template), 'utf8');
      expect(titleFormula.filter((token: string): boolean => text.includes(token))).toEqual([]);
    });
  }
});

describe('writer reference libraries', () => {
  test('the SEO conversion manual is deleted', () => {
    expect(fs.existsSync(path.join(librariesDir, 'seo-conversion' + '-manual.md'))).toBe(false);
  });

  // The r1-r7 `## Manifesto` section sizes the strategy manifesto, not page
  // copy (plan D8), so its length is the one word cap these files keep.
  const pageCopyText = (file: string): string =>
    fs.readFileSync(path.join(librariesDir, file), 'utf8')
      .split(/^(?=## )/m)
      .filter((section) => !section.startsWith('## Manifesto\n'))
      .join('');
  for (const file of ['usability-readability.md', 'r1-r7-execution-method.md']) {
    test(`${file}: no retired name or word cap`, () => {
      expect(hits(nameForbidden, pageCopyText(file), file)).toEqual([]);
    });
  }
});

// D9 marker safety: wrapping a passage in the approved marker must not change
// what the extractors read from a writer page.
describe('approved marker leaves extraction unchanged', () => {
  const unitId = 'drain-cleaning';
  const hook = 'We clear blocked drains the same day, with the camera footage to show you why.';
  const page = (hookBlock: string): string =>
    [
      '---',
      `slug: ${unitId}`,
      'page_type: service',
      `route: /${unitId}/`,
      '---',
      '',
      '<!-- section: hero -->',
      '',
      '# Drain Cleaning in Austin',
      '',
      hookBlock,
      '',
      '[Book a drain visit](/contact/)',
      '',
      '<!-- /section -->',
      '',
      '<!-- METADATA -->',
      '',
      'title: Drain Cleaning in Austin',
      '',
    ].join('\n');
  const pages: Record<string, string> = {
    plain: page(hook),
    marked: page(['<!-- approved: client, ann-1, 2026-10-09 -->', hook, '<!-- /approved -->'].join('\n')),
    inline: page(hook.replace('with the camera footage to show you why', '<!-- approved: client, ann-2, 2026-10-09 -->with the camera footage to show you why<!-- /approved -->')),
  };

  const extractFamily = (variant: string, markdown: string): string => {
    const dir: string = path.join(tmpDir, `marker-${variant}`);
    fs.mkdirSync(path.join(dir, 'content'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'content', `${unitId}.md`), markdown);
    fs.writeFileSync(
      path.join(dir, 'manifest.yaml'),
      `units:\n  - unit_id: ${unitId}\n    unit_type: service-page\n    path: content/${unitId}.md\n    route: /${unitId}/\n    status: complete\n    page_type: service\n`,
    );
    fs.writeFileSync(
      path.join(dir, 'service.json'),
      JSON.stringify({
        $schema: 'template-composition-v1',
        templateType: 'SERVICE',
        pageCount: 1,
        pages: [unitId],
        chrome: { header: 'site-header', footer: 'site-footer', sidebar: null, breadcrumbs: null },
        contentArea: { sections: [{ order: 1, component: 'comp-hero-main', shape: 'hero', content_mapping: 'hero' }] },
      }),
    );
    fs.writeFileSync(path.join(dir, 'members.json'), JSON.stringify([unitId]));
    const proc = Bun.spawnSync(
      ['bun', path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
        '--family', 'service',
        '--composition', path.join(dir, 'service.json'),
        '--members', path.join(dir, 'members.json'),
        '--writer-manifest', path.join(dir, 'manifest.yaml'),
        '--writer', dir,
        '--out', path.join(dir, 'out')],
      { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' },
    );
    expect(proc.exitCode, `extractor ${variant}: ${proc.stdout.toString()}${proc.stderr.toString()}`).toBe(0);
    return fs.readFileSync(path.join(dir, 'out', 'src', 'data', 'service', `${unitId}.json`), 'utf8');
  };

  // Mirrors check-candidate-bindings.js: frontmatter and the METADATA tail cut, sections split on markers.
  const inventory = (markdown: string): unknown => {
    const body: string = markdown.replace(/^---\n[\s\S]*?\n---\n/, '').split('<!-- METADATA -->')[0];
    const sections: { id: string; markdown: string }[] = [...body.matchAll(
      /^<!-- section: ([a-z0-9-]+) -->$\n([\s\S]*?)^<!-- \/section -->$/gm,
    )].map((m) => ({ id: m[1], markdown: m[2] }));
    return buildInventory(sections);
  };

  test('extract-template-family.ts output is identical', () => {
    expect(extractFamily('marked', pages.marked)).toBe(extractFamily('plain', pages.plain));
  });

  test('candidate-binding.js inventory is identical', () => {
    expect(inventory(pages.marked)).toEqual(inventory(pages.plain));
  });

  test('an inline approved span leaves extract-template-family.ts output identical', () => {
    expect(pages.inline).toContain('<!-- /approved -->.');
    expect(extractFamily('inline', pages.inline)).toBe(extractFamily('plain', pages.plain));
  });

  test('an inline approved span leaves the candidate-binding.js inventory identical', () => {
    expect(inventory(pages.inline)).toEqual(inventory(pages.plain));
  });
});

// D5: website prep reads the customer-words research or stops, and the
// manifest hands the research file to batch writers through source_paths.
describe('website prep customer words', () => {
  const skillDir: string = path.join(repoRoot, '.claude/skills/write-content');
  const read = (rel: string): string => fs.readFileSync(path.join(skillDir, rel), 'utf8');
  // Text from a heading line up to the next heading of the same or higher level.
  const section = (text: string, heading: RegExp): string => {
    const match: RegExpExecArray | null = heading.exec(text);
    expect(match, `heading ${heading} not found`).not.toBeNull();
    const start: number = (match as RegExpExecArray).index;
    const level: number = /^#+/.exec((match as RegExpExecArray)[0])![0].length;
    const rest: string = text.slice(start + (match as RegExpExecArray)[0].length);
    const next: RegExpExecArray | null = new RegExp(`^#{1,${level}} `, 'm').exec(rest);
    return text.slice(start, next ? start + (match as RegExpExecArray)[0].length + next.index : text.length);
  };
  const specs: string = read('subroutines/prep/extract-unit-specs.md');

  test('extract-unit-specs Step 0b runs the research check and stops with NO_CUSTOMER_WORDS', () => {
    const step0b: string = section(specs, /^### Step 0b: Resolve Customer Words \(BLOCKING\)$/m);
    expect(step0b).toContain('write-research-voc/scripts/check-voc-research.ts');
    expect(step0b).toContain('NO_CUSTOMER_WORDS');
    expect(step0b).toContain('no_customer_words_approval');
    expect(specs.indexOf('### Step 0b:')).toBeGreaterThan(specs.indexOf('### Step 0:'));
    expect(specs.indexOf('### Step 0b:')).toBeLessThan(specs.indexOf('### Step 1:'));
  });

  test('extract-unit-specs spec templates carry the voc block', () => {
    expect(specs.match(/^ {2}voc:\n {4}research_path: .+\n {4}no_customer_words_approval: .+$/gm)?.length ?? 0)
      .toBe(specs.match(/^ {2}voice:$/gm)?.length ?? -1);
  });

  test('Step 2.6b leaves both voc fields unflagged', () => {
    const step26b: string = section(specs, /^### Step 2\.6b: .+$/m);
    expect(step26b).toContain('`voc.research_path`');
    expect(step26b).toContain('`voc.no_customer_words_approval`');
  });

  test('init-manifest appends voc.research_path to source_paths', () => {
    const manifest: string = read('subroutines/prep/init-manifest.md');
    const rule: string | undefined = manifest.split(/\n\n/).find((p) => p.startsWith('`source_paths` is written on every unit'));
    expect(rule).toContain('voc.research_path');
    const templates: string[] = manifest.match(/^ +source_paths: .+$/gm) ?? [];
    expect(templates.length).toBeGreaterThan(0);
    expect(templates.filter((line) => !line.includes('voc.research_path'))).toEqual([]);
  });

  test('SKILL.md declares the optional no_customer_words_approval string input', () => {
    const fm: string = (/^---\n([\s\S]*?)\n---/.exec(read('SKILL.md')) ?? ['', ''])[1];
    const optional = (load(fm) as { inputs: { optional: { key: string; type: string }[] } }).inputs.optional;
    expect(optional.find((input) => input.key === 'no_customer_words_approval')?.type).toBe('string');
  });
});

// D6-D7: website prep allocates distinct area facts to area-using units, and the
// local spec shape carries area_facts in place of the old neighbourhood lists.
describe('website prep area facts', () => {
  const skillDir: string = path.join(repoRoot, '.claude/skills/write-content');
  const read = (rel: string): string => fs.readFileSync(path.join(skillDir, rel), 'utf8');
  // Text from a heading line up to the next heading of the same or higher level.
  const section = (text: string, heading: RegExp): string => {
    const match: RegExpExecArray | null = heading.exec(text);
    expect(match, `heading ${heading} not found`).not.toBeNull();
    const start: number = (match as RegExpExecArray).index;
    const level: number = /^#+/.exec((match as RegExpExecArray)[0])![0].length;
    const rest: string = text.slice(start + (match as RegExpExecArray)[0].length);
    const next: RegExpExecArray | null = new RegExp(`^#{1,${level}} `, 'm').exec(rest);
    return text.slice(start, next ? start + (match as RegExpExecArray)[0].length + next.index : text.length);
  };
  const specs: string = read('subroutines/prep/extract-unit-specs.md');

  test('extract-unit-specs Step 5b runs allocate-area-facts.ts right after Step 5', () => {
    const step5b: string = section(specs, /^### Step 5b: Allocate Area Facts$/m);
    expect(step5b).toContain('write-content/scripts/allocate-area-facts.ts');
    expect(specs.indexOf('### Step 5b:')).toBeGreaterThan(specs.indexOf('### Step 5:'));
    expect(specs.indexOf('### Step 5b:')).toBeLessThan(specs.indexOf('### Step 6:'));
  });

  test('the local spec template carries area_facts and no neighborhoods or landmarks', () => {
    // The local template is the Step 3 block before the national template.
    const local: string = specs.slice(specs.indexOf('### Step 3:'), specs.indexOf('#### National Scope Spec Template'));
    expect(local).toMatch(/^ {2}area_facts:$/m);
    expect(local).not.toMatch(/^ +neighborhoods:/m);
    expect(local).not.toMatch(/^ +landmarks:/m);
  });

  test('Step 2.6b leaves area_facts unflagged', () => {
    const step26b: string = section(specs, /^### Step 2\.6b: .+$/m);
    expect(step26b).toContain('`area_facts[]`');
  });

  test('kit/contracts.md location_details carries no neighborhoods or landmarks', () => {
    const contracts: string = read('kit/contracts.md');
    const block: string = /^ {2}location_details:.*\n((?: {4}.*\n)+)/m.exec(contracts)?.[1] ?? '';
    expect(block).toContain('address:');
    expect(block).not.toContain('neighborhoods');
    expect(block).not.toContain('landmarks');
    expect(contracts).toMatch(/^ {2}area_facts:/m);
  });
});
