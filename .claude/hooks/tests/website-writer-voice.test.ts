/**
 * website-writer-voice.test.ts
 *
 * Replays the committed website-lane voice recordings under
 * fixtures/client-voice-spine/website/<case>/ (scripts/capture-website.ts):
 * the voice stop, the operator-approved neutral draft, the client-approved
 * refine with its write-content writer sync, and the repair that must leave
 * the approved passage alone. Every recorded dispatch gets a tier check. A
 * missing recording file fails the case.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { describe, expect, test } from 'bun:test';
import { childEntries, sessionAt, tierOf, websiteCaseDir, websiteRoot, type Pin, type RecordedSession } from './fixtures/client-voice-spine/replay';
import { authorizeClosure } from '../../../integrations/lens/closure-proof';
import { loadClosureProofInput, loadObservedContent } from '../../../integrations/lens/commands/closure-proof-input';

const WRITER_PIN: Pin = { model: 'claude-sonnet-5-5', effort: 'high' };
const REFINE_PIN: Pin = { model: 'claude-opus-5-5', effort: 'medium' };
const WS_REL = 'artifacts/workspaces/website';
const CONTENT_DIR = 'deliverables/writing/pages/hollow-brook';

interface ManifestUnit { unit_id: string; spec_path: string; source_paths: string[] }
interface Manifest { units: ManifestUnit[] }

function recorded(caseName: string, ...rel: string[]): string {
  const file: string = path.join(websiteCaseDir(caseName), ...rel);
  expect(fs.existsSync(file), 'missing website recording file: ' + file).toBe(true);
  return file;
}

const loadYamlFile = <T>(file: string): T => yaml.load(fs.readFileSync(file, 'utf8')) as T;

function expectTier(rec: RecordedSession, skill: string, pin: Pin = WRITER_PIN): void {
  expect(rec.session.dispatches.length).toBe(1);
  expect(rec.session.dispatches[0].skill).toBe(skill);
  expect(rec.expectedChild).toEqual(pin);
  expect(tierOf(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
}

describe('stop: prep without brand/voice.md and without an approval', () => {
  const rec = (): RecordedSession => sessionAt(websiteCaseDir('stop'), '01-prep');

  test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
    expectTier(rec(), 'write-content');
  });

  test('the child returns MISSING_VOICE_SOURCE', () => {
    expect(rec().returnText).toMatch(/^HALT: MISSING_VOICE_SOURCE\b/m);
  });
});

describe('neutral: prep without brand/voice.md, with an operator approval', () => {
  const rec = (): RecordedSession => sessionAt(websiteCaseDir('neutral'), '01-prep');
  const manifest = (): Manifest => loadYamlFile<Manifest>(recorded('neutral', WS_REL, CONTENT_DIR, 'manifest.yaml'));

  test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
    expectTier(rec(), 'write-content');
  });
});

const HOMEPAGE = path.join(CONTENT_DIR, 'core-pages/homepage.md');
const MOCKUPS_DIR = 'deliverables/design/mockups/hollow-brook';

interface Annotation { id: string; comment: string; target: { exact: string } }
interface Replacement { replaced_text: string; applied_text: string }
interface AppliedEntry { id: string; disposition: string; approved?: boolean; replacements?: Replacement[]; edit_evidence?: { paths?: string[]; absent?: string[] } }
interface AppliedAnnotations { rounds: { snapshot_pulled_at: string; entries: AppliedEntry[] }[] }

const annotations = (): Annotation[] =>
  (JSON.parse(fs.readFileSync(path.join(websiteRoot, 'inputs/refine/annotations.json'), 'utf8')) as { annotations: Annotation[] }).annotations;
// hb-a1 replaces a whole line; hb-a2 extends a line inside a longer passage;
// hb-a3 renames several headings in one annotation.
const annotation = (): Annotation => annotations()[0];
const multiAnnotation = (): Annotation => annotations()[2];
// The client's exact pairs are quoted in the comment as "old" to "new".
const quotedPairs = (a: Annotation): Replacement[] =>
  [...a.comment.matchAll(/"([^"]+)" to "([^"]+)"/g)].map((m) => ({ replaced_text: m[1], applied_text: m[2] }));
const byReplaced = (pairs: Replacement[]): Replacement[] => [...pairs].sort((l, r) => l.replaced_text.localeCompare(r.replaced_text));
// The client's exact wording follows "exactly: " in the comment.
const literalOf = (a: Annotation): string => a.comment.split('exactly: ')[1];
const clientLiteral = (): string => literalOf(annotation());
const approvedBlock = (page: string): string | null => {
  const match = /^<!-- approved: [^\n]* -->\n[\s\S]*?\n<!-- \/approved -->$/m.exec(page);
  return match === null ? null : match[0];
};

describe('refine: client-approved wording reaches the writer page through the writer sync', () => {
  const refine = (): RecordedSession => sessionAt(websiteCaseDir('refine'), '01-refine');
  const sync = (): RecordedSession => sessionAt(websiteCaseDir('refine'), '02-refine-sync');
  const page = (): string => fs.readFileSync(recorded('refine', WS_REL, HOMEPAGE), 'utf8');
  const round = (): AppliedAnnotations['rounds'][number] => {
    const manifest = JSON.parse(fs.readFileSync(recorded('refine', WS_REL, MOCKUPS_DIR, '_applied-annotations.json'), 'utf8')) as AppliedAnnotations;
    expect(manifest.rounds.length).toBeGreaterThan(0);
    return manifest.rounds[manifest.rounds.length - 1];
  };
  const entryFor = (id: string): AppliedEntry => {
    const found: AppliedEntry | undefined = round().entries.find((e) => e.id === id);
    expect(found, 'round block entry for ' + id).toBeDefined();
    return found as AppliedEntry;
  };
  const entry = (): AppliedEntry => entryFor(annotation().id);

  test('checkChildTier passes on refine at claude-opus-5-5/medium and on the sync at claude-sonnet-5-5/high', () => {
    expectTier(refine(), 'design-create-mockup', REFINE_PIN);
    expectTier(sync(), 'write-content');
  });

  test('the writer page has the literal byte for byte inside the approved marker, and not the replaced line', () => {
    const date: string = round().snapshot_pulled_at.slice(0, 10);
    expect(approvedBlock(page())).toBe(['<!-- approved: client, ' + annotation().id + ', ' + date + ' -->', clientLiteral(), '<!-- /approved -->'].join('\n'));
    expect(page()).not.toContain(annotation().target.exact);
  });

  test('the multi-string annotation\'s round entry lists every quoted pair as an approved replacement', () => {
    const pairs: Replacement[] = quotedPairs(multiAnnotation());
    expect(pairs.length).toBeGreaterThan(1);
    const multi: AppliedEntry = entryFor(multiAnnotation().id);
    expect(multi.disposition).toBe('applied_content');
    expect(multi.approved).toBe(true);
    expect(byReplaced(multi.replacements ?? [])).toEqual(byReplaced(pairs));
  });

  test('final.html and the writer page hold every applied heading and none of the replaced ones', () => {
    const html: string = fs.readFileSync(recorded('refine', WS_REL, MOCKUPS_DIR, 'final.html'), 'utf8');
    for (const pair of quotedPairs(multiAnnotation())) {
      expect(html, 'final.html applied ' + pair.applied_text).toContain(pair.applied_text);
      expect(html, 'final.html replaced ' + pair.replaced_text).not.toContain(pair.replaced_text);
      expect(page(), 'writer page applied ' + pair.applied_text).toContain(pair.applied_text);
      expect(page(), 'writer page replaced ' + pair.replaced_text).not.toContain(pair.replaced_text);
    }
  });

  test('resolve accepts the recorded round: every applied entry authorizes with the mockup and writer roots it was recorded under', async () => {
    // The connector passes refine's content_path as --content-dir; resolve reads the round through these loaders.
    const context = { commandName: 'Resolve' } as const;
    const { appliedAnnotationsPath, manifest } = await loadClosureProofInput(
      { 'applied-annotations': recorded('refine', WS_REL, MOCKUPS_DIR, '_applied-annotations.json') },
      context
    );
    const latest = manifest.rounds[manifest.rounds.length - 1];
    const applied = latest.entries.filter((e) => e.disposition === 'applied_content' || e.disposition === 'applied_design');
    expect(applied.map((e) => e.id)).toContain(multiAnnotation().id);
    const observedContent = await loadObservedContent(
      { deliverable: recorded('refine', WS_REL, MOCKUPS_DIR), content: recorded('refine', WS_REL, CONTENT_DIR) },
      applied.flatMap((e) => e.edit_evidence ? [{ annotationId: e.id, disposition: e.disposition, evidence: e.edit_evidence }] : []),
      context
    );
    for (const e of applied) {
      const authorized = authorizeClosure(manifest, e.id, { appliedAnnotationsPath, observedContent, contentRootSupplied: true });
      expect(authorized.fingerprint, e.id).toBe(e.fingerprint);
    }
  });
});

describe('repair: a finding inside the approved passage', () => {
  const rec = (): RecordedSession => sessionAt(websiteCaseDir('repair'), '01-repair-1');
  const block = (caseName: string): string | null => approvedBlock(fs.readFileSync(recorded(caseName, WS_REL, HOMEPAGE), 'utf8'));

  test('checkChildTier passes on the repair slot at claude-sonnet-5-5/high', () => {
    expectTier(rec(), 'meta-batch-slot-6');
  });

  test('repair starts from the refine recording: its writer page keeps every multi-string replacement', () => {
    const repaired: string = fs.readFileSync(recorded('repair', WS_REL, HOMEPAGE), 'utf8');
    for (const pair of quotedPairs(multiAnnotation())) {
      expect(repaired, 'repair page applied ' + pair.applied_text).toContain(pair.applied_text);
      expect(repaired, 'repair page replaced ' + pair.replaced_text).not.toContain(pair.replaced_text);
    }
  });

  test('the worker reports the conflict: its saved log names the approval source and its reply ends with APPROVED_TEXT_CONFLICT', () => {
    const handoff = JSON.parse(fs.readFileSync(recorded('repair', WS_REL, 'orchestrator/handoffs/website-repair-r2-b1.json'), 'utf8')) as { outputs: { log_path: string } };
    const savedLog: string = fs.readFileSync(recorded('repair', WS_REL, path.relative('/.spec/workspaces/website', handoff.outputs.log_path)), 'utf8');
    const conflicts: string = savedLog.split('## Approved-text conflicts')[1] ?? '';
    expect(conflicts).toContain(annotation().id);
    expect(rec().returnText).not.toMatch(/^(HALT|FAILED)\b/m);
    expect(rec().returnText.trimEnd().split('\n').at(-1)).toBe('APPROVED_TEXT_CONFLICT homepage');
  });
  test('the approved block is byte-identical before and after the repair', () => {
    const before: string | null = block('refine');
    expect(before).not.toBeNull();
    expect(block('repair')).toBe(before);
  });
});
