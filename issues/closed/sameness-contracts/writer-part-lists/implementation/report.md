# Implementation report: writer-part-lists

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66` (origin/main). Head: `e46bec218d` (branch `writer-part-lists`).

Refresh: `git fetch origin` + `git rebase origin/main` before the first unit — branch was already on current main (2535529727), no-op, base unchanged.

## Changed files and reasons

Commits on the lane (oldest first):

- `abf91c1a6e` test: post-state proofs red ahead of product code (plan.synthesis test commit)
- `2535529727` test: trailer citations for fixture docs
- `f73d56c567` (worker 1) — all 15 `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md`: `required_sections`/`optional_sections`/`body_link_host` lines and "Cover these parts" lists removed; duties restated without part names; never-host kinds keep refusal wording; host kinds keep the `[[BODY_LINK_HOST]]` emit rule keyed to the writing brief's client-link rule; topn_list keeps the locked "ranked list" heading-ending duty (criterion 1).
- `3bf10a5c52` (worker 2) — `scripts/page-kind-parts.ts` deleted; `assemble-page.ts` drops `partLabelsFor` import, `normalizeLabel`, `part_label_heading` loop; `verify-network.ts` drops the ITEM_KIND entry; `repair-paragraphs.md` drops the repair bullet; `page-kind-anatomies.schema.json` drops the three fields (criteria 1, 2).
- `e46bec218d` (worker 3) — `lanes/satellite.md` drops the restore sentence, points at template duties + `direction.section_intents` (criterion 3); `quickref.md` `## Writing brief` gains the one client-link placement bullet; `write-satellite-batch/SKILL.md` places the sentinel "where the writing brief's client-link rule allows" and drops the dead `per-site.md` pointer (criterion 4); `prep.md` states required_facts are facts, never stock wording, never an every-page disclosure instruction (criterion 5).

## Commands run and results

Worker evidence: `check w1-direction-instructions: 1` (kind tests green; sibling-scope red), `check w2-assemble: 0`, `check w2-contract: 0`, `check w3-new-rules: 0` — logs under `implementation/check-*`.

Lane picks (each followed by the changed-tests rerun):
- `check pick-u1-direction: 1` — after U1, 5 remaining red all in U2/U3 scope (`check-pick-u1-direction-...-191818.log`)
- `check pick-u2-targets: 1` + `check pick-u2-assemble-contract: 0` — after U2, only U3 scope red
- `check pick-u3-direction: 0` — 24 pass, 0 fail on `e46bec218d`

Criterion proofs on head `e46bec218d`:
- C1 `check pick-u3-direction: 0` — `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`, 24 pass: all mandate patterns absent, all kept-duty tokens/patterns present.
- C2 `check proof-c2-assemble: 0` — `bun test --isolate -t 'home body' ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`: `## Who writes it` home body assembles `ASSEMBLY_OK`.
- C2 `check proof-c2-naming: 0` — `git grep -n "PART_LABELS\|part_label_heading" -- . ":(exclude)**/*.test.ts"`: no output outside tests.
- C2/C3 `check pick-u2-assemble-contract: 0` — schema-vs-fixture pair validates; 6 pass.
- C6 `check proof-c6-spine: 0` — `bun test --isolate --timeout=240000 -t 'untouched' ./.claude/hooks/tests/client-voice-spine.test.ts`: `(e-untouched)` untouched capture assembles (1440ms); `(h)` untouched post-review network assembles + finalizes + verifies (4972ms). Wall time 7.27s. Captured bytes untouched: fixture-tree edits in the test commit touched only README/meta.json consumers lines.
- `akrogon verify` on committed head `e46bec218d`: **green** (`verify leaf e46bec218d202fdb36d10eff95a26595968b7f32: green`).

## Known limitations

- Instruction criteria 3–5 are text proofs: the client-link rule and required-facts rule are enforced by review, not a new check (design Q2·2a/Q3·3a reject the detector).
- Heading floor (`cross_site_heading_repeat`) unchanged per lock; #530's uncovered part stays open on GitHub.
- `assemble-page.test.ts` runs of the other 76 tests happened at `pick-u2-targets` scope earlier; the full file runs inside `akrogon verify`'s fresh checkout (green).

## Unverified criteria

None.

## check.fix pass — merge-attempt repair (2026-11-03)

Context: merge attempt `91f5095a-685f-4fdd-b229-fe3e68bb67fd` rebased onto `b151525b7e` (new base) and rejected at tested head `82f498da1c` — `akrogon verify` red on `bun test --isolate ./.claude/skills/write-satellite-content/test/` with 4 failures. review-B.md handed A two items: F1 (stale part-label expectations in `reader-focused-copy.test.ts`) and F2 (replay helper discovers imports from HEAD for both revisions).

Reproducing command (B's, run through `akrogon run-check` on rejected head `82f498da1c`):
`bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`
- Red before: `check fix-red-repro: 1` — 30 pass, 4 fail, matching B's named failures.
- Green after: `check fix-green-repro: 0` — 34 pass, 0 fail on `ee062efeeb`.

Repairs (one commit each):
- `0d0218fefb` — F1: `reader-focused-copy.test.ts` no longer demands removed part labels (`the confirmation`, `the onward reading`, `how it researches`); asserts the kept duties (contact-path acknowledgement, onward reading, research method) instead. `Test-Change:` trailer cites brief criterion 1 and the merge output.
- `ee062efeeb` — F2: `content-batch-replay.ts` `assembleClosure(rev)` discovers imports inside each revision's own sources (`git show` for content, `git cat-file -e` for existence), so BASE_REV stages `page-kind-parts.ts` even though HEAD deleted it. `Test-Change:` trailer cites the merge failure.

Refresh: `git fetch origin` shows `origin/main` still `b151525b7e`; branch already on top, no rebase.

Proofs on `ee062efeeb` (all inputs reran after repair):
- `check fix-full-satellite: 0` — `bun test --isolate ./.claude/skills/write-satellite-content/test/`, 570 pass, 0 fail (covers C1–C5 proofs plus the repaired files).
- `check fix-spine: 0` — `bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`, 190 pass, 0 fail (C6).
- `akrogon verify` on `ee062efeeb6792eb8d5659739490bfbe5d5a6969`: **green** (`verify leaf ee062efeeb...: green`).

Handoff SHAs: prior reviewed base `09e80803763418b4852c06ad7fbd353df3fb4a66`, prior reviewed head `e46bec218d202fdb36d10eff95a26595968b7f32`, rejected head `82f498da1c3c6d700a3d0ab4341314ddb0483542`, handed-off base `b151525b7e0c368572bc4a6601734559a1c2ede1`, handed-off head `ee062efeeb6792eb8d5659739490bfbe5d5a6969`.
