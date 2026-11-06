# Implementation report: writer-move-duties

Serial-solo run: the final plan holds one unit (U1) in one wave, so A implemented the leaf itself with no sub-briefs or worker worktrees. Most of the unit landed during plan.synthesis (the pass edits the same files it proves); this pass ran the refresh, confirmed proofs on the committed head and ran `akrogon verify`.

## Base and head

- Base (AKROGON_BASE): `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`
- Committed head: `02cfae2d35fbf155fa043a23ba9813aabdc528a1`
- Refresh: fetched `origin`, `origin/main` already at `fe9b363b37`; `git rebase origin/main` reported "Current branch is up to date" — no move, nothing to record beyond this line.

## Changed files and reasons

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` — Duties rewritten per design 1a and its correction text: all five ordered-move bullets removed; identity-only, local-claims, final-paragraph host-link ban and who-writes-under-no-heading duties kept verbatim from the design; "The section plan comes from `direction.section_intents`." added. Client-link sentinel, precedence paragraph, dilutor rule and Validation unchanged.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` — opening-on-what-the-reader-came-for bullet and ordered scope/method/values/geography/calm-next-step bullets removed; identity-only + no-invented-dates + self-description ban and the conditional timeline kept; same section-plan line added. Validation, supplied-facts splice and link rules unchanged.
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md` — Editorial direction: `reader_purpose` now binds to this publication's own words, never a sibling sentence pattern; `section_intents` bound to this site's own editorial moves, never a restatement of the page kind's duties.
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — new cases: home/about name no fixed moves and attribute the section plan; home/about keep fidelity duties; prep states both new constraints. `Test-Change:` trailer on its commit.

No schema, script, fixture, recording or doc change. Consumers `lanes/satellite.md` and `kit/quickref.md` verified byte-identical — their wording names no removed move (plan D6).

## Commits

- `877cacf17b test(writer-move-duties): planned reds for move-duty removal and prep guidance` — Test-Change trailer citing the test file.
- `02cfae2d35 feat(writer-move-duties): drop ordered move duties from home and about; bind intents and purpose to the site`

## Criterion proofs (each ran on head 02cfae2d35, green)

- Criteria 1–3: `bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — `check instructions-green: 0 implementation/check-instructions-green-1793802634407-3504318.log` (32 pass).
- Criterion 4 gate: `bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts` — `check c4-direction-gate: 0 implementation/check-c4-direction-gate-1793802638104-3504677.log` (6 pass).
- Criterion 4 Summit seed replay: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` — `check c4-summit-replay: 0 implementation/check-c4-summit-replay-1793802649436-3505606.log` (186 pass incl. satellite lane (a) real prepare-briefs reproducing recorded briefs).
- Criterion 4 brief schema: `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — `check c4-brief-schemas: 0 implementation/check-c4-brief-schemas-1793802652017-3509247.log` (22 pass).
- Red demonstrations recorded at planning are cited in `plan.md` (temporary-edit section).

## Wall time for minute-sized commands

- `client-voice-spine.test.ts` run-check: ~9 s test time plus spawn overhead; command wall time under 1 minute.
- `akrogon verify`: several minutes (full cheap set on a fresh checkout); observed result `verify leaf 02cfae2d35fbf155fa043a23ba9813aabdc528a1: green`.

## Verify

`akrogon verify` on head `02cfae2d35`: **green** (all `checks.cheap` lanes pass; see the verify receipt).

## Known limitations

- The criterion-1 absence assertions are bounded phrase patterns, not a semantic move detector: a differently worded move prescription reintroduced later could pass the patterns while violating the intent; review judges that drift.
- Paid/live operations: none. No grants consumed, no credentials needed (`akrogon status` showed no `Missing:` lines).

All four done-criteria verified. No unverified criteria, no open blockers.

## check.fix round 1 — merge attempt `7aec57bb-7c8b-4ff8-8029-cda29ce2946b` rejected

- Rejected run: `akrogon verify --attempt 7aec57bb-7c8b-4ff8-8029-cda29ce2946b`, receipt `4381393c-8413-43ee-ba0f-4ad984860568`, merge scope, exit 1.
- Rejected run's base/built_on and prior reviewed head: base `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`, head `02cfae2d35fbf155fa043a23ba9813aabdc528a1`.
- Recorded failing output: `reader-focused-copy.test.ts:184` expected `how the site researches` — `test:satellite-content` red (619 pass, 1 fail) under `bun run framework:verify` (log `implementation/check-verify-1793803287094-3558266.log`).
- Reproducing command (from review-B.md): `akrogon run-check --name merge-about-duty-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` — red on the rejected head: `check merge-about-duty-red: 1 implementation/check-merge-about-duty-red-1793803412984-3828336.log`.
- Repair (commit `ae04800dd6`, product repair type: stale test expectation, not a product defect): `reader-focused-copy.test.ts` case corrected under the expectation-correction exception — brief criterion 1 and locked design 1a remove the ordered about research-move duty while `research_method` identity grounding stays. The case now pins `research_method` inside the identity-statement bound plus the section-plan line; the stale header sentence dropped. `Test-Change:` trailer cites criterion 1 + design 1a.
- Refresh after repair: `git rebase origin/main` — already up to date; base `fe9b363b37`, head `ae04800dd6036f050282feeea358a8a9619c4013`.
- Rerun of the reproducing command on the repaired head: `check merge-about-duty-rerun: 0 implementation/check-merge-about-duty-rerun-1793803434053-3831139.log` (10 pass).
- Criterion proofs: unchanged inputs (the repaired file proves no plan criterion), earlier greens retained per the rerun rule.
- `akrogon verify` on repaired head `ae04800dd6`: green.
- Wall time: verify ~3–4 minutes; reproducing runs seconds.
