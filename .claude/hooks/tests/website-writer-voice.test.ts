/**
 * website-writer-voice.test.ts
 *
 * Replays the committed website-lane voice recordings under
 * fixtures/client-voice-spine/website/<case>/ (scripts/capture-website.ts):
 * the voice stop and the operator-approved neutral draft. Every recorded
 * dispatch gets a tier check. A missing recording file fails the case.
 *
 * The refine and repair cases are test.todo: the live mockup-refine run was
 * refused the write-back to the writer page by the declared-output window,
 * so no approved block exists for refine or repair to replay.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { describe, expect, test } from 'bun:test';
import { sessionAt, tierOf, websiteCaseDir, type RecordedSession } from './fixtures/client-voice-spine/replay';

const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const NEUTRAL_APPROVAL = 'operator, 2026-10-09, approved a plain neutral draft for the website fixture run';
const WS_REL = 'artifacts/workspaces/website';
const SPEC_DIR = 'context/writing/hollow-brook/unit-specs';
const CONTENT_DIR = 'deliverables/writing/pages/hollow-brook';

interface ManifestUnit { unit_id: string; spec_path: string; source_paths: string[] }
interface Manifest { units: ManifestUnit[] }
interface UnitSpec { inputs: { voice: { sources: string[]; neutral_draft_approval: string | null } } }

function recorded(caseName: string, ...rel: string[]): string {
  const file: string = path.join(websiteCaseDir(caseName), ...rel);
  expect(fs.existsSync(file), 'missing website recording file: ' + file).toBe(true);
  return file;
}

const loadYamlFile = <T>(file: string): T => yaml.load(fs.readFileSync(file, 'utf8')) as T;

function expectTier(rec: RecordedSession, skill: string): void {
  expect(rec.session.dispatches.length).toBe(1);
  expect(rec.session.dispatches[0].skill).toBe(skill);
  expect(rec.expectedChild).toEqual(WRITER_PIN);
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

  test('no unit spec, published assignments or manifest exists', () => {
    const ws: string = recorded('stop', WS_REL);
    const specDir: string = path.join(ws, SPEC_DIR);
    // The driver seeds the candidate stub (batches: []) before prep; it is not prep output.
    const specFiles: string[] = fs.existsSync(specDir)
      ? fs.readdirSync(specDir).filter((name) => name !== '_batch-assignments.candidate.yaml')
      : [];
    expect(specFiles).toEqual([]);
    expect(fs.existsSync(path.join(ws, CONTENT_DIR, 'manifest.yaml'))).toBe(false);
  });
});

describe('neutral: prep without brand/voice.md, with an operator approval', () => {
  const rec = (): RecordedSession => sessionAt(websiteCaseDir('neutral'), '01-prep');
  const manifest = (): Manifest => loadYamlFile<Manifest>(recorded('neutral', WS_REL, CONTENT_DIR, 'manifest.yaml'));

  test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
    expectTier(rec(), 'write-content');
  });

  test('every spec has sources: [] and the approval string, and every unit reads no business file', () => {
    const units: ManifestUnit[] = manifest().units;
    expect(units.length).toBe(4);
    for (const unit of units) {
      const spec: UnitSpec = loadYamlFile<UnitSpec>(recorded('neutral', WS_REL, path.relative('/.spec/workspaces/website', unit.spec_path)));
      expect(spec.inputs.voice.sources, unit.unit_id).toEqual([]);
      expect(spec.inputs.voice.neutral_draft_approval, unit.unit_id).toBe(NEUTRAL_APPROVAL);
      expect(unit.source_paths, unit.unit_id).toEqual([]);
    }
  });

  test('the prep log names the approval', () => {
    const log: string = fs.readFileSync(recorded('neutral', WS_REL, 'logs/writing/write-content/2026-10-09-hollow-brook-neutral-prep.md'), 'utf8');
    expect(log).toContain(NEUTRAL_APPROVAL);
  });
});

describe('refine and repair', () => {
  test.todo('refine: blocked until the mockup-refine declared-output window covers the paired writer page (orchestrator-write refused the Step 7 write-back)');
  test.todo('repair: blocked on refine, which must first produce the approved block the repair finding targets');
});
