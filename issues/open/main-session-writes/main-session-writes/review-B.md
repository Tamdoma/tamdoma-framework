# Slot B review — 2026-11-18

Base: `5dd899868d339802c8699d38607e74ff25155d41`
Reviewed head: `7381cd8bb4cec6a2a789d693c898878eb94958d5`
Phase: initial `check.review`, whole diff. Verdict: `fix`.

## Fixes

### F1 — Discovery proof substitutes an English keyword for the discovery judgment

Location: `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts:241`.

The new discovery test decides whether the blueprint reads the correct promotion record with `/root[^\n]*`promotion\.yaml`/`. Its realistic source is the model-authored `deliverable-discovery` instruction this leaf produces in `.claude/workspaces/website/blueprints/technical-seo-fix.md:85`. The choice replaced is whether that instruction directs discovery to the single promotion record above the site directories. The English word `root` is neither a parsed command nor a fixed reference. There is no one-right-answer source requiring that word or its position on the same line as the filename.

Consequence today: the test reports C5 proven from wording rather than the lookup instruction. An instruction naming the complete correct promotion-file path can fail this expression, while a reference to the root followed by an instruction to read each site's `promotion.yaml` can match it. This is the standing-design model-choice violation that `check-issue` explicitly treats as a Fix without requiring a failed run. The existing saved `check-c4-c5-docs2-1794993687720-3531040.log` also shows this regex is the asserted discovery outcome, and the final `check-u3-blueprint-docs-1794993984572-3710158.log` records its green result.

Remove the keyword-based semantic judgment. Keep mechanical checks limited to literal references where appropriate, and record the reviewer's reading of the discovery instruction against the producer's actual root-record layout. Correct the C5 proof account accordingly. This changes a test expectation, so the repair split assigns it to A. No product defect was found in the current discovery instruction itself.

## Verification evidence

Read the brief, design, plan, implementation report, affected area entry points, `.claude/docs/validation.md`, the handoff output contract, technical SEO consumer notes, and the changed blueprint and propose-map phase instructions. Traced `openDeclaredOutputWindow`, `resolveDispatchByWindowKey`, `isInlineSkill`, path normalization, the shared promotion writer, and the freeze caller of `materializeMappingDecisions`.

The main caller requires a live covering window and an inline dispatch for every covering key. Forked and missing dispatch records remain refused. Worker admission retains its prior window rule. Promotion writes `promotion.yaml` at the category/name root, matching the new discovery instruction. Both plan references use the user lane, and finalize no longer instructs a shared write. No `AREA.md` changed, no index pointer changed, and no lesson line was removed.

Read these kept logs using `akrogon log`; paths below are relative to this leaf's `implementation/` directory:

| Criterion | Evidence | Result |
|---|---|---|
| C1/C2 | `check-u1-window-tests-1794993974111-3703815.log` | 32 pass, 0 fail, including inline admission, forked/missing dispatch refusal and overlapping-window refusal |
| C3 | `check-u2-propose-fixtures-1794993982190-3708696.log` | 63 pass, 0 fail, including absent authoring, preserved decisions, invalid authoring refusal and the real propose/freeze/emit/verify rerun chain |
| C4 path and C5 reference checks | `check-u3-blueprint-docs-1794993984572-3710158.log` | 12 pass, 0 fail. C5's semantic claim is subject to F1 |
| C4 write permission | `check-c4-verdict-final-1794994004817-3720327.log` | 3 pass, 0 fail |
| Configured checks | `check-cheap-1794994030052-3722358.log` | exit 0, receipt run `1f06d8dc-01bb-4ea6-ab7e-f4a0ae65fdb0` at the reviewed head |

Also read the recorded fail-first and deliberate-break logs: `check-c1-c2-window-admission-1794993524265-3405331.log`, `check-c2-break-any-window-1794993555940-3410514.log`, `check-c3-propose-absent-1794993530690-3406804.log`, `check-c3-break-swallow2-1794993601922-3424223.log`, `check-c4-break-old-path2-1794993628795-3452619.log`, and `check-c4-c5-docs2-1794993687720-3531040.log`.

The final runs use the planned runner forms. No planned runner or configuration was skipped, filtered or disabled by this diff. The four test files are identical between planning test commit `20d84576142ab03ed356e23ce6c5203f4ca33ef2` and its rebased commit `926334d2b6636ccf1a67ce7d1034061883699e5f`. All final cited runs postdate the relevant test and implementation edits. Existing evidence is sufficient to assess the diff, so no test suite was rerun during this review. No known-red disposition was needed.

