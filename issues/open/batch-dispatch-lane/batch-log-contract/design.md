# Design: batch-log-contract

## Binding decisions, verbatim

### Log naming (issues/chart/batch-dispatch-lane/forks/log-naming.md)
Q1 · Who makes the batch log path valid: the generator script, or the caller through its id-prefix?
2026-09-18 operator: `1a`. The generator builds, normalizes and validates the log basename and refuses to emit any handoff otherwise. Foreclosed: caller-owned prefixes, widening the lane.

### Pending log clear (issues/chart/batch-dispatch-lane/forks/pending-log-clear.md)
Q4 · How does a plain-Markdown batch log clear its pending-read entry: by giving batch logs frontmatter, or by accepting a bounded read that covers the whole file?
2026-09-18 operator: `4a`. Batch logs carry frontmatter like every other log; existing clear rule unchanged. Foreclosed: a second full-file coverage rule, reset, TTL, drop command. Open: measure or skip for harness repeat-Read suppression (Fog).
Measured 2026-09-18 (operator chose `measure`): on this harness, a second Read of a byte-identical file is skipped with "Wasted call — file unchanged since your last Read"; the tool does not run, so PostToolUse never fires. Consequence: a pending entry registered after the agent has already read the final log bytes can never clear through a Read. Mechanism: posttool-read records the content hash of every observed read per path in hook state; when completion registers a pending entry for a log whose current hash equals the last observed read, it registers nothing. No reset, TTL or drop command.
2026-09-18 after measurement: 4a stands, plus the observed-read hash mechanism above so a read that predates registration counts. Fog cleared.

### Leaf review resolutions (issues/chart/batch-dispatch-lane/slots/leaf-merged.md)
- Only a Read satisfying the existing coverage rule records an acknowledgment (R1).
- Acknowledgment check and registration are one `mutateHookStateStrict` mutation (R2). Held disagreement: A hashes the disk bytes the hook reads, the same source as the coverage rule at `posttool-read.ts:37`; B asked to bind to the bytes the tool returned and to test a rewrite between the tool returning and the hook firing. A's form ships; the implementer may switch to hashing the tool result if the hook input carries the full content for covering reads.
- Template field names from `skill-log-template.md:2-10` (R3).
- Test command and fixture corrections (R4). Repair generator log naming and generator-wide preflight/publication separation belong here (R8, R9).

### Excluded here
Read inputs (Q2) belongs to batch-read-inputs, which is blocked by this leaf and validates inside the preflight stage introduced here. Startup permissions (Q3) belongs to batch-startup-permissions. No work-item field and no `allowed-tools` change.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is generate, dispatch, read log, exercised by the generator tests plus hook tests on fixture state; every failure case in criteria 1 and 4 is a mandatory negative test; no secrets; agent-owned, no credential, no `.env` key.

## Leaf architecture
- Owned: `.claude/skills/_shared/scripts/make-batch-handoffs.sh` and `make-repair-handoffs.sh` (basename build and normalization, lane check through the validator, collision check, validate-all-then-write-all control flow replacing the streaming write loop at `make-batch-handoffs.sh:80-112`); `.claude/hooks/tests/batch-scripts.test.ts`; the three batch SKILL.md log sections; `.claude/hooks/posttool/posttool-read.ts` (record `read_acknowledgments[path] = sha256` only when `readCoversLogFrontmatter` is true); `.claude/hooks/infrastructure/hook-state-core.ts` and `hook-state-tracking.ts` (field, and a `setPendingLogReadUnlessAcknowledged(logPath)` helper that hashes the current file inside the same mutation); `.claude/hooks/posttool/skill-completion.ts` (call the helper); tests for each.
- Interface: `read_acknowledgments: Record<normalizedPath, string>` in workspace hook state; written only by posttool-read; read only inside the pending registration mutation; overwritten per path; never enumerated for enforcement.
- Preflight stage: each generator computes every handoff object first, validates ids, log paths and item sets, then writes all files; batch-read-inputs adds its item validation to the same stage.
- Exclusions: no change to lane patterns, coverage thresholds or dead-entry reconciliation.
- Dependencies: none.
