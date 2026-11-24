// Brief 2, criteria 2-5: --from-recorded-intent approves on full match and
// consumes the intent once; first differences, caps rules, and every crash
// rerun state refuse or no-op as named. Runs the real approve script as a
// subprocess (D9); isCheckpointPending is exercised through gate state.

import { describe, expect, test } from 'bun:test';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createFixture, GATE_PHASE_INDEX, INTENT_RECORDED_AT, treeDigest, v2PhaseIndex, type DiscardFixture } from './fixture';

// Post-reject state: site-1 already discarded, site-2 still open carrying the
// cycle's rebuilt bytes. Mirrors the concrete scenario: intent recorded at
// reject time, run sits at network-human-gate with a fresh review envelope.
async function readyForIntentApproval(options?: { newDomainSites?: string[]; recordedAt?: string }): Promise<DiscardFixture> {
  const fix = await createFixture({
    openSites: ['site-2'],
    closedSites: ['site-1'],
    newDomainSites: options?.newDomainSites
  });
  await fix.rebuildCycleSite('site-2');
  await fix.recordGateIntent({ recordedAt: options?.recordedAt });
  await fix.rereview();
  fix.writeGate();
  fix.writeGatePhase();
  return fix;
}

const intentOf = (fix: DiscardFixture): unknown =>
  (fix.readLedger().update_cycles as { gate_intent: unknown }[]).at(-1)?.gate_intent;

