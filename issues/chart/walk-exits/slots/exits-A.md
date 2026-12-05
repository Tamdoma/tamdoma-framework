# Fork notes, slot A: exits (2026-12-03)

Written before reading exits-B.md or exits-C.md.

## Q1 (#1010)

- Pick: advance-phase stops listing a deferred progression once every unit of its handoff is proven complete at the current revision by a later attempt. It uses the rule failed records already get: `unitsProvenComplete` (`.claude/workflow/scripts/advance-phase.ts:639-666`), applied in the deferred loop (`:980-991`) beside the `signalOriginRetired` exemption. One reader, one existing proof rule, and units split across two round-2 batches are covered because the proof reads unit outcomes, not one dispatch. Cost: the deferral entry stays in hook state as history until an existing clear runs. That matches how failed records are treated ("history, not blockers", `:886-888`).
- Rejected: (a) widen `takeDeferredProgressionsForRerun` (`hook-state-tracking.ts:2578-2612`) from equal handoff path to unit coverage by one rerun. The hook has no unit-outcomes manifest at that point, and it misses split reruns (C, map rebuttal 1). (b) the failed-record supersede by any later same-skill completion (`recordSupersededByRerun`). It has no unit check and would clear on an unrelated sibling batch (C). (c) TaskStop clears or re-judges the frozen shell snapshot. A stopped worker's shell may still write files, and it would reopen unverified work with nothing redone (B).
- Evidence: better-than-training · current source read 2026-12-03 · `advance-phase.ts:639-666`, `:886-899`, `:980-991`. `hook-state-tracking.ts:2600-2605` (path equality). `skill-completion.ts:911-915` (retire call on a verified record).
- False expectations: none known pin "a deferral blocks after its units are proven complete". The plan greps `deferred_progressions` tests in `.claude/hooks/tests` and `.claude/workflow` tests.
- Pitfalls: excusing a deferral whose units were never redone. Removed because `unitsProvenComplete` requires current complete proofs from a replacement attempt (`:656-665`). A deferral with no handoff or no units keeps blocking.
- Question not asked: none.

## Q2 (#1003)

- Pick: when a dilutor-choice for a withdrawn URL (in the ledger's `withdrawn_dilutors`) is null, the apply pass in verify (`verify-network.ts:1205-1273`) and finalize (`finalize-network.ts:287-310`) removes that URL from the affected pages' `dilutors.json` entries, keeping each page's row with its remaining dilutors so the brief fallback (`finalize-network.ts:237-238`) cannot restore it, and from the manifest's dilutor links. The existing page check then raises `outbound_link_unplanned` (`content-weaver-contract.ts:1327-1331`), whose links repair removes the link and cites the host in plain text. A null choice for a URL that is not withdrawn keeps today's `NO_REPLACEMENT_CHOSEN` (voluntary refresh keeps a live link). Observable: one verify opens a link repair and no halt, and after that repair verify passes. The `WITHDRAWN_DILUTOR_LINK` halt no longer fires for a URL whose null choice is recorded.
- Rejected: (a) A's map form, where withdrawn URLs leave only the outbound allowlist. Briefs and `dilutors[]` still carry the URL, and the writer rule links every `dilutors[]` URL (B, R1). It would also strip links that a pending swap should replace (C). (b) drop rows at withdrawal time in predeploy. A fitting swap would lose its row (B).
- Evidence: better-than-training · read 2026-12-03 · `verify-network.ts:750`, `:1137-1186`, `:1205-1273`, `:2822-2832`, `:2952`. `finalize-network.ts:237-238`, `:295`. `update-cycle.ts:43-55`.
- False expectations: `verify-network.test.ts:7253` ("a refresh idea rejected NO_REPLACEMENT_CHOSEN gives no exemption; the still-linking page halts") pins the loop and becomes false for withdrawn URLs. `finalize-network.test.ts:1111` stays true for non-withdrawn null choices.
- Pitfalls: a page left with zero dilutors trips a per-page dilutor floor. Removed by the plan reading the floor and a done-criterion proving the page passes with one dilutor fewer (signpost 2a accepts it). Two repairs open for one link (swap and unplanned). Removed by gating the drop on the recorded null choice only.
- Question not asked: does the dilutor-choice unit doc (`subroutines/units/dilutor-choice.md:28`) state the withdrawn exit? It should, in one sentence.

## Q3 (#1005)

- Pick: both scripts resolve every path argument through `resolveRepoPathField` (`.claude/skills/_shared/libraries/repo-paths/index.ts:178`), so repo-relative and absolute paths work from any cwd. `runCheck` reads and validates `--network-config` before the observations verdict, so an unreadable config exits with the config loader's path error. A missing `--output-dir` stays a legitimate "not yet researched" for a fresh network. The docs (SKILL.md step 2, `build-providers-file.md`, `build-pools-file.md`) run the scripts from the repo root, and "Run from the skill directory" goes.
- Rejected: requiring absolute paths (adds a refusal and changes every handoff). Fixing only the order (leaves two path conventions).
- Evidence: better-than-training · read 2026-12-03 · `build-providers.ts:570-606`, `:643-653`. `build-pools.ts:1244-1281`, `:230`, `:316-317`. repo-paths `index.ts:75-90`, `:178`.
- False expectations: any test running the scripts with cwd set to the skill directory and relative fixture paths. The plan greps `arch-discover-providers` tests.
- Pitfalls: temp fixtures outside the repo. Absolute paths pass through unchanged (C). Stale sibling docs: grep the skill for "skill directory" (C).
- Question not asked: none.
