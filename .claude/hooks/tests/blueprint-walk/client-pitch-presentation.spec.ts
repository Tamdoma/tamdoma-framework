// client-pitch-presentation row of the blueprint-essentials walk (leaf
// blueprint-walk-rows).
//
// The copy and outline are real recorded producer output: the client-voice-spine
// stage-4 pitch recording's accepted pitch-copy.json plus the committed
// pitch-outline and source-manifest inputs. The assembled project is the union
// of dev-create-pitch's own gate pass fixtures (motion mount, motion coverage,
// clean rendered HTML), so the assemble-phase blocking gates execute against
// real project content. The publish package is the atomic-publish shape:
// section copy embedded with one hyperframes-player per approved clip, plus
// the narration manifest and clip files the render and synthesis phases wrote.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  type WalkRowDef,
  type WalkRoot
} from './driver';

// Per-row stub state: script-execution's stub blepsis writes one shared
// tmp file by default, and parallel lane rows race it; isolate per spec.
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-client-pitch-presentation.json';


const row: WalkRowDef = {
  workspace: 'pitch',
  blueprint: 'client-pitch-presentation',
  bindings: {
    pitch_id: 'northgate-hollow-brook',
    client_slug: 'hollow-brook',
    genre: 'audit'
  },
  inputs: {
    // dev-create-pitch's stable identity inputs across every route.
    'dev-create-pitch:*:pitch_id': 'northgate-hollow-brook',
    'dev-create-pitch:*:client_slug': 'hollow-brook',
    'dev-create-pitch:*:genre': 'audit',
    'dev-create-pitch:*:output_root': '/pitch/hollow-brook/',
    'dev-create-pitch:setup:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:outline:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:narration-synthesis:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:composition:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:render:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:assemble:business_data_path': '/.spec/shared/business/',
    'dev-create-pitch:publish:business_data_path': '/.spec/shared/business/',
    // The recorded agency business snapshot accumulates at the shared root.
    'dev-create-pitch:setup:business_fixture': { fixtureDir: 'business', into: 'business' },
    // The assemble phase gates read the project path the gate binding
    // declares; the staged project is the skill's own pass fixtures.
    'dev-create-pitch:*:project_path': { fixtureDir: 'project' },
    // The approved outline: the recorded approved outline plus the source
    // manifest the copy drafts from.
    'write-draft-pitch-copy:-:pitch_outline_path': { fixture: 'inputs/pitch-outline.json' },
    'write-draft-pitch-copy:-:source_manifest_path': { fixture: 'inputs/source-manifest.json' },
    'write-draft-pitch-copy:-:business_data_path': '/.spec/shared/business/',
    'write-draft-pitch-copy:-:output_path': '/pitch/hollow-brook/copy/pitch-copy.json',
    // The review carries the writer's handoff as its review object: the
    // walk's deterministic handoff path for the pitch-copy phase.
    'write-review-copy:pitch:writer_brief_path': '/.claude/skills/write-draft-pitch-copy/SKILL.md',
    'write-review-copy:pitch:business_data_path': '/.spec/shared/business/',
    'write-review-copy:pitch:phase_handoff_path': '/.spec/orchestrator/handoffs/walk-client-pitch-presentation-pitch-copy-review.json',
    'write-review-copy:pitch:previous_phase_handoff_path': '/.spec/orchestrator/handoffs/walk-client-pitch-presentation-pitch-copy.json',
    // The deploy handoff build-deploy-handoff writes: every input the pitch
    // variant of dev-cf-pages-deploy declares.
    'dev-cf-pages-deploy:per-pitch:deploy_mode': 'pitch',
    'dev-cf-pages-deploy:per-pitch:pitch_id': 'northgate-hollow-brook',
    'dev-cf-pages-deploy:per-pitch:pitch_root': '/pitch/hollow-brook/',
    'dev-cf-pages-deploy:per-pitch:pitch_deploy_mode': 'subdomain',
    'dev-cf-pages-deploy:per-pitch:target_project_name': 'pitch-hollow-brook',
    'dev-cf-pages-deploy:per-pitch:hosting_account_label': 'ops-main',
    'dev-cf-pages-deploy:per-pitch:cf_account_id_env': 'CF_ACCOUNT_ID',
    'dev-cf-pages-deploy:per-pitch:cf_api_token_env': 'CF_API_TOKEN',
    'dev-cf-pages-deploy:per-pitch:target_host': 'pitch.hollow-brook.example.test'
  },
  outputsPatches: {
    // write-review-copy's supersede machinery reads the review handoff's
    // outputs.deliverable_dir; the pitch lane's deliverables root.
    'write-review-copy:pitch:deliverable_dir': '/.spec/workspaces/pitch/deliverables/writing/walk-pitch-review/'
  },
  stepFiles: {
    // The approved copy at the writer output path inside the pitch-copy
    // dispatch window: the recorded accepted pitch-copy.json.
    'pitch-copy': {
      'pitch/hollow-brook/copy/pitch-copy.json': '__fixture:inputs/pitch-copy.json'
    },
    // The publish package the atomic flip puts live inside the publish
    // dispatch window: assembled copy, approved clips, narration manifest.
    'publish': Object.fromEntries(
      [
        'index.html',
        'copy.json',
        'outline.json',
        '_headers',
        'clips/hook-intro-s1.mp4',
        'clips/talking-points-reveal-s2.mp4',
        'clips/talking-points-reveal-s3.mp4',
        'clips/cta-outro-s4.mp4',
        'narration/manifest.json',
        'narration/s1.txt',
        'narration/s2.txt',
        'narration/s3.txt',
        'narration/s4.txt'
      ].map((name) => ['pitch/hollow-brook/' + name, '__fixture:pitch-root/' + name])
    )
  }
};

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('client-pitch-presentation chain reaches completion through the real machinery', (): void => {
  const { records, finalState, rejectedInputs } = runWalkRow(row);
  expect(rejectedInputs).toHaveLength(1);
  expect(rejectedInputs[0].schemaValid).toBe(false);
  expect(rejectedInputs[0].completionOutcome).toBeNull();
  for (const record of records) {
    if (record.kind === 'skill') {
      expect(record.outputRefusal?.completionCode).toBe('NO_LOG');
      expect(record.outputRefusal?.advanceStatus).toBe('refused');
    }
    console.log('[' + record.phase + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes,
      errors: record.schemaErrors
    }));
    expect(record.schemaErrors, record.phase + ' schema errors').toEqual([]);
    if (record.kind === 'skill') {
      expect(record.resolvedSkill, record.phase + ' skill resolves').toBe(true);
      expect(record.schemaValid, record.phase + ' schema valid').toBe(true);
      expect(record.completionOutcome, record.phase + ' completion').toBe('passed');
    }
  }
  expect(finalState.phase).toBe('completed');

  // Essentials: outline, composition, render and assemble are checkpoints —
  // each stops the chain and refuses advance until the operator approval
  // path resolves it, so the publish package can only assemble approved
  // outline, composition and rendered clips.
  for (const phaseName of ['outline', 'composition', 'render', 'assemble']) {
    const record = records.find((r) => r.phase === phaseName);
    expect(record?.checkpointStopped, phaseName + ' gate stopped the chain').toBe(true);
    expect(record?.notes.some((note) => note.includes('checkpoint approval: resolved')), phaseName + ' approval resolution').toBe(true);
  }

  // The assemble-phase blocking gates executed against the real project
  // content: motion mount, motion coverage and markdown leak all ran.
  const assemble = records.find((r) => r.phase === 'assemble');
  expect(assemble?.notes.some((note) => note.includes('gates ran') && note.includes('pitch-motion-mount'))).toBe(true);
  expect(assemble?.notes.some((note) => note.includes('gates ran') && note.includes('markdown-leak-dist-pitch'))).toBe(true);

  // The approved copy and clips reach the publish package: the recorded
  // pitch-copy sits at the writer output path and the published root embeds
  // that copy plus one hyperframes-player per approved clip.
  const copy = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), 'pitch/hollow-brook/copy/pitch-copy.json'), 'utf8')
  ) as { sections: { id: string; clip_kind: string }[] };
  const publishedHtml = fs.readFileSync(path.join(process.cwd(), 'pitch/hollow-brook/index.html'), 'utf8');
  expect(publishedHtml).toContain('noindex, nofollow');
  for (const section of copy.sections) {
    expect(publishedHtml).toContain('id="' + section.id + '"');
    expect(publishedHtml).toContain('hyperframes-player');
    expect(fs.existsSync(
      path.join(process.cwd(), 'pitch/hollow-brook/clips', section.clip_kind + '-' + section.id + '.mp4')
    )).toBe(true);
  }

  // The deploy handoff binds exactly what finalize/build-deploy-handoff
  // writes: pitch deploy mode, the published root, the project and host.
  const deployHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-client-pitch-presentation-deploy.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(deployHandoff.inputs.deploy_mode).toBe('pitch');
  expect(deployHandoff.inputs.pitch_root).toBe('/pitch/hollow-brook/');
  expect(deployHandoff.inputs.pitch_deploy_mode).toBe('subdomain');
  expect(deployHandoff.inputs.target_host).toBe('pitch.hollow-brook.example.test');
});
