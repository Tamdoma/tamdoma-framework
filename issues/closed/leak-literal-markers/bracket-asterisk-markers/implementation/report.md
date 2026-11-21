# Implementation report: bracket-asterisk-markers

Serial-solo (plan wave holds one unit); A implemented directly, no workers, no sub-briefs.

- Base: `aa306706b1` (unchanged; branch already on current `origin/main` at all refreshes, fetch clean)
- Committed head: `adac219e12`
- Commits: `e017b03154` test (plan pass), `5420669fcb` product diff, `adac219e12` check.fix F1 repair (test-only removal)

## check.fix repair, 2026-11-21

- Fix F1 (from review-B `Handed to A`): exact-text assertion on the authored Contract bullet refused valid rewordings — a wording check with no one-right-answer source. Repaired by deleting only the `contract doc states…` case (and the now-unused `docPath`); no other expectation changed. Commit `adac219e12` carries the `Test-Change:` trailer.
- plan.md corrected first: criterion-4 proof now recorded as the Contract bullet read by the reviewing seat; dated `## Implementation notes` entry added.
- Rerun: `akrogon run-check --name checkfix-f1-walker -- bun run test:markdown-leak-walker` → 15 pass / 0 fail — `check checkfix-f1-walker: 0 implementation/check-checkfix-f1-walker-1795260869037-2164429.log`.
- `akrogon verify` on `adac219e12`: green (`verify leaf adac219e12324e5864d9623e798d8d697d40c6b7: green`).

## Changed files and reasons

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — added `blankLiteralMarkers(decoded)`: replaces an asterisk run that is the whole content of a matched `()` or `[]` pair with equal-length spaces; `collectPatternFindings` runs `bold-leak` and `italic-leak` against the masked text, every other rule and `lineColumn`/`snippet` keep the unblanked decoded text (D1, D2).
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — Contract bullet stating the bracket-marker rule and known limits `dostava*, povrat*` and `5*4*3`; mismatched pairs and escaped asterisks named as non-markers (D5, criterion 4).
- `package.json` — `test:markdown-leak-walker` script on the line after `test:sb-markdown-leak`, and the token directly after `test:sb-markdown-leak` in `framework:verify:rest-b` (D4, identical edit for the sibling walker leaf).
- `.claude/skills/_shared/libraries/markdown-leak-walker/bracket-markers.test.js` — test committed in the plan pass, unchanged.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 + 2 + 4 (walker tests) | `akrogon run-check --name criterion-1-2-walker -- bun run test:markdown-leak-walker` | pre-commit worktree = 5420669fcb content | 16 pass / 0 fail — `check criterion-1-2-walker: 0 implementation/check-criterion-1-2-walker-1795260567771-2037608.log` |
| 3 (astro gate) | `akrogon run-check --name criterion-3-astro-gate -- bun run test:sb-markdown-leak` | same | exit 0; fail fixture printed its findings, missing/empty dist exit 1 — `check criterion-3-astro-gate: 0 implementation/check-criterion-3-astro-gate-1795260570199-2042259.log` |
| 3 (pitch gate) | `akrogon run-check --name criterion-3-pitch-gate -- bun run test:sb-pitch-markdown-leak` | same | exit 0 — `check criterion-3-pitch-gate: 0 implementation/check-criterion-3-pitch-gate-1795260570200-2042261.log` |
| checks | `akrogon verify` | 5420669fcb | `verify leaf 5420669fcb4a531cdf794586b6264c5fe747ea90: green` — cheap cover incl. `framework:verify:cheap`; `test:markdown-leak-walker` runs inside `rest-b` in the merge run |

## Plan-pass reds (already recorded in plan.md)

- `planned-red-main` — 9 marker cases + doc case red on main code.
- `break-mismatched-pairs` — masking `(*]`/`[*)` silences `italic-leak` (`Received: []`); discarded.
- `break-mask-all-rules` — masking all rules silences `markdown-link-leak` on `[*](/info)`; discarded.

## Known limitations / unverified

- `dostava*, povrat*` and `5*4*3` still report by design (locked known limits, documented in the contract bullet).
- No new column accuracy for entity-encoded text or attributes (design correction pick 1); criterion-1 attribute/entity cases assert absence of findings only.
- Retained-finding positions verified on the plain-text star case (line 1, column 8, unblanked snippet).
- No model stage, recording, grant, paid or live operation in this leaf; no env names, no `Missing:` lines; no count lines needed.

## Docs

`markdown-leak-walker.md` updated per plan. No AREA.md affected (shared library area unchanged in shape; walker is an implementation detail of the two gate scripts).
