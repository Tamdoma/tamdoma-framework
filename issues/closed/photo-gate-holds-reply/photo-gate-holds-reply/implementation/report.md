# Implementation report: photo-gate-holds-reply

Base: `148ce5e882` (origin/main at implement end). Committed head: `508f289cc2` — `verify leaf 508f289cc2...: green`.

This pass resumed a lost implement pass (`lost: A 1`): the lane held only the planning-era test commit and U1's worker worktree (`photo-gate-holds-reply-u1`) retained uncommitted work. The draft was verified correct by the resumed U1 worker with no changes beyond what was drafted.

## Refreshes

1. Opening refresh: base `538f99ce31` → `6c2384f51f`, head `fc296c090b` → `4dc3c19912` (rebase clean).
2. Implement-end refresh: base `6c2384f51f` → `148ce5e882`, head `4dc3c19912` → `508f289cc2` (rebase clean, 4 commits replayed). Upstream moves touched `design-prep.ts` (comments only), `design-prep.test.ts`, `verification-gates.ts` (problemRecordContext manifest removal — orthogonal), `learnings/LESSONS.md` and an unrelated lesson history file. No conflict with the leaf.

## Commits on the branch (against base)

- `a54ba74d6d` test: completion-path, floor, doc and seeding proofs (planning era, rebased unchanged).
- `ae1247ce14` feat: photo-gate verification gate, target record, PHOTO_MIN_VERSION export and route doc — U1's cherry-pick of worker commit `d041644bcb`.
- `34dcf4f800` docs: retire noncheckpoint-phase-cannot-hold-reply lesson — U3's cherry-pick of worker commit `7740a28acc`, plus an autosquash fixup switching the Applied line's citation from the pre-rebase commit hash `17dc0def67` to the stable `.claude/skills/dev-render-satellite/verification-gates.json:6` (a rebase-referenced hash would dangle).
- `508f289cc2` feat: photos.json consumer floors in render-sites and design-prep — U2's cherry-pick of worker commit `810a1cbf6a`.

## Changed files and reasons