describe('approve --from-recorded-intent', () => {
  test('approves on full match, consumes the intent in the same run, and a rerun is a no-op success', async () => {
    const fix = await readyForIntentApproval();
    try {
      fix.stampGate('Proceed with the recorded decision');
      expect(fix.readGate()?.prompt_stamp, 'gate has a prompt stamp before intent approval').toBeDefined();
      const result = fix.runApproveIntent();
      expect(result.code).toBe(0);
      expect(result.stdout).toContain('DONE');
      expect(fix.readGate()).toBeNull();
      expect(intentOf(fix)).toBeNull();
      expect(fix.readLedger().current_state).toBe('approved');
      const state = readFileSync(fix.stateMdPath(), 'utf8');
      expect(state).toContain('per-site-domain-purchase');
      // gate-approval-one-rule criterion 2: the outcome records the intent
      // timestamp in place of a prompt stamp.
      const outcomes = JSON.parse(readFileSync(fix.hookStatePath(), 'utf8')) as {
        checkpoint_outcomes?: Record<string, {
          phase?: string;
          outcome?: string;
          prompt_stamp?: unknown;
          recorded_intent?: { recorded_at?: string };
        }>;
      };
      const outcome = Object.values(outcomes.checkpoint_outcomes ?? {}).find((entry) => entry.phase === 'network-human-gate');
      expect(outcome?.outcome, 'approved outcome recorded').toBe('approved');
      expect(outcome?.recorded_intent?.recorded_at, 'the outcome records the intent in place of a stamp').toBe(INTENT_RECORDED_AT);
      expect(outcome?.prompt_stamp, 'an intent approve writes no prompt stamp').toBeUndefined();

      const digest = treeDigest(fix.project.root);
      const rerun = fix.runApproveIntent();
      expect(rerun.code).toBe(0);
      expect(rerun.stdout).toContain('DONE');
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('absent intent with no pending gate is a silent no-op', async () => {
    const fix = await createFixture({ openSites: ['site-2'], closedSites: ['site-1'] });
    try {
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).toBe(0);
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('a pending gate without an intent refuses GATE_INTENT_MISSING and writes nothing', async () => {
    const fix = await createFixture({ openSites: ['site-2'], closedSites: ['site-1'] });
    try {
      await fix.rebuildCycleSite('site-2');
      await fix.rereview();
      fix.writeGate();
      fix.writeGatePhase();
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('GATE_INTENT_MISSING');
      expect(result.stderr).toContain('network_id=' + fix.networkId);
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(fix.readGate()?.status).toBe('awaiting_user');
    } finally {
      fix.project.cleanup();
    }
  });

  test('site-set drift refuses GATE_INTENT_MISMATCH naming the sets and writes nothing', async () => {
    const fix = await readyForIntentApproval();
    try {
      // Re-open site-1's cycle entry so the open set no longer matches intent.
      const ledger = fix.readLedger();
      const cycles = ledger.update_cycles as { sites: { site_id: string; state: string }[] }[];
      cycles[0].sites.find((site) => site.site_id === 'site-1')!.state = 'open';
      fix.writeLedger(ledger);
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('GATE_INTENT_MISMATCH');
      expect(result.stderr).toContain('site-1');
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(fix.readGate()?.status).toBe('awaiting_user');
    } finally {
      fix.project.cleanup();
    }
  });

  test('hash drift refuses GATE_INTENT_MISMATCH naming the site and writes nothing', async () => {
    const fix = await readyForIntentApproval();
    try {
      await fix.recordGateIntent({ distDriftSites: ['site-2'] });
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('GATE_INTENT_MISMATCH');
      expect(result.stderr).toContain('site_id=site-2');
      expect(result.stderr).toContain(join(fix.siteRoot('site-2'), '07-build'));
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(fix.readGate()?.status).toBe('awaiting_user');
    } finally {
      fix.project.cleanup();
    }
  });

  test('a failing re-review envelope refuses with the envelope error and leaves gate plus intent', async () => {
    const fix = await readyForIntentApproval();
    try {
      await fix.rereview({ failSites: ['site-2'] });
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('SATELLITE_APPROVAL_REVIEW_FAILING');
      expect(result.stderr).toContain('site-2');
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(fix.readGate()?.status).toBe('awaiting_user');
      expect(intentOf(fix)).not.toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });

  test('a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING', async () => {
    const fix = await readyForIntentApproval({ newDomainSites: ['site-2'] });
    try {
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('PURCHASE_CAPS_MISSING');
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(fix.readGate()?.status).toBe('awaiting_user');
      expect(intentOf(fix)).not.toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });

  for (const [label, args] of [
    ['caps flags with the intent flag', ['--max-network-spend', '100', '--max-account-spend', '50']],
    ['a valueless network cap with the intent flag', ['--max-network-spend']],
    ['a valueless account cap with the intent flag', ['--max-account-spend']]
  ] as const) {
    test(`${label} halt FROM_RECORDED_INTENT_TAKES_NO_CAPS before any write`, async () => {
      const fix = await readyForIntentApproval();
      try {
        fix.stampGate('Proceed with the recorded decision');
        const digest = treeDigest(fix.project.root);
        const result = fix.runApproveIntent([...args]);
        expect(result.stderr).toContain('FROM_RECORDED_INTENT_TAKES_NO_CAPS');
        expect(result.code).not.toBe(0);
        expect(treeDigest(fix.project.root)).toBe(digest);
      } finally {
        fix.project.cleanup();
      }
    });
  }

  test('crash rerun: approved gate plus set intent consumes exactly once, then reruns succeed silently', async () => {
    const fix = await readyForIntentApproval();
    try {
      // Simulate the crash window: approve deleted the gate file, the run
      // advanced past the gate, intent still recorded.
      rmSync(fix.hookStatePath(), { force: true });
      fix.writeGatePhase({ phaseIndex: v2PhaseIndex('per-site-domain-purchase'), phase: 'per-site-domain-purchase', enteredAtMs: Date.now() });
      const result = fix.runApproveIntent();
      expect(result.code).toBe(0);
      expect(intentOf(fix)).toBeNull();
      const digest = treeDigest(fix.project.root);
      const rerun = fix.runApproveIntent();
      expect(rerun.code).toBe(0);
      expect(treeDigest(fix.project.root)).toBe(digest);
    } finally {
      fix.project.cleanup();
    }
  });

  test('an approved gate with the run still at the gate refuses INTENT_CONSUME_BLOCKED', async () => {
    const fix = await readyForIntentApproval();
    try {
      // Gate file deleted but state.md never advanced past the gate, so the
      // consume step cannot prove this approval cycle completed.
      rmSync(fix.hookStatePath(), { force: true });
      fix.writeGatePhase({ phaseIndex: GATE_PHASE_INDEX, phase: 'network-human-gate', enteredAtMs: 1 });
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('INTENT_CONSUME_BLOCKED');
      expect(intentOf(fix)).not.toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });

  test('a stopped gate with a recorded intent refuses INTENT_GATE_STOPPED', async () => {
    const fix = await readyForIntentApproval();
    try {
      fix.writeGate('stopped');
      const digest = treeDigest(fix.project.root);
      const result = fix.runApproveIntent();
      expect(result.code).not.toBe(0);
      expect(result.stderr).toContain('INTENT_GATE_STOPPED');
      expect(treeDigest(fix.project.root)).toBe(digest);
      expect(intentOf(fix)).not.toBeNull();
    } finally {
      fix.project.cleanup();
    }
  });
});

describe('isCheckpointPending (D6)', () => {
  test('treats awaiting_user as pending, stopped and absent as not', async () => {
    const { isCheckpointPending } = await import('../../admin-satellite-approve/scripts/resolve-gate');
    const fix = await createFixture({ openSites: [] });
    try {
      expect(isCheckpointPending(fix.readGate())).toBe(false);
      fix.writeGate('stopped');
      expect(isCheckpointPending(fix.readGate())).toBe(false);
      fix.writeGate('awaiting_user');
      expect(isCheckpointPending(fix.readGate())).toBe(true);
    } finally {
      fix.project.cleanup();
    }
  });
});
