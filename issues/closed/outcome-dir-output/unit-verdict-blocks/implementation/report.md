# Implementation report: unit-verdict-blocks

## Result

All six done-criteria proven green on the final head `7e022facba`. No operator blockers, no paid operations, no grants consumed.

## Criterion proofs

| Criterion | Proof | Evidence |
|---|---|---|
| 1. Directory output blocks the verdict with the unit and directory named; sibling units record | T-A in `unit-verdict-blocks.test.ts` | `check green-unit-verdict-blocks-v3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-green-unit-verdict-blocks-v3-1795578427879-1693542.log` |
| 2. Corrected-log recheck prints completed, step commit holds every unit output, phase closes; uncorrected blocked record admits re-dispatch | T-I1, T-I0 in the same file | same log |
| 3. Missing output blocks naming the unit and path, no step commit, no progression | T-B in the same file | same log |
| 4. Evaluator throw blocks with the thrown message, no hard break | T-C in the same file | same log |
| 5. Log-failed unit with a directory output records failed, other units record, nothing raised | T-F1 (plus T-F2..T-F5 directory-read shapes, T-G1..T-G3 store rule) in `unit-outcomes.test.ts` | `check green-unit-outcomes-eval-v2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-green-unit-outcomes-eval-v2-1795578512630-1712698.log` |
| 6. Missing output delivered under an unchanged log closes through recheck, store reads complete | T-E in `unit-verdict-blocks.test.ts` | same v3 log |

Adjacent pins: `check green-adjacent-suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-green-adjacent-suites-1795578526728-1715747.log` (verification-gates, pretool-skill, unit-outcome-consumers — 99 pass); `check green-satellite-declared: 0 .../check-green-satellite-declared-1795578528598-1742067.log` (the edited satellite-network file, 2 pass).

Full hook suite: `check green-hooks-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-green-hooks-selftest-1795578649783-1947190.log` — 5971 tests, 0 fail, covering every consumer of the changed verdict chain and store rule.

Verify receipt: `verify leaf 7e022facbab5e3c5330c1654cf1fc478afe2b172: green`, `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/unit-verdict-blocks/implementation/check-cheap-1795578688671-2273685.log`.

## Implementation notes (deviations from the plan, all means-level)

1. The plan's reading of `unit-outcomes.ts` predated the file's current shape (arrow-function `fileBytes` returning null on ENOENT). The results are unchanged; the implementation is `artifactBytesAt` (null on ENOENT via `fileBytes`, null on EISDIR, throws everything else) routing `readArtifactBytes`, the two pinned page-unit reads and the `revisionsMatch` artifact-hash leg, with the directory label produced in `artifactRevisionFor`'s missing list. `parseReviewArtifact`/`parseVarietyArtifact` input reads stay strict — inputs were never in scope.
2. `skill-completion.ts` details differ from plan notes in form only: `doneUnits` is computed by `readLogFacts` (the comparison hooks in there), `ctx.skillFailure` types undefined-or-string, `gateExcused` is a produced-finding excusal chain (the conjunct prepends), and the verdict chain's STATUS_FAILED leg carries no signal-text condition — the UNIT_OUTCOMES leg sits after the full signal block exactly as D8 wrote.
3. D3's gateSkipReason clause implemented as written with its meaning made explicit: unit evidence joins the skip record's text only when a primary defect already skips the gates — it never suppresses gate execution on its own, which is what the `gateExcused` coexistence clause requires (gates must be able to run and produce excused findings alongside unit evidence).
4. Fixture correction during implement (see plan.md implementation notes): lanes moved outside `.spec/` because the step-commit blocklist never commits `.spec`-rooted paths, and `deliverable_dir` stayed `.spec`-rooted because the output-path policy accepts nothing else.

## check.fix pass (2026-11-25): review findings F1/F2/F3 repaired

B's `review-B.md` handed three Fixes to A; F4 was repaired by B in `3a7296e661` before the handoff. A's input was the newest `review-B.md` entry. No operator actions.

Reproduction tests committed red first in `2e724c269` (pre-rebase SHA; rebased branch carries the same patches), corrected in `393f767851` after two premise defects surfaced, re-proven red against the pre-repair product: `check red-checkfix-corrected: 1 implementation/check-red-checkfix-corrected-1795582625267-476074.log` — T-I1 red at the package-file commit, T-J1 red at the recheck passing over the drift, T-J2 red at the dropped unit evidence.

Repair commits (pre-rebase → rebased):

| Fix | Commit (rebased) | What changed |
|---|---|---|
| F1 store-voided proof passes recheck | `f3d607bc09` → rebased in branch | `evaluateAttempt` downgrades a complete outcome whose store record is complete-but-not-current; drifted artifacts named in evidence |
| F3 unit evidence dropped behind a primary failure | `148cb3cc27` → `1945336b15` | `failureEvidence` composition appends unit evidence after primary/signal lines, once, without gate evidence on those legs |
| F2 package files outside the step commit | `2339a25bec` → `07d0ecccd6` | `freezeStepOutputs` widens its scan with the log-declared outputs of done units |
| gate-input-scope cross-test contamination (surfaced by F1) | `c8e3f4e237` → `5fc4185e55` | c2-detail isolates the gate staleness detector from the shared outcome store; teeth-proven by mutating stale detection red |

