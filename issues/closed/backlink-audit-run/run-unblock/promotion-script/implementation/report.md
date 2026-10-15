# Implementation report: promotion-script

## Changed files

- `scripts/promote-deliverable.ts` (new): `--manifest` entry; identity via `resolve-run-identity.ts --manifest` spawn; run root = manifest parent, workspace root = four levels up; missing-source HALT before any destination write; `.staging`/`.staging-prior` snapshot, same-volume rename flip, post-verify, rollback restores promote-start state.
- `scripts/verify-promotion-map.ts` (new): exports `PROMOTION_MAP` (the single map home); scans `subroutines/**/*.md` `outputs_written`, normalizes `[manifest_path]`/`[run_root]/`/`seo/[site_slug]/backlink-pulls/[run_id]/` prefixes; fails `map-source-undeclared` / `declared-output-unmapped`; `--skill-root` for fixture runs.
- `scripts/smoke-promotion.ts`: deleted (superseded; its fabricated transaction is gone).
- `subroutines/finalize/promote-deliverable.md`: rewritten to call the script; drops `run_root` and the runtime `unknown-top-level-artifact` step; HALT names updated (`MANIFEST_IDENTITY_MISMATCH` from the resolver).
- `subroutines/phases/whole-skill-review.md`: step 3 invokes the script after approval.
- `subroutines/analysis/ahrefs-spam-signals.md`: `outputs_written` gets the full bound run prefix.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`: Analysis→Review names the mapped source paths; Review→Promotion names the script; constraint 13 names the two scripts instead of the smoke helper.
- `package.json`: `test:backlink-promotion-map` replaces `test:backlink-promotion-smoke` in scripts and `framework:verify:rest-b`.
- `.claude/hooks/tests/backlink-audit-spine.test.ts`: `promotion stage` describe (4 cases) — planned test, extended per plan D6.
- `test/promotion-map.test.ts` + `test/fixtures/promotion-map/{unmapped-declared-output,undeclared-map-source}` — planned test for criterion 5/6.

## Serial-solo regrouping

Plan wave 1 held U1+U2; D2's `PROMOTION_MAP` import is a real U1→U2 dependency, so both waves hold one unit → serial-solo, implemented by A directly (recorded in plan.md Implementation notes).

## Commits

- `8fcf33bd7` test proofs (red-first at plan.synthesis)
- `91e3f54b6` verify-promotion-map + package wiring
- `79b20270e` test correction: helper promoted before refusal cases; rollback asserts promote-start state (Test-Change trailers)
- `8c93ec9b7` test correction: fixture output moved to run root (analysis/** was excluded) (Test-Change trailers)
- `22ee58352` promote-deliverable.ts + subroutine/phase/blueprint docs + smoke deletion

## Proofs (leaf worktree, head 22ee58352)

- C1/C3/C4/C6: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 15 pass, 0 fail [1.8s]. Happy case asserts nine artifacts byte-equal to mapped sources, pack = exactly PACK_DEST, run-tree snapshot unchanged incl. `unit-outcomes.json`+`.lock` (overlaid from the recording), summary fields, and `run_root` absent from the recorded manifest. Rollback case restores promote-start tree incl. planted dir marker and prior `report-team.md` bytes. Identity case gets `MANIFEST_IDENTITY_MISMATCH` with no `.spec` created. Missing-source case halts naming `diff.json` with no destination.
- C5: `bun run test:backlink-promotion-map` — 4 pass (live tree green; both fixture reds; wiring).
- `checks.verify`: `akrogon run-check --name verify` run `81cc8da8-1773-45d5-a1a0-fa63dcc1318f` — green, wall ~750s (fast 184s + core 444s). Log: `implementation/check-verify-1791997590756-2603451.log`.

## Red-check history (comparison record: implementation/compare-verify-1.md)

- verify run 1 red: `hooks:selftest > batch-size-fit > size-fit copies live` 30s timeout under parallel load. Retry run 2: that unit green [5.3s]; new red `test:emdash-kit > cold-install` hook timeout (5327ms over 5s). Base run `9cff026e` at 6b835b10 fully green (cold-install pass 25.2s, size-fit pass 12.3s). Standalone `bun run test:emdash-kit` on leaf head green (116 pass, 19s). Verdicts: size-fit `unverified` (flaky), cold-install `new` per taxonomy with note that no leaf-diff file touches it and standalone passes; both failures were wall-clock timeouts under parallel selftest/rest-b load. Final green run 81cc8da8 resolved the recorded emdash red entry.

## Criterion → evidence map

1. spine happy case (pack contents, byte equality, run bytes + ledger unchanged).
2. spine missing-source case.
3. spine rollback case.
4. spine identity case + `run_root` absence assertion.
5. promotion-map fixture cases.
6. promotion runs on the real seeded writer pipeline in the spine; pack carries declared prior reads + mapped diff/toxicity artifacts (D7 notes the real second-audit diff replay is prior-pack-diff's own criterion); smoke file and lane deleted.

## Limitations

- None for criteria; open note: criterion 6's "feeds the next stage" is proven to the declared prior-read contract, not by a live second audit — prior-pack-diff (blocked on this leaf) owns that replay.

## 2026-10-14 check.fix (slot A)

Reviewed head before this pass: `48e2a92fb208004ca0d0b58f8f6cb7980f0bb424`. B's check.repair handed all three Fixes to check.fix. No `Handed to A` list exists, so A repairs every recorded Fix.

### F1 repaired — exact destination membership

- Reproduction committed first, red on `af3014c55`: new spine case `a destination entry outside the promoted nine refuses and restores the pack` — plants `extra-report.json` into a promoted pack, re-promotes, expects refusal + byte-identical restore. Red output: `(fail) ... refuses and restores the pack` (`expect(0).toBe(1)` at line 415).
- Fix commit `5c072f824`: post-flip check now requires the destination to contain exactly the mapped set; an unmapped entry halts `unexpected-destination-artifact` and rolls back via `.staging-prior`. `promote-deliverable.md` HALT list documents the new code.
- After: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 16 pass, 0 fail. `bun run test:backlink-promotion-map` — 4 pass.

### F2 not repairable inside check.fix — pass ends failed

Criterion 6 requires the recorded second audit's diff stage to consume this run's promoted pack. The consumer (`analysis/diff-vs-prior-run`) is agent-executed prose; the only second-run consumption evidence that exists is `kit/fixtures/recordings/coverage-unavailable-guard/diff-vs-prior-run`, captured with a kit fixture pack, not a promoted pack. Producing the required evidence needs a new capture driver that seeds a promoted pack plus new replay assertions — extending proof machinery, which check.fix forbids ("the seat never writes or extends proof machinery to reach evidence"). `verify-diff-fixture.py`'s `build_diff` is the fixture checker's re-implementation, not the audited consumer stage; wiring it onto a promoted pack is new machinery of the same kind.

### F3 same barrier

The standing recording rule needs one real `claude -p` consumer run of the changed review route. No review-route capture driver or recording exists; creating driver + replay assertions is again new proof machinery at check.fix.

Pass ends: `akrogon phase promotion-script failed` on criterion 6 (missing consumer replay); F2's machinery need and F3's recording belong to a pass allowed to add recording machinery (charting/plan-level or the `prior-pack-diff` leaf).

## 2026-10-14 implement pass 2 (slot A, after operator D12 amendment)

Design D12 reallocated criterion 6's second-audit consumption proof to `prior-pack-diff` criterion 1 and assigned this leaf the standing recording rule: one real `claude -p` run of the changed review route replayed by the spine. Prior reviewed head `48e2a92fb`; this pass starts at `5c072f824` (includes check.fix F1 repair `af3014c55` red + `5c072f824` fix).

### Commits

- `a3a776677` capture-review.ts driver + two spine replay assertions (red: recording absent).
- `0cee0fdec` driver fix: `deliverable_dir` must cover the route's `outputs_written` (the pack dir) or the handoff-schema gate blocks the dispatch; verified via a kept-evidence debug capture.
- `2ade7076e` recording `recordings/review-promote/`: real `claude -p` session `ca4c0c55`, wall 39s, revision `a3a776677`, route `review` over the recorded analysis-happy run tree; transcript invokes `promote-deliverable.ts`; recorded `pack/` holds exactly the mapped nine; `review-log.md` is a DONE entry listing all nine promoted paths.

### Proofs (head 2ade7076e)

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 18 pass, 0 fail. New cases: recording provenance (meta revision/command, one dispatch of the skill, route=review, transcript shows `promote-deliverable.ts`, pack file list = PACK_DEST) and byte-for-byte reproduction: the script promotes the same run shape to a pack byte-equal to the recorded session's pack, and the recorded input tree's file set equals the spine-produced run.
- `akrogon run-check --name verify` — green on the current `checks.cheap` (upstream `a6611b6e8` re-scoped leaf checks to `framework:verify:cheap`; merge runs the full verify). Log `implementation/check-verify-1792002223416-684649.log`, 0 failures.
- Map lane inputs unchanged since its green run on 81cc8da8's tree state for those files; spine file carries the changed assertions and was rerun on head.

### Criterion notes

- Criterion 6 per D12: this leaf proves the four prior-read files at mapped paths (spine happy case) and the route recording; the consuming diff replay belongs to `prior-pack-diff`.
- review-B F1 repaired at `5c072f824`; F2 resolved by D12's reallocation; F3 resolved by `2ade7076e`.

## 2026-10-14 check.fix round 2 (slot A, after red merge attempt 0330ca03)

B's merge rebased the leaf onto `3008d9008` (head `e91cf977d`) and merge verify rejected three units. Repairs on the rebased head:

- **F5** — upstream `267fd2bda` re-captured `analysis-happy`, changing recorded `output/report-team.md` bytes; the first review-promote pack (captured against the old recording) disagreed. Re-ran `capture-review.ts` on the rebased head: fresh real `claude -p` review dispatch, new recording committed as `d2322bac5`; spine byte-for-byte case green (18/18).
- **F6** — `verify-aliases.test.ts` pins `framework:verify:cheap` to `fastBaseline`; F4's lanes legitimately extended cheap (standing design: leaf proofs must reach a blocking pre-merge lane), so `fastBaseline` gains `test:backlink-promotion-map` + `test:backlink-audit-spine` with the cited source. Commit `8abfd226b`, Test-Change trailer.
- **F7** — hermeticity check flags bare `path.join(".spec", …)`; driver now anchors pack construction under `consumer.root` (same as capture-audit) and derives the handoff-relative path. Same commit `8abfd226b`, Test-Change trailer.

Proofs on head `d2322bac5`: spine file 18/18; hermeticity + verify-aliases files 23 pass/0 fail; `akrogon run-check --name verify` (checks.cheap) green, 0 failures, log `implementation/check-verify-1792003355031-1514685.log`, which now runs both promotion lanes inside cheap.

## 2026-10-14 check.fix round 3 (slot A, F8 replay)

F8 handoff required replaying the exact rejected merge command and recording evidence. Results on head `d2322bac5`:

- Run 1 (leaf, `89f7ac5e`): exit 1 — `test:render-satellite > site-nav e2e` failed on a blepsis `press_key` CDP timeout (`Input.dispatchKeyEvent` 15s) under load; no leaf file touches browser/render code, so no cause in the diff → one same-command retry per the red-check rule. Log `implementation/check-verify-1792004084517-1957703.log`.
- Run 2 (retry): exit 1 — `hooks:selftest > size-fit copies live` at 44.25s under parallel load (the same load-flaky unit as the earlier round; unrelated to this diff). Log `implementation/check-verify-1792004543713-2940687.log`.
- Base run at `3008d9008` via `akrogon run-check --name verify --leaf <leaf>` inside `git worktree add /var/tmp/akr-1000/6855/base-3008d9008 3008d9008`: process vanished before the core stage's terminal result; log ends after rest-b `Done in 297.94s`. No OOM in kernel log; foreign test shells were running inside the same base worktree. Incomplete per the base-run rule — kept log `implementation/check-verify-1792006585019-1630020.log`, comparison record `implementation/compare-verify-2.yaml`. The base worktree is left in place because foreign seats were executing inside it.
- Disposition: both leaf-red units are `unverified` (each failed once, opposite runs; base side missing). Neither is a leaf done-criterion unit; the spine and map proofs stayed green in every run that reached them.

Pass ends `failed`: incomplete base run blocks classifying the two foreign flakes.

## 2026-10-14 check.fix round 4 (slot A, F9 after rejected merge attempt 280c513c)

B rebased onto `57d386df7` (resolved head `5edecf639`) and merge verify rejected four promotion spine cases: the integrated `spineThroughDisavow` runs real `build-disavow.ts`, which writes mapped source `raw/toxic-links-summary.json`; the promotion helper still stopped at `spineThroughOverlay`, so promotion refused `missing-source-artifact`.

- `4a38bade5` — `seededRunThroughCompletion` now runs `spineThroughDisavow` (real writer preserved, no fabricated copy); recorded-pack comparison applies `TIME_VARYING_OWNED` stripping for `toxic-links-summary.json` (`generated_at` differs per run).
- `b80224fc1` — re-recorded `review-promote` on the integrated spine (new real `claude -p` review dispatch, wall 32s): recorded input now carries `analysis/source-topicality-findings.json` and the disavow outputs, so input file-set equality and pack byte-equality hold.

Proofs on head `b80224fc1`: spine 19 pass/0 fail including all four previously red promotion cases; `bun run test:backlink-promotion-map` 4/4; `akrogon run-check --name cheap` (checks.cheap) green, 0 failures, log `implementation/check-cheap-<latest>.log`.

## 2026-10-14 check.fix round 5 (slot A, F8 replay for attempt 280c513c)

Rejected command (replayed verbatim): `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`

- Rejected base/head (attempt 280c513c): `57d386df7` / `5edecf639`, log `check-verify-1792009116922-1827943.log`, terminal `verify merge 5edecf639: red` (fast stage; the four promotion cases).
- Rerun head: `b80224fc1` (F9 repair). Run `53bf46f8-12c1-4e1a-879d-2a4be76d25ae`, log `check-verify-1792010041702-2539327.log`.
- Rerun terminal result: **incomplete** — the run process died inside `framework:verify:core` with no exit line; log ends after `rest-b Done in 280.70s`. No failing unit recorded in this run: `cheap` green (incl. `test:backlink-audit-spine` 19/19 and `test:backlink-promotion-map` 4/4), `hooks:selftest` Done in 93.44s green, rest-a and rest-b complete, zero `(fail)` lines. The four rejected promotion units are green in both cheap and selftest sections of this log.
- This is the second silent mid-core termination of a full verify on this host (first: the manual base run). Same symptom class as the earlier comparison-record flakes, but no unit failed — the run was cut short.
- Rerun base/head evidence now accompanies the record: base `57d386df7` (rejected run), head `b80224fc1` (this rerun), terminal result `incomplete — no terminal line`, logs cited above.

All F1–F7/F9 fixes stand; cheap-scope receipt `verify leaf b80224fc1: green` recorded.
