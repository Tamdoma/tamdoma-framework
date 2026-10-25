# Review B: fixture-flakes

Date: 2026-10-24. Phase: check.review. Verdict: **fix**.

Base: `448d255fe1a0069d19fccc562582b290376f595e`.
Reviewed head: `b2d1699d46ad4e2d9430fcab66d9ac357cf6c79b`.
Worktree clean at review start and final inspection. No code changes or commits made. Initial review performed blind. No positions-B.md or rebuttal-B.md exists, as expected for debate: no.

## Findings

### F1 — Fix: criterion 4 classifications do not follow the recorded flips

Source: the actual completed verify runs in registered `issues/verify-runs.jsonl`, consumed by akrogon's same-tree/same-command flip reader (`/home/ivan/Work/infra/akrogon/src/flaky.ts`). Consequence today: report.md:55–59 assigns unnamed failures to fixes or infrastructure using an invalid pair and omits readable failure evidence, so criterion 4 is unproven.

- `19a989a3` is red on tree `c10a6dfa6a`. The alleged green `e8694734` is also red (verify exit 1), on a different tree `50b193426b`. This is not a flip pair. The actual last 17:10 green is `fb57bc46-4890-4237-8701-1355371ee941`, paired with red `c0ccde65-390c-410c-a9eb-7aaddbf78094` on tree `6d918aa0b4f9a2f8166e770436365ac7a1353764`. That red log contains distinct `(unnamed)` failures at 37972.47 ms and 64597.54 ms as well as the phase-capture unnamed hook failure. The report's later 19a989a3 log cannot classify those failures.
- The phone-chrome-fit red log is readable through `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/phone-chrome-fit/implementation/check-verify-1792624194221-1003883.log`. It records `test:remote-image` failing its no-network assertion with `CONNECT cdn.shopify.com:443` and `GET /; GET /`, followed by exit 1. It is not "log gone". The same-tree green alone also does not prove the asserted absence of a code cause.

Required: re-derive every plan-time unnamed flip using the existing reader's pairing semantics, read each red log through `akrogon log`, and give each occurrence its evidence-based disposition and owner where required. Do not classify the aggregate counts from one unrelated run. Existing reader and logs suffice. No new machinery or test is needed.

Evidence (all under `implementation/`, read back with `akrogon log`):

- `check review-b-pairs-read: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-pairs-read-1792867504859-3641418.log`
- `check review-b-actual-pairs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-actual-pairs-1792867537251-3723122.log`
- `check review-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-final-evidence-1792867571712-3772298.log`

### F2 — Fix: required hooks:selftest after-wall is missing

Criterion 1 explicitly requires `bun run hooks:selftest` before/after wall time on this host with revision and load. D7 separately schedules a post-change hooks:selftest wall and the later merge-verify wall. report.md:63–75 supplies only per-file after timings and delegates the hooks wall to merge. The baseline revision is also not recorded in that measurement entry. This prevents the required comparison today. The brief defers the full aggregate verify after-wall to merge, not the hooks:selftest measurement.

Required: run the planned hooks:selftest proof on the current implementation, preserve its log, and record its wall, revision and load beside the baseline's revision and load. Leave the aggregate full-run after-wall for the leaf's merge verify as the brief specifies. Existing hooks:selftest runner suffices.

Trace: `check review-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-final-evidence-1792867571712-3772298.log`, report lines 63–75. This is a criterion-proof gap, not a request for extra performance tests or a guessed time budget.

### F3 — Fix: deliberate-break proof is not reviewable for the required runtime checks

Criteria 2, 3 and 5 require the replay and stale-axis proofs to turn red on their deliberate breaks. report.md:41–47 supplies worker summaries without the exact executed commands or kept red logs. The cited T4/T5 logs prove the old fixture size/staging cost, not replay rejection or the stale-axis check. D5's reported mutation corrupts the valid template's citations binding, rather than breaking the stale-axis check required by criterion 3. Therefore the saved evidence does not establish that required deliberate break.

Required: provide exact commands and kept red output for the replay-path break and for disabling/breaking the stale-axis check, plus the intact green proof after restoring the plant on the current implementation. Recover existing kept evidence if available. Otherwise use the existing tests and helpers to capture the missing cases, revert every plant, and record the results. No additional permanent tests or runner are requested.

Trace: `check review-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-final-evidence-1792867571712-3772298.log`, report lines 41–47; the T4/T5 logs were read back and fail only the file-count and stage-count assertions.

## Verification and scope

Read brief.md, design.md, plan.md including implementation notes, implementation/report.md, the skill and ponytail reference, standing design, docs/reference-index.md, hooks/AREA.md, workflow/AREA.md and guides/testing.md. No documented behavior changed. No AREA.md changed, so no changed-area path listing applies. No lessons were changed and no reusable Nit is held.