- `.claude/skills/dev-render-satellite/verification-gates.json` (new): blocking route-scoped gate `photos-placed-this-visit` for the `photo-gate` route, D4.
- `.claude/skills/dev-render-satellite/scripts/check-photo-gate.ts` (new): the gate script — entry-clock fail-closed through `readEffectivePhaseSnapshot`, target-record validity/staleness (record written during this visit), per-target photos.json missing/schema-invalid/stale with `PHOTO_GATE_INCOMPLETE` lines, D2/D3.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`: writes `00-network/photo-gate-targets.json` on every run after target validation via `writeJsonAtomic`, D1; `PHOTO_MIN_VERSION` migrated to the import.
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts`: exports `PHOTO_MIN_VERSION = "1.2.0"`, D5.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`: step 3 says the phase holds until the reply is written and a later dispatch may carry it; final numbered step runs `run-verification-gates.ts --handoff $ARGUMENTS`, D8.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: before-write pre-pass floor — a target at or above `PHOTO_MIN_VERSION` with no `06-images/photos.json` throws `RenderNetworkHalt("PHOTOS_FILE_MISSING", ...)` naming the site and the photo-gate route before the favicon plan, in audited and dev_source mode, D6 as corrected.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: floor after `loadNetwork()` before the first write — an affected site at or above `PHOTO_MIN_VERSION` without photos.json writes the `PHOTOS_FILE_MISSING` stderr line naming site and route and exits 1, D7. The upgrade pin is read from `00-network/renderer-upgrade.json` only when the file already exists and parses schema-valid; a malformed file is left to the existing `RENDERER_UPGRADE_INVALID` refusal (worker-added boundary guard: without it the floor would crash unreadably ahead of the refusal that owns the malformed input; the design-prep full suite proves that refusal intact).
- `learnings/LESSONS.md`: active line for the retired lesson removed.
- `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md`: `Applied 2026-12-02 by .claude/skills/dev-render-satellite/verification-gates.json:6: <what stops it>` appended; historical case text untouched.
- Test files: only the planning-era test commit touches them, with `Test-Change:` trailers per file.

## Plan correction (recorded in plan.md Implementation notes 2026-12-02)

D6's `recordPrepassFailure` sentence dropped. The locked halt test deliberately asserts the whole run-root tree byte-identical after the halt — ledger.json included — and ledger recording cannot coexist with that contract. The floor is a precondition refusal, not a build outcome, so it throws without recording in both modes. Worker evidence: with recording the halt case failed exactly at tree-identity; without it both cases pass.

## Worker returns folded in

- U1 (resumed after the lost pass): commit `d041644bcb`; `check u1-completion: 0` (7 pass), `check u1-doc: 0` (2 pass), `check u1-tsc: 0`. Draft verified correct, no changes beyond what was drafted. Logs: `check-u1-completion-1796215140991-2415320.log`, `check-u1-doc-1796215143159-2416095.log`, `check-u1-tsc-1796215151728-2416248.log`.
- U2: commit `810a1cbf6a`; render floor 2/2 (`check u2-render-floor: 0`), prep floor 2/2 and full suite 94/94 in its worktree (`check u2-prep-floor: 0`, `check u2-prep-full: 0`), sweeps green (`u2-sweep-newpooled`, `u2-sweep-dilutor` 8/8, `u2-sweep-jsonld` 10/10), tsc clean. Its first render-floor run (`check-u2-render-floor-1796215339588-2470429.log`) was red for the recording contradiction — the evidence behind the D6 correction. Known limitation it reported: design-prep's pre-write floor cannot see a site whose package first becomes upgrade-eligible this run (the accepted resolution-order note in D7).
- U3: commit `7740a28acc`; grep verification 0 remaining references in LESSONS.md, history ends with the Applied line. Noted the target line sat at line 94 not the brief's 95 (drift); content matched exactly and was unique.

## Deliberate-break evidence (criterion 3, implementation-time)

Product break: one line added to `photo-gate.ts` skipping `site-2`'s photos.json write in the reply write loop (never committed). Result: the subset pass case turns red — `Expected: "passed" / Received: "blocked"` because the gate correctly refuses the missing file. `check c3-break: 1` — `check-c3-break-1796216808335-3108042.log`. Break reverted immediately after; the file restored byte-identical to the committed head (diff empty). This proves the positive-control cases discriminate a real regression in the CLI write path, complementing criterion 1/2/4's natural red-at-HEAD for the blocking half.

## Abandoned first c3-break run — recovery record

The first `c3-break` invocation was killed by the harness tool timeout (600 s) while waiting in admission — it printed nothing, wrote no capture pair and no `check_start` row, and its run root is empty: the checked command never started. Full recovery record in `cleared-c3-break-abandoned.md` beside the check logs: nothing ran, nothing persists, no grant resources exist for this check. The rerun above is the evidence of record.

## Proof results (original implement pass on head `508f289cc2`; superseded heads noted below)

| Proof | Command (all through akrogon run-check) | Result | Log |
|---|---|---|---|
| Criterion 5 doc | `c5-doc`: `bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts` | 2 pass, 0 fail | `check-c5-doc-1796216821053-3114945.log` |
| Criteria 1–3 completion path | `c1-completion`: `bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` | 7 pass, 0 fail | `check-c1-completion-1796216825699-3115432.log` |
| Criterion 4 design-prep | `c4-design-prep`: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | 91 pass, 0 fail — both photo-floor cases pass | `check-c4-design-prep-1796216876291-3116574.log` |
| Criterion 4 render-sites | `c4-render-sites`: `bun test --isolate --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 26 pass, 0 fail — both photo-floor cases pass | `check-c4-render-sites-1796216936475-3127263.log` |
| Configured checks | `akrogon verify` (setup + cheap on fresh checkout) | `verify setup: 0`, `verify cheap: 0`, `verify leaf 508f289cc2...: green` | `check-setup-1796216943319-3143391.log`, `check-cheap-1796216967080-3143391.log` |

The design-prep suite counts 91 tests here vs the worker's 94: upstream's rebase-in change to `design-prep.test.ts` removed cases independent of this leaf; the leaf's floor cases pass in both counts. `merge_checks` not run — the land run owns them.

## Criterion mapping

