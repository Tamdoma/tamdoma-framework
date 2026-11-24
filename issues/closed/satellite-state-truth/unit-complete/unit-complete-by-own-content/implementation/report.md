# Implement round 1 — unit-complete-by-own-content

Head: `1e0d02338` on leaf branch `unit-complete-by-own-content` (rebases: `af547cd217` → `4817c44c1b`; prior reviewed head `83772b5ee`, repair handoff `1eb78d7b5f`).

## check.fix round 3 (F6, after red merge)

- **B/F6 replan seeds** — `network-plan.test.ts` was missed by the D6 audit: `seedEarlyRecords` evidence lacked `meta_description`/`claim_bindings` (schema-invalid → EVIDENCE_UNSTAMPED before the outcome writes it seeds), and `finishAllPages` wrote no evidence at all (units can't record complete). Both helpers now write stamped schema-valid evidence hashed to each page body; all assertions preserved. Red command `check merge-b-replan-handoff-red: 1` (5 fails) → `check fix-f6-narrow: 0` (5/5) and `check fix-f6-full: 0` (119/119). Commit `0da57003c`; `verify leaf 0da57003c: green`.

## check.fix round 2 (F4)

- **B/F4 foreign-judgments leak** — repro `9845125cd` (schema-valid foreign evidence at the recipient's path emitted `anchor_judgment_unmatched`; red `check fix-f4-repro-red: 1`), fix `e0a0b6317`: restored `!check.ok → evidence = null` — the `doc === null` narrowing in round 1 let foreign judgments through. The F3 reason-based gate is unaffected. Green `check fix-f4-green: 0` (194/194); `fix2-typecheck` 0; `verify leaf e0a0b6317: green`. Head `e0a0b6317` (rebase: no new base).

## check.fix round (review-B handoff)

- **B/F1 record race** — repro `bc51685aa` (mock.module fs readFileSync serving placeholder bytes on the raw read after validation; red `check fix-f1-repro-red3: 1`, sync printed `1 complete`), fix `82cd104e1`/`7ec5014479`: page + evidence bytes pinned once in a `Map<string, Buffer|null>` shared by missing/empty scans, `checkPageEvidence` (new optional `evidenceBytes`), and the recorded revision. Green `check fix-f1-green: 0` (28/28); recheck `check fix-t1: 0`.
- **B/F3 stale-generation gate** — repro `bd496cd96`/`13a826f349` (AC3.2 variant, evidence-only stale; red `check fix-f3-repro-red: 1`, phantom `outbound_link_unplanned`), fix `ae8003c71`/`21593f9bc5`: `evidenceGenStale = generation_missing | body_hash_mismatch` joins `manifestGenStale` to close the dependent-check gate; emission stays per-leg; `evidence = null` only when `check.doc === null` (schema-invalid). Green `check fix-f3-green: 0` (193/193).
- Post-repair reruns: `fix-t1` 28/28, `fix-t2` 19/19, `fix-prep` 62/62, `fix-expected` 7/7, `fix-typecheck`/`fix-hooks-typecheck2` 0. `verify leaf 1e0d02338: green`.

## Units

- U1 `16fe07953a` — `.claude/skills/_shared/libraries/page-evidence.ts` (checkPageEvidence, isSatellitePageUnit, unitSlug). Worker smoke-tested all reason shapes.
- U2 `9488b99078` + repair `7188b443f0` — unit-outcomes: evidence_path hashed into artifact_revision for satellite page units, domainCheck runs the shared check. Worker caught one real defect A fixed: declared evidence_path needed resolveDeclaredPath (repo-relative spellings resolved at cwd otherwise).
- U3 `8e0c4ae81d` — finalize preflight through checkPageEvidence; halt lines gain `(reasons)`; generation_missing remedy now points at assemble-page.ts.
- U4 `f212b063bb` — verify checkPage: five inline blocks → one shared call; per-leg stale details replace the merged `evidence,manifest` form.

## Worker mismatches — all test-side, resolved by A

1. choice-1 seed aliased evidence_path onto its own artifact → distinct evidence file (aace2a582f).
2. finalize writeEvidence lacked schema-required claim_bindings → added (aace2a582f).
3. verify-network: two assertions pinned merged `evidence,manifest` detail; T3b never staled manifest judgmentsHash → corrected (aace2a582f).
4. U1-reported: T1 declared `path` absolute; unitPathOf resolves output_dir-relative → corrected (39bb4ef166).
5. expected-work kind-missing test: page overwrite must precede writeEvidence now that preflight hashes the live page → reordered (8dba3bc2e).

## Kept checks (implementation/)

- impl-t1-green2 0 · impl-t2-green 0 · impl-t3-green 0 · impl-prep-briefs2 0 · impl-expected-work2 0 · impl-typecheck 0 · impl-hooks-typecheck 0 · impl-cheap 0
- Baseline re-recorded once (7188b443f0): unit-outcomes.json gains evidence_path keys only.

## check.fix changed files and reasons

- `.claude/skills/_shared/libraries/page-evidence.ts` — optional `evidenceBytes` for pinned validation.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `readArtifactBytes`/`pinned` threading; `sha256`+`parseMarkdownDocument` replace `pageBodySha256`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — gate decoupled from emitted legs.
- Both test additions above.

## Known limitations (unchanged from plan)

- Nested slugs (`contact/thank-you`) are schema-invalid evidence → evidence_missing; file-stem skip in finalize keeps them out of scope (D4).
- `evidence_missing` conflates absent/unreadable/schema-invalid by design (D1).

## Slot B verification of the red merge repair

- Merge run `81cd3f5c-8793-40b8-bf84-b781c0493136` ran `bun run framework:verify` on base `4817c44c1bc1053c307c6b9806f711f01419c5c3` and head `e0a0b6317988e73c34cb096dac60423737778431`. It exited 1. See `check-verify-1795484589443-3814108.log`. The replan output reports `FINALIZE_EVIDENCE_UNSTAMPED` for an incomplete evidence record and `seeded outcomes must all complete` for missing evidence files.
- Reproduction on the rejected head used `bun test --isolate --timeout=30000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`. `check merge-b-plan-red: 1`, `check-merge-b-plan-red-1795484931333-2263129.log`, 114 passed and five failed. The repaired full file passed all 119 cases in `check-fix-f6-full-1795485164058-3493673.log`.
- The exact focused command was `bun test --isolate --timeout=30000 -t 'replan c2: preview on a network|walk c[345]:|stock c4:' ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`. It reproduced the same five failures on the F5 handoff head `6e842d10ddad116ed1f85788a64e979231908ae3` in `check-merge-b-replan-handoff-red-1795484950006-3112197.log`. On the repaired head `0da57003c8c738d6c67b8d2545cabc232ff29acb` with the same base, all five passed. `check recheck-b-f6-narrow: 0`, `check-recheck-b-f6-narrow-1795485270050-3956897.log`.
