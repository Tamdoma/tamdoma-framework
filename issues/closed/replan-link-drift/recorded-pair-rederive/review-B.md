# Review B: recorded-pair-rederive

2026-11-08, slot B, initial `check.review`.

Base: `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`.
Reviewed head: `e051323b1fcc9d18464105ec4163bd7896a441fd`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Read the brief, design, plan, implementation report, installed check-issue references and standing-design interpretation. Reviewed all four changed files against the base. The worktree was clean, and no peer review was read.

The ordinary fresh allocation calls now live in one local function used by fresh planning and cycle-free recorded reruns. `eligibilityForSites` creates an entry for every affected site, so cycle-free derivation uses fitted eligibility rather than the update-only recorded-dilutors path. Derivation precedes loading/comparing the recorded pair, and its refusal propagates without a recorded-pair fallback. Recorded documents still pass the existing typed loaders.

The recursive mask removes only `generated_at` and `verified_at`, retains array order, and compares both documents through canonical JSON. One equality decision selects the whole pair. Equality also stages the original buffers, preserving noncanonical serialization. A mismatch stages both derived documents.

The tally excludes affected recorded sites from its initial seeds on cycle-free runs, derives in config order, and admits the same surviving `dilutors` binding that staging serializes. The update path still calls the same allocator with preserved dilutors. Appended-page handling, recorded append fits, swaps, validation, snapshot drift checks and the all-sites phase-A/phase-B boundary retain their existing sequence. Pair derivation adds no written-content writes.

Opened the changed behavior's SKILL.md, the reference index, skills AREA.md and the satellite runbook replan instructions. The new rerun sentence matches the implementation and existing `--pages plan` entry order. No AREA.md is changed in this diff, so the changed-AREA path-listing rule does not apply.

Trace evidence, read back with `akrogon log`:

```text
check review-b-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/recorded-pair-rederive/implementation/check-review-b-trace-1794154685821-3889700.log
check review-b-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/recorded-pair-rederive/implementation/check-review-b-audit-1794154738960-3924366.log
```

## Verification

Read the kept proof logs with `akrogon log`. The commands match plan.md, including its intentional per-criterion filters and both unfiltered owning suites. No runner, configuration, helper or fixture changed outside the reviewed diff, and no existing planned case was skipped or disabled. The final tests precede the passing proof runs. The committed head additionally has a completed green leaf verification receipt, run `20657f08-5252-4342-bf85-74565327ead5`, tree `238f18b65344f787e4734318506166a49df0ea88`, setup 0, configured cheap check 0, completed `2026-11-08T16:17:09.904Z`.

All log paths below are under `implementation/` in this leaf.

| Outcome | Kept check evidence | Result |
| --- | --- | --- |
| Criteria 1–4: unchanged bytes under different now, provider redraw/selectivity, current target restoration, refusal before final writes/no completed entry | `check rederive-criteria-green2: 0 check-rederive-criteria-green2-1794154500040-3712915.log` | 4 pass |
| Criterion 5: real plan-selection fit preview/freeze then network-plan, saved sitemap unchanged at freeze, emitted pair coverage | `check rederive-c5-green: 0 check-rederive-c5-green-1794154505480-3720559.log` | 1 pass |
| Criterion 6: PLAN_DRIFT before renames | `check rederive-c6-drift: 0 check-rederive-c6-drift-1794154508370-3723475.log` | 3 pass |
| Criterion 6: retained update dilutors, append fits and swaps | `check rederive-c6-update: 0 check-rederive-c6-update-1794154511578-3725874.log` | 2 pass |
| Network owning suite | `check rederive-suite-network: 0 check-rederive-suite-network-1794154571522-3729663.log` | 233 pass, 0 fail |
| Provider owning suite | `check rederive-suite-providers: 0 check-rederive-suite-providers-1794154580772-3785770.log` | 108 pass, 0 fail |
| Planned typecheck | `check rederive-typecheck: 0 check-rederive-typecheck-1794154586745-3794298.log` | Clean |
| Required cheap check in committed-head verify receipt | `check cheap: 0 check-cheap-1794154629901-3829330.log` | Green |

The red-first logs establish criteria 2–4 failing against reuse-without-compare (`check rederive-tests-red2: 1 check-rederive-tests-red2-1794154330535-3520565.log`) and criterion 5 failing on the retired recorded slug (`check rederive-c5-red: 1 check-rederive-c5-red-1794154334216-3526723.log`). The deliberate always-rewrite break fails criterion 1's byte comparison (`check rederive-c1-break: 1 check-rederive-c1-break-1794154344011-3539369.log`). These are expected implementation proofs, not unresolved configured-check failures.

Receipt and timings evidence was captured and read back:

```text
check review-b-receipt-read: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/recorded-pair-rederive/implementation/check-review-b-receipt-read-1794154770369-3952174.log
```

The earlier `review-b-receipt` capture is empty because run-check did not forward the Python program on stdin. It proves nothing and is superseded by `review-b-receipt-read`, which passes the program as an argument. No tests or live operations ran in either audit command.

No checks were rerun: the saved current evidence is complete and no code changed during review. No proof-command correction was recorded or needed. No paid/live/model operation ran. The leaf's check files and timings explain the deterministic test runs, including the acknowledged early red attempts. No grant count applies.

## Test-Change trailers

Checked the installed `src/test-files.ts` path rule. Both changed test files match it. The base-to-head commits contain these trailers:

1. `f8040cb1dac67d8dd60c2aafb55a8a0267ee7dfc`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts added the recorded-pair-rederive describe with criteria 1-4 cases; no existing expectation changed.` Accepted. The diff adds the brief's criterion cases and required imports without changing an existing assertion.
2. `f8040cb1dac67d8dd60c2aafb55a8a0267ee7dfc`: `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts added the criterion 5 case inside the replan-fit-selection describe, reusing its fixture helpers; no existing expectation changed.` Accepted. The added case drives the real fit producer and plan consumer using the design's allowed handwritten boundary judgments.
3. `9432d243de7f0b6477d4c68f7f88a69f1373e791`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts criterion 4 expectation moved the artifactBytes snapshot after writeEligibilityOnly — cited real output: 'no final file is renamed before the halt: 00-network/dilutor-eligibility.json'.` Accepted. Read the cited failure in `check-rederive-criteria-green-1794154487837-3701333.log`: it compares against the eligibility file deliberately rewritten by setup before invoking the product. Brief criterion 4 concerns final writes during the refusing plan run. Moving the snapshot after setup preserves that assertion. `rederive-criteria-green2` and the owning-suite/committed-head checks run after this correction.

## Disposition

No reusable Nit remains to record. Request `merge` with verdict `ready`; the phase command owns aggregation and the actual destination.
