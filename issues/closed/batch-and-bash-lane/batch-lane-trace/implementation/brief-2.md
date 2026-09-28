# Brief 2: batch-lane-trace checker, fixture tests, checksum, package script

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-trace/plan.md` (D5, D7, D8, C5, C7)
Depends on: brief-1 output (`.claude/workflow/scripts/lib/session-trace.ts` with `TraceReceipt`, `GateRecord`, `checkChildTier`, `TranscriptEntry`)

## 1. Goal

Create the checker `.claude/workflow/scripts/check-batch-lane-trace.ts` enforcing the D7 condition set (plan C5), its fixture tests covering the pass case plus all 11 negative cases (plan C7), the surgical checksum entry for the new test file, and the `trace:check-batch-lane` package script.

## 2. Numbered acceptance criteria

1. `check-batch-lane-trace.ts --receipt <path>` exits 0 only when every condition in section 4 holds; otherwise exits 1 with a machine-readable `{"pass":false,"failure":"<name>"}` on stdout naming the first failed condition.
2. Failure names are stable kebab-case, one per condition (e.g. `revision-mismatch`, `no-slot-overlap`, `coverage-duplicate`, `coverage-missing`, `clean-gate-rejected`, `failing-gate-scope`, `repair-scope`, `rerun-rejected`, `stale-gate-evidence`, `artifact-changed`, plus the `checkChildTier` names for tier failures).
3. Fixture tests pass: 1 passing fixture exits 0; 11 negative fixtures each exit non-zero with the expected failure name: unrelated transcript, model mismatch, effort mismatch, non-overlapping slots, duplicate unit, missing unit, repair naming a second unit, stale gate evidence, gate passed after mutation, artifact changed after capture, revision mismatch.
4. Each negative case lives in the test file bearing its name (grep `<failure-name>` in the test file hits that case).
5. `trace:check-batch-lane` in `package.json` runs the checker; `bun run trace:check-batch-lane -- --receipt <path>` works.
6. `.claude/hooks/checksums.json` gains exactly one entry for the new test file via the exported `generateChecksum` (no full regen); `hooks:typecheck`, the new test file, `hooks:parity` and `contracts:verify` pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/lib/session-trace.ts` (brief-1 output: receipt, gate and tier-check shapes)
- `.claude/workflow/scripts/check-slot-scratch-run.ts` (CLI/artifact pattern to copy; keep this checker simpler: stdout result only, no artifact file)
- `.claude/workflow/scripts/check-effort-guard-live.ts` (multi-condition checker pattern)
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` (fixture-builder plus spawn-checker test pattern to copy: `mkdtemp`, write fixture, `Bun.spawnSync(['bun', checker, ...])`, assert code)
- `.claude/hooks/scripts/generate-checksums.ts` (exports `generateChecksum`; surgical single-entry update only)
- Copy this pattern: programmatic fixtures in temp dirs with small builder helpers, one test per failure name.

## 4. Change list and needed interfaces

Files: new `.claude/workflow/scripts/check-batch-lane-trace.ts`; new `.claude/hooks/tests/check-batch-lane-trace.test.ts`; edit `.claude/hooks/checksums.json` (one entry); edit `package.json` (one script). No other files.

Receipt: `TraceReceipt<BatchLaneTraceExtension>` where the extension is:

```ts
export interface BatchLaneTraceExtension {
  workspace: string;
  manifest_path: string;
  assignments_path: string;
  units: string[];
  batches: { batch_id: string; handoff_path: string; unit_ids: string[]; slot: string }[];
  slot_events: { slot: string; session_id: string; agent_id: string; dispatched_at: string; stopped_at: string }[];
  overlap: { overlap_start: string; overlap_end: string };
  mutation: { unit_id: string; path: string; description: string; before_sha256: string; after_sha256: string };
  repair_handoff_path: string;
  artifact_sha256: Record<string, string>;
}
```

Define this interface in the checker file and export it (the trace script in brief-3 imports it from there). `pinned_tier` is read from the receipt as `extension.pinned_tier: { model: string; effort: string; source: string }`; declare it in the interface too.

Check order and conditions (first failure wins):

1. `revision-mismatch`: `receipt.source_revision` equals `git -C <defaultRoot()> rev-parse HEAD` (trimmed).
2. `shape-invalid`: `sessions`/`gates`/`extension` present; exactly 3 gates; exactly 5 batches; exactly 5 slot_events; mutation unit listed in `units`.
3. `no-slot-overlap`: `max(slot_events.dispatched_at) < min(slot_events.stopped_at)` via `Date.parse`; also require the recorded `overlap` window to equal that max/min pair, else `overlap-mismatch`.
4. Coverage: read each batch `handoff_path` JSON (`work.items[].unit_id`) and the manifest YAML at `manifest_path` (`units[].unit_id`); `coverage-duplicate` when any unit appears twice across initial handoffs; `coverage-missing` when the handoff union differs from the manifest set. Parse YAML with the installed `js-yaml`.
5. `slot-worker-mismatch`: every initial batch handoff has `skill === 'write-batch'`.
6. Gates: `gates[0].accepted` true else `clean-gate-rejected`; `gates[1].accepted` false with `repair_unit_ids` exactly `[mutation.unit_id]` else `failing-gate-scope`; `gates[2].accepted` true else `rerun-rejected`.
7. `stale-gate-evidence`: for each gate, the JSON envelope at `repairs_path` has `gate_handoff_id === gate.gate_handoff_id`; `gates[1]` envelope `repairs[].unit_id` equals `[mutation.unit_id]` (else `failing-gate-scope`).
8. `repair-scope`: the JSON handoff at `repair_handoff_path` has `work.items[].unit_id` exactly `[mutation.unit_id]`.
9. Tier: for every dispatch in every session, parse the JSONL transcript at `child_transcript_path` and run `checkChildTier(dispatch, {path, entries}, {model, effort} from extension.pinned_tier)`; return its failure on the first failing dispatch.
10. `artifact-changed`: sha256 of every file in `artifact_sha256` matches its recorded value.

Fixture builder guidance: one `writePassingFixture()` producing receipt plus manifest YAML, 5 batch handoffs, repair handoff, 3 gate envelopes, tiny JSONL transcripts (one user plus one assistant entry at `claude-opus-5-5`/`medium`), and one hashed artifact file; each negative test mutates one copy. Timestamps: overlapping ISO strings for pass (e.g. dispatches `10:00:0<i>`, stops `10:05:0<i>`); non-overlap by moving one stop before another dispatch. Passing fixture `source_revision` is the live HEAD read at test setup.

## 5. Do-not, reasons and exceptions

- Do not invent receipt fields or rename D7 conditions: the trace script in brief-3 builds this exact shape; exception is a mismatch return with evidence, never a unilateral change.
- Do not write an artifact file: stdout result plus exit code is the contract; the checker's callers capture stdout.
- Do not regenerate the whole checksums file: upstream drift would pollute the diff; update only the new test file's entry.
- Do not modify `lib/session-trace.ts` or the slot-scratch scripts: owned by brief-1; exception is a mismatch with evidence.
- Do not weaken any condition to make fixtures pass: each condition maps to a done-criterion; exception is a revised brief from B.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because the receipt shape is a cross-brief contract and the checks are the acceptance bar; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; derive the test file's fixture builder and 12 test cases from criteria 1-3 before writing the checker (criterion 3, 4).
2. Write the checker (criterion 1, 2); run the new test file for red/green per case.
3. Add the package script (criterion 5) and the surgical checksum entry (criterion 6).
4. Run the section-7 commands; paste results in the report.

Advisory size: about 4 files and under 20 turns (the test file costs several read/edit/test cycles). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order:

```bash
bun run hooks:typecheck
bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. No live sessions are owed by this brief; all verification is fixture-based.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
