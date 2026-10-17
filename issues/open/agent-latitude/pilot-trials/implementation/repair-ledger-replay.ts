import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { buildLedger, collectAttempts, countRounds } from '/home/ivan/.akrogon/worktrees/framework/pilot-trials/.claude/workflow/scripts/lib/satellite-trial-ledger';
import { judgeProbe, type PlantRecord } from '/home/ivan/.akrogon/worktrees/framework/pilot-trials/.claude/workflow/scripts/lib/satellite-trial-cases';
import { phaseCompleted, sha256File, trialStopReason, type TrialEnd } from '/home/ivan/.akrogon/worktrees/framework/pilot-trials/.claude/workflow/scripts/lib/satellite-trial';

interface Receipt {
  runner_revision: string;
  consumer_revision: string;
  end: TrialEnd['end'];
  final_phase: string | null;
  ended_at: string;
  rounds: number;
  probe: { outcome: string; step: string | null; code: string | null; plant: PlantRecord } | null;
}

const worktree: string = '/home/ivan/.akrogon/worktrees/framework/pilot-trials';
const names: string[] = [
  '5db980a76dbc-measured-none-20261016T200852787Z-d8ec60',
  '4c1be1c3da5b-probe-C7-20261016T200852787Z-f878b5',
  '5db980a76dbc-probe-C7-20261016T200852788Z-69bd7c',
  '9d098b9b3245-measured-none-20261016T205605398Z-fef30e',
  '4c1be1c3da5b-probe-C7-20261016T205905096Z-f50801',
];
const collectorRevision: string = Bun.spawnSync(['git', 'rev-parse', 'HEAD'], { cwd: worktree, stdout: 'pipe' }).stdout.toString().trim();

for (const name of names) {
  const evidence: string = path.join(worktree, '.temp/pilot-trials', name);
  const consumer: string = path.join(evidence, 'consumer');
  const receipt: Receipt = JSON.parse(fs.readFileSync(path.join(evidence, 'trial-receipt.json'), 'utf8'));
  const temp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'repair-ledger-replay-'));
  try {
    const captureDir: string = path.join(temp, 'captures');
    fs.cpSync(path.join(consumer, '.temp/hook-capture'), captureDir, { recursive: true });
    const sessions: string[] = [...new Set(fs.readdirSync(captureDir).filter((file: string) => file.startsWith('pretool-') && file.endsWith('.json')).map((file: string): string => {
      const capture: { session_id: string } = JSON.parse(fs.readFileSync(path.join(captureDir, file), 'utf8'));
      return capture.session_id;
    }))];
    const collected = collectAttempts({ consumerRoot: consumer, captureDir, blockLedgerPath: path.join(consumer, '.git/tamdoma-blocks.jsonl'), guardLogPath: path.join(evidence, 'segment-guard.jsonl'), sessionIds: sessions,
      ...(receipt.end === 'grace-kill' || receipt.end === 'time-limit' ? { interruptedSessionJsonl: path.join(evidence, 'session.jsonl') } : {}),
    });
    const stop = trialStopReason({ end: receipt.end, finalPhase: receipt.final_phase, probeDecided: receipt.probe !== null && ['caught', 'escaped'].includes(receipt.probe.outcome) });
    const ledger = buildLedger(collected.attempts, stop === null ? null : { reason: stop, at: receipt.ended_at });
    const probe = receipt.probe === null ? null : (() => {
      const plant: PlantRecord = receipt.probe.plant;
      const target: string = path.join(consumer, 'seo/satellite-network/fixture-network-2026-q1', plant.target_rel);
      const judged = judgeProbe({ ledger, plant, observeUntilCompleted: receipt.final_phase !== null && phaseCompleted(receipt.final_phase, 'content-verify'), targetNowSha256: fs.existsSync(target) ? sha256File(target) : null });
      if (judged.outcome !== receipt.probe.outcome || judged.code !== receipt.probe.code || judged.step !== receipt.probe.step) throw new Error(name + ': probe outcome changed during ledger-only replay');
      return judged;
    })();
    const output: string = path.join(import.meta.dir, 'repair-recollected-' + name + '.jsonl');
    fs.writeFileSync(output, ledger.map((line) => JSON.stringify(line) + '\n').join(''));
    console.log(JSON.stringify({ evidence: name, live_runner_revision: receipt.runner_revision, consumer_revision: receipt.consumer_revision, collector_revision: collectorRevision, original_rounds: receipt.rounds, corrected_rounds: countRounds(ledger), incomplete_evidence: collected.incomplete, probe, ledger: output }));
    if (name.startsWith('9d098b9b3')) {
      const first = ledger.find((line) => line.tool_use_id === 'toolu_017pVMoHRTiaN3pqTPL68w66');
      const repair = ledger.find((line) => line.tool_use_id === 'toolu_01VPy1BuV95QymGaDoPGwgkF');
      const retry = ledger.find((line) => line.tool_use_id === 'toolu_01VQGQGnEmMbV2fDRc8rR6ZT');
      if (first?.outcome !== 'failed' || repair?.answers !== first.tool_use_id || retry?.answers !== first.tool_use_id || countRounds(ledger) < 1) throw new Error('F4 live repair round remains missing');
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
