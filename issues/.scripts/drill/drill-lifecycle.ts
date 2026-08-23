import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  createVersionedRunStatus,
  normalizeRepoPath,
  parseIssueState,
  readConfig,
  readRunStatus
} from '../lifecycle';
import { writeRunStatusAtomic } from '../lifecycle/merge-status-reconciliation';
import { parseLifecycleStatusJson } from '../pair-orchestrator/lifecycle-boundary-codec';
import { parseArtifactState, type DriveAction, type ReducerInput } from '../pair-orchestrator/reducer-model';
import {
  IMPLEMENTATION_LANE_SLOT,
  INSPECTOR_1_SLOT,
  reduceDriveableStage
} from '../pair-orchestrator/reducer-stage-policy';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function ordinaryShadowCheckPlan(controlRoot: string, slug: string): readonly DriveAction[] {
  const read = readRunStatus(controlRoot, slug);
  assert('statusState' in read && read.statusState === 'present', `Expected current check status for ${slug}`);
  const boundary = parseLifecycleStatusJson(JSON.stringify(read), `drill target ${slug} status`);
  assert('statusState' in boundary && boundary.statusState === 'present', `Expected parsed check status for ${slug}`);
  const config = readConfig(controlRoot);
  const issueRoot = path.join(controlRoot, activeIssuesRoot(config), slug);
  const statePath = path.join(issueRoot, 'state.yaml');
  const state = parseIssueState(
    fs.readFileSync(statePath, 'utf8'),
    normalizeRepoPath(path.relative(controlRoot, statePath))
  );
  const planPath = path.join(issueRoot, 'implementation', 'plan.md');
  const artifacts = parseArtifactState(
    {
      planningA: '',
      planningB: '',
      planningPlan: '',
      planningAlignment: '',
      implementationA: '',
      implementationB: '',
      implementationPlan: fs.readFileSync(planPath, 'utf8')
    },
    boundary.status
  );
  const input: ReducerInput = {
    phase: state.phase,
    status: boundary.status,
    artifacts,
    implementationSynthGate: 'auto',
    implementationRebuttalGate: 'auto',
    rebuttalRounds: 'auto',
    inspector2: state.inspector_2
  };
  // The check is serialized (O2/D9): the probe walks both rungs — inspector 1 dispatches alone on
  // the fresh cycle, and simulating its recorded verdict yields inspector 2's delta pass — so a
  // shadow still proves both seats dispatchable before enrollment.
  const first = checkActionsForShadow(input);
  assert(
    first.length === 1 && first[0].slot === INSPECTOR_1_SLOT,
    `Expected inspector 1 to open the serialized check for ${slug}`
  );
  const simulated =
    INSPECTOR_1_SLOT === 'a' ? { a: 'not-yet-merge-ready' as const } : { b: 'not-yet-merge-ready' as const };
  const second = checkActionsForShadow({ ...input, status: { ...boundary.status, merge_verdicts: simulated } });
  assert(
    second.length === 1 && second[0].slot === IMPLEMENTATION_LANE_SLOT,
    `Expected inspector 2 to follow inspector 1's recorded verdict for ${slug}`
  );
  return [...first, ...second];
}

export function checkActionsForShadow(input: ReducerInput): readonly DriveAction[] {
  const decision = reduceDriveableStage(input, 'check_review');
  if (decision.kind !== 'dispatch') throw new Error(`Expected ordinary check dispatch, got ${decision.kind}`);
  return decision.actions;
}

export function writeShadowFiles(root: string, slug: string, plan: string): void {
  const config = readConfig(root);
  const issueRoot = path.join(root, activeIssuesRoot(config), slug);
  fs.mkdirSync(path.join(issueRoot, 'implementation'), { recursive: true });
  fs.writeFileSync(path.join(issueRoot, 'implementation', 'plan.md'), plan, 'utf8');
  fs.writeFileSync(path.join(root, activeIssuesRoot(config), `${slug}.md`), opaqueSeed(), 'utf8');
  writeRunStatusAtomic(
    path.join(issueRoot, 'run-status.yaml'),
    createVersionedRunStatus('check.review', {}, undefined)
  );
}

function opaqueSeed(): string {
  return [
    '# Change Intake',
    '',
    '## Expected',
    '',
    'The declared change retains its behavior at the affected boundary.',
    '',
    '## Observed',
    '',
    'The affected boundary is ready for independent inspection.',
    ''
  ].join('\n');
}