1. **Criterion 1** — completion test case `criterion 1: an awaiting_reply dispatch completes blocked and the reply dispatch advances the walk` passes on the committed head through the real hook path (spawned `run-verification-gates.ts --handoff` + in-process `completeDispatch`): first outcome `blocked`/`GATE_FAILED` with state.md unchanged at network-photo-gate index 8, reply dispatch `passed` with photos.json per target and advance to network-homepage-design index 9. Fail-before: planning red `check-c1-completion-red3-…-3865396.log` (`outcome: "passed"` at HEAD = the #975 bug); pass-after: `check-c1-completion-…-3115432.log`.
2. **Criterion 2** — case `criterion 2: a re-entry whose photos.json files predate the phase entry still blocks` passes (blocked, walk stays). Fail-before same red log.
3. **Criterion 3** — subset pass case green on the committed head; absent-record and stale-record cases block; script-level refusals (missing entry clock, foreign network record) exit 1 with the named codes. Discrimination evidence: the deliberate break above.
4. **Criterion 4** — design-prep halt case exits 1 naming site and route before any write; below-floor exemption passes; render-sites halt throws `PHOTOS_FILE_MISSING` naming site and route with byte-identical tree; below-floor exemption reaches the render stage. Lenient readers untouched (no `loadPhotosFile` change in the diff). Fail-before: `check-c4-design-prep-red-…-3236474.log`, `check-c4-render-sites-red2-…-3956720.log`; pass-after: the green logs above.
5. **Criterion 5** — doc test passes (step 3 hold wording + terminal gate-run step); lesson retirement landed in `34dcf4f800` (line removal + Applied append in one diff). Fail-before: `check-c5-doc-1796207524081-2391235.log`.

## Wall times for minute+ commands

- `c1-completion`: ~3 s in-process suite (fixture build cached within the run), plus fixture-network build inside the first full run (~2 min during U1's worktree run).
- `c4-design-prep`: 42 s.
- `c4-render-sites`: 49 s. The plan's hours-scale estimate did not hold — the suite's child-runner renders reuse staged fixture packages; recorded green timing rows for earlier render-sites runs are sub-minute too.
- `akrogon verify` (setup + cheap): ~4 min wall.

No paid sessions, live calls or outside effects: all tests use temporary network roots and workspace state. No budget rows apply.

## Known limitations and unverified criteria

- design-prep's pre-write floor cannot see a site pinned below 1.2.0 whose package first becomes upgrade-eligible in the same run (D7's accepted resolution-order note); every other shape resolves correctly, and the two locked cases pin the contract.
- `gateExcused` can pass the gate on operator accept (D9 reading) — the two floors are the hard stop for exactly that case; recorded in plan for review.
- The CLI's colon-less `HALT <code>` lines stay as-is per the design exclusion.
- Unverified criteria: none.

## Fix history

### 2026-12-02 check.repair round 1 (B) — A's review fixes repaired

B repaired A Fix 1 (missing `rmSync` import in operator-photos-e2e.test.ts) and A Fix 2 (pre-gate render fixture seeding in photo-gate.test.ts and the operator skip baseline) as commits `9c4be017f1`/`825669a7ab` (pre-rebase hashes), plus the B F2 criterion-4 deliberate-break captures (below-floor exemption breaks, both floors, restored byte-identical). Full account in review-B.md "check.repair results". No product change.

### 2026-12-02 check.fix round 1 (A) — B F1 repaired

- Rebased onto origin/main first: new base `d26110e937` (matches akrogon config), lane covers main tip, rebase clean.
- B F1: prose-matching assertions removed from photo-gate-doc.test.ts under the implement-issue removal exception — the refused output is the step-3 route prose; standing-design's model-choice line forbids output-text matches standing in for the reading. The literal gate-command function check is kept. The criterion-5 model-choice reading is recorded in plan.md's implementation notes and the plan seed's "no model choice anywhere" claim corrected.
- Proof on final head `0f50e6d0df7bb53fc57e2a10d858a954dd8feeed`: `check fixa-doc: 0` (`check-fixa-doc-1796218703989-3779973.log`, the surviving literal-command checks); `akrogon verify`: **green** (`check-cheap-1796218731267-3780235.log`). Post-rebase reruns of the merge-lane suites the cheap set does not cover, all green: `check fixa-photo-gate: 0` (30/30), `check fixa-operator: 0` (4/4), `check fixa-completion: 0` (7/7 — criterion 1-3's proof after the rebase). merge_checks not run — the land run owns them.
