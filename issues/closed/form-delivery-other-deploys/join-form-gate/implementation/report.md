# Implementation report: join-form-gate

Slot A, 2026-11-13. Base `033322bc19` (AKROGON_BASE after refresh), head `174b429a70`. Plan: `../plan.md`. Mode: subagents, one wave, two units.

## Changed files and reasons

Commit `9d4281916e` (U1, worker sa-1, source `4917f4e3`):

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `PrepDependencies` + `runPrep` second parameter forwarded only to `runJoinPrep`; `runJoinPrep` fifth parameter; `formReport: FormDeliveryReport | null` inside the `try` after `compareSites`, gated on `dry_run !== true` and `(runtime ?? "static") === "static"`; `FORM_DELIVERY_FAILED` after both `UNCHANGED_*` halts with `offer_slug`/`candidate_sha`/`policy_status`/findings + `owner`; exported pure `formFindingOwner` (exact → longest route prefix → `folderUrlPrefixes` → `hub`, earlier entry wins ties); `form_delivery` conditional spread in `JoinPrepEvidence`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `folderUrlPrefixes` exported.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — optional `form_delivery` (`policy_status` enum, `pages` integer ≥ 0) on the `3.0.0` join-prep branch, not required.

Commit `174b429a70` (U2, worker sa-2, source `4ad718f879`):

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — new join-mode step 3 in Phase 6-prep naming `FORM_DELIVERY_FAILED` and the owning offer.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — one sentence in `## Join Mode`.

Prior commit `33bf55b010` (plan pass): the criterion tests, red-first.

## Commands run and results

- Refresh: `git fetch origin && git rebase origin/main` — clean, base `a39da5a759` → `033322bc19`, heads `7fb95327b3` → `174b429a70`.
- U1 worker: 3 files, 9 new cases + 41 existing `join prep`/`form delivery gate` cases green; strict tsc clean. check-u1-typecheck-1794605149670-994678.log, check-u1-new-join-form-tests-1794605246883-996521.log, check-u1-existing-join-tests-1794605349890-1020612.log.
- U2 worker: doc claim check green. check-u2-doc-claim-1794605012693-931189.log.
- A post-pick rerun: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "FORM_DELIVERY_FAILED with owning|formFindingOwner resolves|UNCHANGED_OUTPUT_FAILED instead|hands the live candidate|discards the candidate dist|records form_delivery|never invokes the form-delivery|receipt halts fire"` — 17 pass 0 fail. check-A-new-join-form-tests-1794605466090-1046010.log. Wall time 97s (T5 ran 94s on the first cold build).
- A doc proof: three-grep awk on the blueprint join-mode block + SKILL.md Join Mode — exit 0. check-A-T11-doc-claim-1794605473043-1169026.log.
- `akrogon verify` on head `174b429a70` — green (all `framework:verify:cheap` commands).

## Criteria → proof

- C1 (halt + owners + gate file kept, evidence/marker absent): T1 + T2 green; `owner` mapping proven by T2's exact/longest-prefix/folder/hub cases.
- C2 (UNCHANGED halts win): T4 green; `UNCHANGED_OUTPUT_NOT_COMPARED` unreachable with the check (emdash-only) — T9 green.
- C3 (live candidate dist, discarded both ways): T5 + T6 green; `candidatePageDuringCall` inside the call, `existsSync` false after.
- C4 (`form_delivery` in validating evidence, absent still valid): T7 green; `writeJsonAtomic` already validates, plus explicit `validateWithSchema` with and without the field.
- C5 (dry-run/emdash skip, receipt halts, create gate unchanged): T8 direct `runJoinPrep` dry-run call + T9 emdash + T10 receipt ordering green; existing `form delivery gate` describe untouched and green.
- C6 (blueprint step + SKILL.md): T11 green.

## Refresh records

- Pre-implementation: prior base `8798ff9a`, new base `a39da5a759`; head `7fb95327b3` (test commit re-anchored).
- Post-implementation: prior base `a39da5a759`, new base `033322bc19`; head `174b429a70`. No conflicts; no leaf files changed by the new base commits.

## Grants

`grants[]` empty; no paid or live operation ran. No count lines owed.

## Known limitations

- The real Chromium `verifyFormDelivery` over a real join candidate was not rerun; prior proof stands (readiness.yaml: Buffalo real-dist run at 7e9a52f6b; 96-pass join/gate suite at 8fcfb0dfcf). Tests exercise the injected seam and the module-fake default path.
- T8/T9/T10 were vacuous greens at planning (skip paths hold trivially); their violation reds are recorded in plan.md from the temporary wrong-call edit.
- `formFindingOwner` is a pure unit; a future offers.yaml with nested exact routes (`/a` vs `/a/b`) exercises only the longest-prefix tier, never a same-length tie beyond the synthetic test pair.

## Unverified criteria

None.