## Test-Change trailers

Read the path rule in akrogon's `src/test-files.ts` and every commit in `5dd899868d339802c8699d38607e74ff25155d41..HEAD`. Only `926334d2b6636ccf1a67ce7d1034061883699e5f` carries trailers:

```text
Test-Change: .claude/hooks/tests/declared-output-window.test.ts new window-admission case plus test-inline-writer fixture for brief criteria 1 and 2
Test-Change: .claude/hooks/tests/validate-orchestrator-work.test.ts new user-lane execution-plan write-verdict case for brief criterion 4
Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts three technical-seo-fix blueprint section checks for brief criteria 4 and 5
Test-Change: .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts new absent-authoring propose-map case for brief criterion 3
```

The additions correspond to their cited brief outcomes. No existing expectation or fixture was changed or deleted. All changed old files matched by the path rule have trailers. The redirect fixture script has an extra trailer although its path does not match that rule. The blueprint trailer's source does not authorize the English-keyword judgment identified in F1.

## Grants and operator actions

`readiness.yaml` has no grants and no retained resources. The logs and timing rows show local proof commands only. This review launched no covered operation. No operator actions or Nits remain.

## check.repair — 2026-11-18

Read both initial reviews for head `7381cd8bb4cec6a2a789d693c898878eb94958d5`: A recorded `ready` with no Fixes, and B recorded F1. The worktree is clean and HEAD is unchanged. No Fix falls within B's repair scope. No code, tests or proof inputs changed, so no proof rerun or repair commit is needed in this pass. No operator action is open.

### Handed to A

- F1: remove the discovery keyword judgment and correct the C5 proof account. Exception: correction of a test expectation, which `check-issue` assigns to A in `check.fix`.

## check.review re-check — 2026-11-18

Prior reviewed base: `5dd899868d339802c8699d38607e74ff25155d41`.
Prior reviewed head: `7381cd8bb4cec6a2a789d693c898878eb94958d5`.
Handed-off base: `5dd899868d339802c8699d38607e74ff25155d41`.
Reviewed repair head: `6ed5cc71429f31f01ab674f37a6fa8fb369d6660`.
Verdict: `ready`. F1 resolved. No new Fixes, Nits or operator actions.

Computed the range-diff from the report's recorded SHAs through `akrogon run-check`: `check b-repair-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/main-session-writes/main-session-writes/implementation/check-b-repair-range-diff-1794994406110-3865769.log`, read back using `akrogon log`. The four original commits are unchanged. The only added commit is `6ed5cc71429f31f01ab674f37a6fa8fb369d6660`, changing one assertion and one blueprint instruction. Reviewed that repair diff only.

The English-keyword regex is gone. The assertion checks the fixed reference `.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml`, authorized by brief criterion 5, plan D4 and the promotion writer's root-record layout. Read the current discovery instruction: it enumerates site packs under the audit root, reads that single root promotion record for provenance, and requires both payload files inside each candidate site pack. This is consistent with `writePromotionMetadata` writing the root record and the site payloads living below that root. The reference assertion does not replace this semantic review. Finalize remains free of shared-write instructions. No other documented behavior changed in the repair.

Read the corrected C5 proof account and the kept logs with `akrogon log`: `check-f1-corrected-red-1794994310041-3815250.log` shows the corrected fixed-reference assertion failing against the prior blueprint, and `check-f1-corrected-green-1794994318703-3815487.log` shows all 12 blueprint tests passing after the repair. The command remains the planned `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`. No proof-command replacement occurred. The current assertion is visible in both logs. The current-head configured-check receipt is green: run `b5aa329a-24ef-472d-a6f2-d1d84fde7826`, head `6ed5cc71429f31f01ab674f37a6fa8fb369d6660`, `cheap` exit 0, log `implementation/check-cheap-1794994364359-3819154.log`. Earlier C1–C3 and C4 write-permission evidence remains applicable because none of its inputs changed. No further suite rerun is needed.

The repair's test-file trailer is:

```text
Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts discovery expectation corrected per review-B F1 citing brief criterion 5; no existing expectation changed
```

Its explicit F1/criterion-5 citation supports the expectation correction shown in the diff. The closing clause is inaccurate about that correction, but does not remove the stated source or affect verification. No test or runner was skipped, filtered or disabled. The worktree is clean at the reviewed head. This review launched no live or paid operation.
