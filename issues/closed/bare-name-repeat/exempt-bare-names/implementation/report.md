# Implementation report: exempt-bare-names

Base: `519043f1863206b7394cc5b75d605ae209997883` (origin/main at implement start). Committed head: `6059077bf4c744e9d49f255063b7ac8d8e37fefe`. No refresh moved the branch: the opening rebase replayed the test commit onto `519043f186` (`8734387aae`), the closing refresh was a no-op. Delegated run, one wave of 3 workers, all worker worktrees removed.

## Branch commits (in order)

1. `8734387aae` test: bare dossier names never repeat, containing sentences still flag — the planned criterion tests, committed before product code (Test-Change trailer).
2. `48f463bf85` fix(network-text): exempt bare dossier business names across every unit kind — U1 cherry-pick of worker commit `7942790c06`.
3. `4ba46f9481` refactor(verify-network): delete the dead CollectedPage.sentences chain — U2 cherry-pick of worker commit `9adbac1011`.
4. `6059077bf4` docs(copy-rule): exempt a text unit that is only a recorded business name — U3 cherry-pick of worker commit `b976f52d14`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/network-text/index.ts` (+8/-2): `bareNameNorms` set (normalized dossier client name plus every provider name of every geography, empty norms dropped) computed once in `collectSite`; the per-unit exempt flag is now `bareNameNorms.has(norm) || (unit.kind !== 'cell' && (...))` with the cell guard untouched on `exemptNorms`/`isDossierRow` (D1, D2).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (+10/-31): the dead chain deleted (D4) — `CollectedSentence`, `CollectedPage.sentences`, its computation, `dataRows`, the `geography` parameter and its two callers' arguments, `peerCity`/`peerGeography`, the `dossier` parameters on `collectPeerCopy`/`collectCopyEvidence` and the call site at main, the `isDossierRow` import, the positional keys in the `allSentences` mapping. `rankedDataRows` (import + re-export), `positionedPageSentences` as the `allSentences` source, `exempt_sentences`, `client_mentions` untouched.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (+1): the verbatim exempt-match bullet (D5).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (+87/-2, test commit before product code): T1/T2 criterion tests plus the `writeProviders` clientName parameter (D6, D7).

Worker reports: `implementation/u1-report.md`, `u2-report.md`, `u3-report.md` (copied from the worker worktrees before removal).

## Commands run and results

Worker-level (in worker worktrees, reports carry details):
- `check u1-bare-names: 0 implementation/check-u1-bare-names-1795628700272-604605.log` — T1 green on the fix (red on base, per planning evidence).
- `check u1-substring-guard: 0 implementation/check-u1-substring-guard-1795628703248-606941.log` — T2 green.
- `check u1-library-tests: 0 implementation/check-u1-library-tests-1795628704788-607566.log` — network-text unit tests, 16 pass.
- `check u2-typecheck: 0 implementation/check-u2-typecheck-1795628744926-616803.log` — skills:typecheck green.
- `check u2-dossier-rows: 0 implementation/check-u2-dossier-rows-1795628747805-617451.log` — ranked-row test green.
- `check u2-verdict-bound: 0 implementation/check-u2-verdict-bound-1795628749584-617637.log` — bound-verdict test green.
- `check u3-rule-doc: 0 implementation/check-u3-rule-doc-1795628707002-608046.log` — copy-rule propagation tests, 12 pass.

Lane-level after each cherry-pick:
- `check lane-c1-c2-after-u1: 0 implementation/check-lane-c1-c2-after-u1-1795628811738-628997.log` — T1+T2 green on the lane.
- `check lane-typecheck-after-u2: 0 implementation/check-lane-typecheck-after-u2-1795628826883-630550.log` — skills:typecheck green.
- `check lane-rule-doc-after-u3: 0 implementation/check-lane-rule-doc-after-u3-1795628833548-633283.log` — copy-rule tests, 12 pass.

## Done-criterion proofs on the final head `6059077bf4`

1. Criterion 1 — `bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` green inside `check proof-satellite-content` (T1 red-before recorded at planning in `implementation/check-c1-bare-names-red-1795628503332-533362.log`).
2. Criterion 2 — same file's "client name among other words" test green (deliberate-break red at planning: `check-c2-substring-break-red2-1795628525955-544002.log`).
3. Criterion 3 — the `ranked row data exclusion` tests pass unchanged inside the same suite.
4. Criterion 4 — copy-cycle tests reading copy-evidence.json pass with `sentences` deleted; typecheck proves no declaration or fill survives.
5. Criterion 5 — the rule file carries the verbatim bullet; the reviewing seat reads it in the diff.

Combined proof: `check proof-satellite-content: 0 implementation/check-proof-satellite-content-1795628871309-637941.log` — `bun run test:satellite-content`, 945 pass, 0 fail, 42 files, 27.47s wall (sized minutes in plan.md; actual under one minute on this host).

`akrogon verify` on committed head `6059077bf4`: **green** — `verify setup: 0 check-setup-1795628879473-647192.log`, `verify cheap: 0 check-cheap-1795628903837-647192.log` (seconds each, in this host).

## Known limitations and unverified criteria

None. All five done-criteria proven green on the final head. No live or paid calls were needed or made (standing design: none for this leaf). No plan deviations: no wrong proof commands, no added Implementation notes, no model-choice readings, no test edits after planning, no removed checks or gates.
