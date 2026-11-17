/**
 * finding-records.test.ts — writer-checker rule source (finding-remedy-records leaf)
 *
 * (a) FINDING_RECORDS covers every repairable emitted code exactly once:
 *     runtime parity with verify-network's ITEM_KIND keys, while the
 *     typecheck gate proves compile-time coverage (deleted record test
 *     below).
 * (b) remediesFor returns each bucket's distinct remedies in first-seen item
 *     order, skips page_unreadable, and throws naming a code with no record.
 * (c) PAGE_REPAIR_KINDS is exactly the three page-repair kinds whose docs
 *     lost their per-code resolutions to the shared procedure file.
 * (d) Every write-satellite-batch handoff holding a page-repair unit gets
 *     the shared repair-page-procedure section exactly once; chrome-only,
 *     display-only, create, review_only and non-batch contexts carry none.
 * (e) An emitted-but-unrecorded code is a thrown decode error at assemble,
 *     not a catch-all finding or an unmappable bucket.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildContext } from '../../_shared/scripts/context-build';
import { TEST_SPEC_ROOT_ENV } from '../../_shared/libraries/repo-paths';
import { ITEM_KIND } from '../scripts/verify-network';
import {
  FINDING_RECORDS,
  remediesFor,
} from '../scripts/finding-records';
import { PAGE_REPAIR_KINDS } from '../../_shared/scripts/gate-repairs';
import { createLinkedRepo } from '../../../hooks/tests/harness/linked-repo';

// tsc-in-subprocess tests need real compile time under the parallel merge
// suite; the default 5s timeout has fired there.
const SLOW: { timeout: number } = { timeout: 120000 };

const SKILL = resolve(import.meta.dir, '..');
const REPO_ROOT = resolve(SKILL, '..', '..', '..');
const PROCEDURE = resolve(SKILL, 'subroutines/shared/repair-page-procedure.md');
const RECORDS_REL = '.claude/skills/write-satellite-content/scripts/finding-records.ts';
const VERIFY_REL = '.claude/skills/write-satellite-content/scripts/verify-network.ts';

const specRoot = mkdtempSync(join(tmpdir(), 'finding-records-'));
afterAll(() => rmSync(specRoot, { recursive: true, force: true }));

const writeHandoff = (name: string, body: Record<string, unknown>): string => {
  writeFileSync(join(specRoot, name), JSON.stringify(body));
  return '/.spec/' + name;
};

const build = (skillName: string, handoffPath: string): string => {
  const previous = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = specRoot;
  try {
    const result = buildContext({ skillName, handoffPath });
    if (result.status === 'fail') throw new Error(result.reason);
    return result.text;
  } finally {
    if (previous === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = previous;
  }
};

const occurs = (text: string, needle: string): number => text.split(needle).length - 1;

const batchHandoff = (name: string, items: Record<string, unknown>[]): string =>
  writeHandoff(name, {
    $schema: 'handoff-v1',
    mode: 'direct',
    skill: 'write-satellite-batch',
    work: { items },
  });

// The base's kind table read at test time, never a hand-copied copy: the
// AKROGON_BASE revision's ITEM_KIND parsed back into a code->kind map.
// verify-network.ts owns the table on bases before this leaf; on bases
// carrying the moved owner (a post-merge base, or this leaf's own commits)
// it reads finding-records.ts instead. The check still compares live
// ITEM_KIND against whatever table the chosen base names.
const baseKinds = (): Record<string, string> => {
  const rev = process.env.AKROGON_BASE
    ?? execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
  const entries = (source: string): Record<string, string> => {
    const block = /const ITEM_KIND: Record<string, string> = \{([\s\S]*?)\};/.exec(source);
    if (block !== null) return Object.fromEntries([...block[1].matchAll(/(\w+):\s*'(\w+)'/g)].map((m) => [m[1], m[2]]));
    return Object.fromEntries([...source.matchAll(/^ {2}(\w+): \{ kind: '(\w+)'/gm)].map((m) => [m[1], m[2]]));
  };
  const verifySource = execFileSync('git', ['show', rev + ':' + VERIFY_REL], { cwd: REPO_ROOT, encoding: 'utf8' });
  const kinds = entries(verifySource);
  if (Object.keys(kinds).length > 0) return kinds;
  const recordsSource = execFileSync('git', ['show', rev + ':' + RECORDS_REL], { cwd: REPO_ROOT, encoding: 'utf8' });
  const moved = entries(recordsSource);
  expect(Object.keys(moved).length, 'a kind table found at ' + rev).toBeGreaterThan(0);
  return moved;
};

describe('finding records', () => {
  test('records carry the repair kind consumed by dispatch', () => {
    for (const [code, record] of Object.entries(FINDING_RECORDS)) {
      expect(record).toHaveProperty('kind', ITEM_KIND[code as keyof typeof ITEM_KIND]);
    }
  });

  test('the record map covers every repairable emitted code once', () => {
    expect(Object.keys(FINDING_RECORDS).sort()).toEqual(Object.keys(ITEM_KIND).sort());
    for (const [code, record] of Object.entries(FINDING_RECORDS)) {
      expect(record.remedy, code + ' has a remedy sentence').not.toBe('');
    }
  });

  test('every retained code keeps the kind the base table named it, retired codes stay gone', () => {
    // satellite-writer-contract retires three codes under brief criteria
    // 1–3 and the design. Whatever the base, retained codes must keep
    // their base kind and none may drop or re-kind silently; the retired
    // codes may never be emitted. A base that already contains the
    // retirements simply has no retired keys to exempt.
    const RETIRED = new Set(['methodology_note_missing', 'raw_url_in_text', 'rank_item_link_forbidden']);
    const base = baseKinds();
    const leaf = ITEM_KIND as unknown as Record<string, string>;
    for (const [code, kind] of Object.entries(base)) {
      if (RETIRED.has(code)) continue;
      expect(leaf[code], code + ' kept its base kind ' + kind).toBe(kind);
    }
    for (const code of RETIRED) {
      expect(leaf[code], 'retired code ' + code + ' still emitted').toBeUndefined();
    }
    const retained = Object.keys(base).filter((code) => !RETIRED.has(code)).length;
    expect(Object.keys(leaf).length).toBeGreaterThanOrEqual(retained);
  });

  test('remediesFor returns distinct remedies in first-seen item order', () => {
    const items = [
      { code: 'anchor_text_mismatch', detail: 'a' },
      { code: 'link_target_missing', detail: 'b' },
      { code: 'anchor_text_mismatch', detail: 'a2' },
    ];
    expect(remediesFor(items)).toEqual([
      { code: 'anchor_text_mismatch', remedy: FINDING_RECORDS.anchor_text_mismatch.remedy },
      { code: 'link_target_missing', remedy: FINDING_RECORDS.link_target_missing.remedy },
    ]);
  });

  test('remediesFor skips page_unreadable and throws naming an unrecorded code', () => {
    expect(remediesFor([{ code: 'page_unreadable', detail: 'missing' }])).toEqual([]);
    expect(
      remediesFor([
        { code: 'page_unreadable', detail: 'missing' },
        { code: 'body_h1', detail: 'h1' },
      ]),
    ).toEqual([{ code: 'body_h1', remedy: FINDING_RECORDS.body_h1.remedy }]);
    expect(() => remediesFor([{ code: 'brand_new_code', detail: 'x' }])).toThrow('brand_new_code');
  });

  test('PAGE_REPAIR_KINDS holds exactly the three page-repair kinds', () => {
    expect([...PAGE_REPAIR_KINDS].sort()).toEqual(['links', 'paragraphs', 'review']);
  });
});

describe('shared repair procedure context', () => {
  test('a paragraphs, links and review repair each carry the procedure file once', () => {
    const text = build('write-satellite-batch', batchHandoff('page-repairs.json', [
      { unit_id: 'site-1/page-01', repair: { kind: 'paragraphs' }, path: 'p.md', spec_path: 'b1.json' },
      { unit_id: 'site-1/page-02', repair: { kind: 'links' }, path: 'p2.md', spec_path: 'b2.json' },
      { unit_id: 'site-1/page-03', repair: { kind: 'review' }, path: 'p3.md', spec_path: 'b3.json' },
    ]));
    const procedureText = readFileSync(PROCEDURE, 'utf8').trim();
    expect(occurs(text, procedureText), 'procedure text once for a page-repair batch').toBe(1);
    expect(occurs(text, '## Subroutine: shared/repair-page-procedure')).toBe(1);
  });

  // Criterion 4: the shared procedure carries mechanics only; the writer sees
  // no per-code remedy list — remedies arrive on the brief.
  test('a page-repair context holds no per-code remedy list', () => {
    const text = build('write-satellite-batch', batchHandoff('page-repairs-nocatalog.json', [
      { unit_id: 'site-1/page-01', repair: { kind: 'paragraphs' }, path: 'p.md', spec_path: 'b1.json' },
      { unit_id: 'site-1/page-02', repair: { kind: 'links' }, path: 'p2.md', spec_path: 'b2.json' },
    ]));
    const procedureText = readFileSync(PROCEDURE, 'utf8').trim();
    expect(procedureText, 'the shared file carries no per-code list').not.toContain('Item resolutions');
    expect(text, 'no unrelated code remedy reaches the writer').not.toContain('ranked_list_extra_item');
    expect(text).not.toContain('## Item resolutions');
  });

  test('chrome-only and display-only repairs, creates and review_only items carry no procedure', () => {
    const text = build('write-satellite-batch', batchHandoff('non-page-repairs.json', [
      { unit_id: 'site-1/chrome', unit_type: 'chrome', repair: { kind: 'chrome' }, path: 'c.json', spec_path: 'b.json' },
      { unit_id: 'site-1/display', repair: { kind: 'display' }, path: 'd.json', spec_path: 'b2.json' },
      { unit_id: 'site-1/page-04', unit_type: 'article', spec_path: 'b3.json' },
      { unit_id: 'site-1/page-05', unit_type: 'article', review_only: true, path: 'p.md', spec_path: 'b4.json' },
    ]));
    expect(existsSync(PROCEDURE), 'shared procedure file exists').toBe(true);
    expect(occurs(text, '## Subroutine: shared/repair-page-procedure')).toBe(0);
    expect(occurs(text, readFileSync(PROCEDURE, 'utf8').trim())).toBe(0);
  });
});

describe('emitted code decode', () => {
  test('an assembly-only finding needs a record to compile', () => {
    expect(FINDING_RECORDS).toHaveProperty('evidence_draft_missing');
    const linked = createLinkedRepo('assembly-record-', {
      dirs: ['.claude'],
      links: ['node_modules'],
      realFiles: [RECORDS_REL],
    });
    try {
      const copy: string = join(linked.root, RECORDS_REL);
      const source: string = readFileSync(copy, 'utf8');
      writeFileSync(copy, source.split('\n').filter((line) => !line.trimStart().startsWith('evidence_draft_missing:')).join('\n'));
      const result: ReturnType<typeof spawnSync> = spawnSync(join(linked.root, 'node_modules', '.bin', 'tsc'), [
        '--noEmit', '--strict', '--target', 'ES2022', '--module', 'ESNext',
        '--moduleResolution', 'bundler', '--skipLibCheck', '--esModuleInterop',
        '--types', 'bun', '.claude/skills/write-satellite-content/scripts/assemble-page.ts',
      ], { cwd: linked.root, encoding: 'utf8' });
      expect(result.status).not.toBe(0);
      expect(String(result.stdout) + String(result.stderr)).toContain('evidence_draft_missing');
    } finally {
      linked.cleanup();
    }
  }, SLOW);

  test('a code with no record is a compile-time miss: deleting a record breaks the typecheck', () => {
    const linked = createLinkedRepo('finding-records-', {
      dirs: ['.claude'],
      links: ['node_modules'],
      realFiles: [RECORDS_REL],
    });
    try {
      const copy = join(linked.root, RECORDS_REL);
      const source = readFileSync(copy, 'utf8');
      expect(source).toContain('body_h1');
      // Remove the body_h1 record line: verify-network still emits the code,
      // so the map no longer satisfies the emitted-code union and tsc must
      // fail on this file.
      const mutated = source.split('\n').filter((line) => !line.trimStart().startsWith('body_h1:')).join('\n');
      expect(mutated).not.toBe(source);
      writeFileSync(copy, mutated);
      const tsc = join(linked.root, 'node_modules', '.bin', 'tsc');
      const result = spawnSync(tsc, [
        '--noEmit', '--strict', '--target', 'ES2022', '--module', 'ESNext',
        '--moduleResolution', 'bundler', '--skipLibCheck', '--esModuleInterop',
        '--types', 'bun', VERIFY_REL, RECORDS_REL,
      ], { cwd: linked.root, encoding: 'utf8' });
      expect(result.status, 'typecheck must fail with a deleted record: ' + result.stdout + result.stderr).not.toBe(0);
      expect(result.stdout + result.stderr, 'the failure names the deleted code').toContain('body_h1');
    } finally {
      linked.cleanup();
    }
  }, SLOW);

  test('assemble decodes a produced code strictly: an unknown emitted code throws its name', () => {
    const repo = mkdtempSync(join(tmpdir(), 'finding-records-assemble-'));
    try {
      const siteDir = join(repo, 'net-1', 'site-1', '04-content');
      for (const dir of ['briefs', 'bodies', 'evidence', 'pages']) {
        execFileSync('mkdir', ['-p', join(siteDir, dir)]);
      }
      const geo = {
        target_city: 'Tucson',
        providers: [{
          name: 'Client Co',
          website: { value: 'https://client.example/', source_url: 'https://dossier.example/c', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://dossier.example/city', observed_at: '2026-09-01' },
          google_rating: { value: 4.9, source_url: 'https://dossier.example/r', observed_at: '2026-09-01' },
          google_review_count: null,
          google_business_profile: null,
          facts: [],
        }],
        ranking: { criterion: 'google_rating', direction: 'desc', label: 'top rated', order: ['Client Co'], evidence: [] },
      };
      const brief = {
        _schema_version: '1.0.0',
        site_id: 'site-1',
        slug: 'client-co-review',
        page_kind: 'provider_review',
        url_path: '/client-co-review',
        title: 'Client Co Review',
        schema_payload_path: '02-schema/schema.json',
        dilutors: [],
        proper_noun_allowlist: ['Client Co'],
        provider_context: geo,
        client_name: 'Client Co',
        client_url: 'https://client.example/',
        editorial_identity: {
          identity_id: 'ed-07',
          site_reason: 'Tucson coverage.',
          topic_focus: 'Cooling repair',
          research_method: 'Permit records',
          voice: 'Measured explainer',
        },
        tone_of_voice: 'Measured and plain.',
        temperament: 'neutral',
        writing_instructions: 'Write plainly.',
        voice_seed: { sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 }, formality: 3, clause_depth_target: 2 },
      };
      writeFileSync(join(siteDir, 'briefs', 'client-co-review.json'), JSON.stringify(brief, null, 2) + '\n');
      const body = 'Client Co answers calls across Tucson.\n';
      writeFileSync(join(siteDir, 'bodies', 'client-co-review.body.md'), body);

      // Probe process: mock.module before importing assemble-page so the
      // checker emits a code no record knows. The assemble decode must throw
      // the code's name instead of mapping it anywhere. The evidence draft's
      // bound hash is computed in the probe from the contract's sha256, over
      // the final body assemble builds ('\\n' + session body, nothing
      // injected: the brief carries no client_link).
      const contractUrl = pathToFileURL(join(REPO_ROOT, '.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts')).href;
      const assembleUrl = pathToFileURL(join(REPO_ROOT, '.claude/skills/write-satellite-content/scripts/assemble-page.ts')).href;
      const result = spawnSync(process.execPath, ['-e', `
import { mock } from 'bun:test';
import { writeFileSync } from 'node:fs';
const real = await import(${JSON.stringify(contractUrl)});
writeFileSync(${JSON.stringify(join(siteDir, 'evidence', 'client-co-review.json'))}, JSON.stringify({
  _schema_version: '1.0.0',
  slug: 'client-co-review',
  meta_description: 'Client Co review for Tucson homeowners.',
  anchor_judgments_body_sha256: real.sha256('\\n' + ${JSON.stringify(body)}.trimStart()),
  anchor_judgments: [],
  claim_bindings: [],
  applied_ideas: [],
  refusals: [],
}, null, 2) + '\\n');
mock.module(${JSON.stringify(contractUrl)}, () => ({
  ...real,
  runReviewPageChecks: () => [{ reason: 'unsourced_number', message: 'WILD_NEW_CODE: something moved' }],
}));
const mod = await import(${JSON.stringify(assembleUrl)});
process.exitCode = mod.main([
  ${JSON.stringify(join(siteDir, 'briefs', 'client-co-review.json'))},
  ${JSON.stringify(join(siteDir, 'bodies', 'client-co-review.body.md'))},
]);
`], {
        cwd: repo,
        env: { ...process.env, CLAUDE_PROJECT_DIR: repo, TAMDOMA_TEST_SPEC_ROOT: join(repo, '.spec') },
        encoding: 'utf8',
      });
      expect(result.status, 'assemble exits non-zero on an unknown emitted code: ' + result.stdout + result.stderr).not.toBe(0);
      expect(result.stderr, 'the throw names the decoded code').toContain('WILD_NEW_CODE');
      // Nothing written: the page file must not exist.
      expect(existsSync(join(siteDir, 'pages', 'client-co-review.md'))).toBe(false);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