The five-file diff implements the planned fixture reductions. Existing functional assertions remain, the two cleanup witnesses call the real cleanup exports, and the real capture/no-drift case remains. No code defect was established. The blocking findings concern explicit done outcomes and their evidence.

Read back the saved current-head proof logs: `check-crit1-files-1792867324919-3202908.log` (31 pass), `check-crit2-shallow-1792867328392-3286017.log` (9 pass), `check-crit3-stale-1792867333134-3288429.log` (8 pass). All cover the final test/helper changes. The `-t 'fresh shallow'` and `-t 'stale'` runs actually ran their full files according to the kept logs, so they omitted no planned case. Read the plan-time T1–T5 red logs and confirmed each structural assertion fails before the fixture shrink. These old intentional reds are not current check failures.

Receipt: verify run `373ff8ae-91b2-475b-9c0e-01923276d449` records the reviewed head and `cheap` exit 0, log `implementation/check-cheap-1792867386932-3300917.log`, read with `akrogon log`. No configured check or runner was disabled or filtered by this diff. No rerun of the already-green configured checks was needed. No merge checks run in review.

Inspection receipts: `check review-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-context-1792867467778-3590479.log`; `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-diff-1792867470960-3594099.log`; `check review-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-contracts-1792867476700-3606312.log`; `check review-b-standing: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-review-b-standing-1792867603418-3808652.log`. The diff inspection initially looked for src/test-files.ts in framework, then read the authoritative installed akrogon source from its registered checkout. Every changed file matches that path rule.

## Test-Change trailers

All trailers below cite the corresponding D1–D5 plan decision and are licensed by brief criteria 1–3 and 5. The unchanged behavior assertions remain. The cleanup assertion changes implement the private-root witness contract expressly required by the brief/design. The timeout reduction follows the shallow fixture shrink. No unsupported expectation deletion was found.

```text
b2d1699d4
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts leaf fixture-flakes plan D5: stale-axis arms restore one prepared evidence template

603795685
Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts leaf fixture-flakes plan D4: replay in a depth-1 clone of a minimal source repo instead of the full checkout

cfc9a1aee
Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts leaf fixture-flakes plan D3: cleanup witnesses run the driver's cleanup path in-process on private roots, zero driver launches

7b3452355
Test-Change: .claude/hooks/tests/validate-phase-sequence.test.ts leaf fixture-flakes plan D2: minimal .claude skeleton (symlinked skills, scoped copies) replacing 105 MiB cpSync

afaf8d54f
Test-Change: .claude/hooks/tests/phase-capture.test.ts leaf fixture-flakes plan D1: minimal private consumer fixture replacing HEAD archive+bun install; guard case added, existing assertions preserved

74043da38
Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts leaf fixture-flakes plan D3: spawn counter so cleanup witnesses assert zero driver launches
Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts leaf fixture-flakes plan D4: shallow replay checkout stays under 200 files
Test-Change: .claude/hooks/tests/phase-capture.test.ts leaf fixture-flakes plan D1: consumer fixture carries no whole-checkout archive or install
Test-Change: .claude/hooks/tests/validate-phase-sequence.test.ts leaf fixture-flakes plan D2: .claude fixture stays under 25 MiB of real copies
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts leaf fixture-flakes plan D5: stale-axis arms restore one prepared template

```

## 2026-10-24 — check.repair B

Reviewed both initial reviews for head `b2d1699d46ad4e2d9430fcab66d9ac357cf6c79b`. A records no Fixes. B's F1–F3 are missing or incorrect criterion-proof records, with existing tools sufficient for each. No product defect, missing machinery, unmerged prerequisite or operator-only action is identified. None requires a B-owned code repair.

No code, test, plan, design or implementation-report changes were made, and no commits were created. The worktree remains clean on the reviewed head. Existing current-head green proofs and cheap verify receipt remain applicable. No tests or verify were rerun in this routing-only pass. A must complete the missing evidence and its check.fix verification before re-review.

Evidence, read back with `akrogon log`:

- `check repair-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-repair-b-context-1792867685234-3856035.log`
- `check repair-b-routing: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-repair-b-routing-1792867702757-3862735.log`

### Handed to A