Proofs after repair (final rebased head `5fc4185e557fc6f25dbbe565af0b894950075efc`):

- Done-criteria proofs: `check green-checkfix-integration-v2: 0 implementation/check-green-checkfix-integration-v2-1795583110176-1366471.log` — integration 9 pass (T-J1/T-J2/T-I1-extended included), evaluator 36 pass, gate-input-scope 8 pass, all in one run after the rebase. Earlier pre-rebase runs: `check green-checkfix-integration: 0 implementation/check-green-checkfix-integration-1795582691814-741935.log`, `check green-checkfix-evaluator: 0 implementation/check-green-checkfix-evaluator-1795582695057-742343.log`.
- Full hook suite: `check green-checkfix-selftest-v2: 0 implementation/check-green-checkfix-selftest-v2-1795583089358-1258036.log` — 5973 tests, 0 fail.
- Verify receipt: `verify leaf 5fc4185e557fc6f25dbbe565af0b894950075efc: green`.

Notes on the F1 boundary: the downgrade only fires when the store already holds a completing proof whose revisions no longer match. A first-proof dispatch cannot downgrade (the record it just wrote matches its own bytes), redelivery under an unchanged log stays open (T-E green), and a completed-key unit redelivered whole still skips re-recording (T-G3 green).

## check.fix pass 2 (2026-11-25): review finding F5 repaired

B's round-2 re-check handed one Fix: F5 — the F2 repair's completion-time scan widening violated the step-commit ownership contract: files outside admission roots have no baseline, so `classifyFrozen` read a pre-dispatch operator edit as a window write and committed it under the worker's step.

Reproduction: T-I1 extended with the font2 shape (tracked, operator-edited before admission, preserved by the worker, listed in the corrected log). First red-proofed with the wrong ordering (edit after admission — an in-window edit the contract cannot distinguish), corrected with the edit moved before admission, re-proven red on the pre-repair product: `check red-f5-corrected: 1 implementation/check-red-f5-corrected-1795583715203-1738557.log`.

Repair commits:

| Commit | What changed |
|---|---|
| `37e788bfd2` / `aa42a4a70b` (first round) | Completion-time widening reverted; admission scan roots widen unit-dispatch work items to parent directories |
| `99667e0a33` | Widening restricted to unit-private directories: the `batch isolation` suite exposed that flat parallel batches sharing the output_dir root need file-level ownership, so a unit whose path sits in the lane root keeps its file root and only unit-private directories widen. The manifest's output_dir supplies the comparison; unreadable manifests yield no widening |

Proofs on final head `99667e0a33077ff896ab3ff2dfc4409b88e9fb30`:

- T-I1 green with all three ownership assertions: font1 (window-written) committed, font2 HEAD holds the pre-edit bytes, the operator edit stays local; recheck passes, phase closes.
- `check green-f5-integration: 0 implementation/check-green-f5-integration-1795583733101-1739272.log` (86 tests across the leaf, evaluator, gate and step-commit suites).
- `check green-f5-selftest-v2: 0 implementation/check-green-f5-selftest-v2-1795583985282-1848441.log` — 6018 tests, 0 fail, including the batch-isolation suite.
- Verify receipt: `verify leaf 99667e0a33077ff896ab3ff2dfc4409b88e9fb30: green`.

Ownership boundary recorded for future readers: admission is the only moment ownership can be proven. Outputs a log declares outside every admission root can never enter a step commit — flat-layout units share the lane root and stay file-level, so undeclared sibling files in a flat batch are structurally uncoverable. Every production package shape (per-site trees) is covered because the unit's parent directory is private.

## check.fix pass 3 (2026-11-25): review finding F6 repaired

B's round-3 re-check handed one Fix: F6 — the round-2 widening shared nested parent directories across concurrent batch handoffs: the production content-writing phase splits one site's pages into parallel batches with disjoint files in one shared nested directory (pages/), admission stamped the intersection, and verified completions held their own pages as overlapping dispatch — nothing ever committed.

Reproduction: T-K2 admits two batch dispatches over one manifest whose disjoint pages sit in the shared nested directory. Red on the pre-repair product at the overlap assertion: `check red-f6-repro: 1 implementation/check-red-f6-repro-1795584327862-1992800.log`.

Repair commit `b38129ce3e`: the widening decision reads the manifest's unit paths — a work item widens to its parent directory only when no unit outside the handoff's own items shares that parent. The design package's per-site trees are exclusive (F5 coverage retained); parallel page batches share their nested parent across handoffs and keep file-level roots (F6 isolation restored). Items without unit identity never widen.

Proofs on final head `b38129ce3e`:

- `check green-f6-integration: 0 implementation/check-green-f6-integration-1795584741825-2086255.log` — 87 tests across the leaf, evaluator, gate, and step-commit suites, including T-K2 green with both batches committing exactly their own pages.
- `check green-f6-selftest: 0 implementation/check-green-f6-selftest-1795584817536-2088070.log` — 6019 tests, 0 fail.
- Verify receipt: `verify leaf b38129ce3e…: green`.

The reconciliation invariant: scan widening follows per-unit directory exclusivity in the manifest. Shared-within-one-handoff directories (the flat batch) may widen because no other dispatch can claim those bytes; shared-across-handoffs directories never widen; unit-private directories always widen.