- **F1 — criterion 4, missing classification records:** use the existing `issues/verify-runs.jsonl` pairing data, akrogon's `src/flaky.ts` semantics and `akrogon log` to record each plan-time unnamed flip and its supported disposition in implementation/report.md. Correct the invalid 19a989a3/e8694734 pairing and read the recoverable phone-chrome-fit log. Exception: criterion proof lacks recordings that existing tools can produce; report authorship stays with A.
- **F2 — criterion 1, missing timing capture:** use the existing `bun run hooks:selftest` command to capture the after-wall with revision and host load, and identify the baseline revision/load from its kept run. Record both in implementation/report.md. Exception: criterion proof lacks a capture that the existing runner can produce. The aggregate full-run after-wall remains deferred to merge verify.
- **F3 — criteria 2, 3 and 5, missing deliberate-break captures:** recover kept exact-command/red-output evidence if available, otherwise capture the replay-path break and a break of the stale-axis check with the existing test files/helpers, restore all plants, and record intact green results. Exception: criterion proofs lack cases/captures supported by existing machinery. Any needed proof-command correction belongs to A under plan.synthesis's equivalence guard.

Disposition: all Fixes handed to A, none repaired by B. No open operator actions. Request `check.fix`.

## 2026-10-24 — check.review B after check.fix

Verdict: **ready**. F1–F3 resolved. No new blocking finding or reusable Nit held.

Prior and current reviewed head: `b2d1699d46ad4e2d9430fcab66d9ac357cf6c79b`. Base remains `448d255fe1a0069d19fccc562582b290376f595e`. The repair changed only the authoritative implementation report and added kept proof logs. HEAD, tracked files and worktree status are unchanged. No check.fix refresh occurred, so there is no repair commit diff, range-diff or new Test-Change trailer to assess. The previously reviewed trailers remain applicable. No documented behavior changed.

- **F1 resolved:** independently replayed the completed-run, setup-passed, same-tree/same-command pairing rule from registered verify-runs.jsonl and read the red logs through `akrogon log`. The 16 unnamed-kind pairs match A's derivation and report entries. The false 19a989a3/e8694734 pair and phone-chrome-fit log-gone claim are corrected. Reported unowned mechanisms are assigned to the dev-build-astro replay/proxy area or the lanes-and-guard reader, and are separated from this leaf's fixture fixes. The report's companion derivation log supplies complete red/green IDs and log names. Each bare `(unnamed)` bucket can contain multiple hook failures in its red log; these are not additional pairs under the reader's deduplication rule.
- **F2 resolved:** kept hooks:selftest output proves 4579 pass, 0 fail, 301 files, 60.85 s Bun wall and 61.248 s real wall. Report records revision b2d1699d4 and start loadavg 27.56/39.65/40.78. Baseline is identified as revision 19386059e, 165.03 s within full parallel framework:verify. Historical numeric load was not captured and is explicitly disclosed, so no matched-load performance claim is inferred. The aggregate after-wall remains the forthcoming merge verify's responsibility, as required by the brief.
- **F3 resolved:** read the exact-command replay and stale-axis red/green logs. The replay-path plant makes the fresh-shallow test fail at its real checker exit-code boundary (8 pass, 1 fail), then restoration gives 9 pass. Disabling staleAxis makes criterion 3 fail with `tampered config_sha256 should halt naming config, got: plan completed`, then restoration gives 8 pass. All plants were reverted, as confirmed by the unchanged clean worktree. These runs supplement the earlier structural guards without adding permanent tests or changing expected behavior.

### Verification evidence

Read back with `akrogon log`:

- A's classification derivation: `implementation/check-fix-flips-derive2-1792868200767-125405.log`.
- B's independent pair/log audit: `check recheck-b-flip-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-recheck-b-flip-audit-1792868986861-1113177.log`.
- Timing proof: `implementation/check-fix-hooks-afterwall2-1792868765272-623555.log` (full configured hooks runner, 8 isolated parallel workers, 0 fail).
- Replay break/restoration: `implementation/check-fix-plant-replay3-1792868392376-268175.log` (1 fail) and `implementation/check-fix-plant-replay-green-1792868424928-350892.log` (9 pass).
- Stale-axis break/restoration: `implementation/check-fix-plant-stale-1792868444234-366052.log` (1 fail) and `implementation/check-fix-plant-stale-green-1792868454559-383061.log` (8 pass).
- Current-head checks receipt confirmed: `check recheck-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-recheck-b-receipt-1792869008727-1167129.log`. Existing run `373ff8ae-91b2-475b-9c0e-01923276d449` still covers this exact unchanged head with cheap exit 0.
- Repair artifact/head inspection: `check recheck-b-report: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/fixture-flakes/implementation/check-recheck-b-report-1792868939788-1016696.log`.

The two full-file targeted proof commands preserve all planned cases, with only the temporary deliberate plants changed during the red runs. No configured check was skipped, filtered or disabled. No further test or verify rerun was needed on identical code. The intentional planted reds are complete evidence, not unresolved current failures. No merge checks run in review. Request merge.
