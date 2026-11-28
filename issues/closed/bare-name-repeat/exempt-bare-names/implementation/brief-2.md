# Brief U2 — delete the dead `CollectedPage.sentences` chain in verify-network.ts

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/exempt-bare-names-u2`
Created at commit: `8734387aae32381a7a94b72a517c5eb06bd40493` (leaf HEAD; no chunks must land first, wave 1 of 1, no shared test resource, no consumed worker output)
Paths this unit owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only

## 1. Goal

Implement plan decision D4: delete the unused `CollectedPage.sentences` field and the dead chain feeding it, so the network-text collector is the only repeat collector. copy-evidence.json output is unchanged by construction — serialization never read `sentences`.

## 2. Numbered acceptance criteria

1. `bun run skills:typecheck` passes (this is the compile proof that no declaration or fill of `sentences` survives).
2. `bun test --test-name-pattern "dossier rows" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes unchanged (the ranked-row behavior tests).
3. `bun test --test-name-pattern "verdict bound before the change" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes unchanged (copy-evidence bound-verdict behavior).
4. The file no longer contains the identifier `CollectedSentence`, the field `sentences` on `CollectedPage`, or the `isDossierRow` import.
5. You write and edit no test file. Any test that is wrong or stays red once your code is correct is a mismatch returned to the plan author.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — the whole deletion chain lives here:
  - line ~1292: `interface CollectedSentence` — delete.
  - line ~1307: `sentences: CollectedSentence[];` on `interface CollectedPage` — delete.
  - line ~1342 `collectPageCopy`: drop the trailing `geography: DossierGeography | null = null` parameter; delete the `dataRows` computation (~line 1394) and the comment above it; delete the `sentences` computation (~lines 1404-1406); remove `sentences: []` from the null-body early return (~line 1371) and `sentences` from the final return object (~line 1407); simplify the `allSentences` mapping so the positional `olOrd`/`liOrd` keys are no longer carried (keep `positionedPageSentences` as the source — do NOT switch to `pageSentences`, that would alter `client_mentions` punctuation and copy-evidence output).
  - `collectAffectedCopy` (~line 1416): drop the trailing `site.geography` argument.
  - `collectPeerCopy` (~line 1424): delete the `peerCity`/`peerGeography` lines and their comment, drop the `dossier` parameter, drop the trailing `peerGeography` argument in the inner `collectPageCopy` call.
  - `collectCopyEvidence` (~line 1467): drop the `dossier` parameter and its use in the `collectPeerCopy` call; update the call site at ~line 2663 which passes `inputs.dossier` last.
  - line ~49: the `isDossierRow` import — delete.
  - The `rankedDataRows` import and the re-export at line ~1287 (`export { aboutSentences, normalizeSentence, pageSentences, positionedPageSentences, rankedDataRows }`) STAY — locked by the design.
- The ponytail rules at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, one commit. Verify each removal against its uses: `siteCity` (line ~352) stays — it has other callers; `DossierGeography` stays — used at lines ~252, 773-813; `inputs.dossier` stays for other consumers. After editing, grep the file for `sentences` — only `exempt_sentences`, `disclaimer_sentences`, `pageSentences`, `positionedPageSentences`, `aboutSentences` and prose comments may remain.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or any other source file — return a mismatch with evidence to the plan author instead; the exception is a revised brief authorizing it.
- Do not remove `rankedDataRows` (import or re-export), `positionedPageSentences`, `exempt_sentences`, `client_mentions`, or the `pageMarks` logic — they are live surfaces feeding copy-evidence.json, whose output must stay unchanged.
- Do not reformat or refactor unrelated code — smallest diff wins; a lazy senior deletes exactly the dead chain and nothing more.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 8734387aae32381a7a94b72a517c5eb06bd40493` and make the unit's one returned commit.
- Restated: delete only the dead chain, keep every live surface byte-identical in behavior, no stash — each because it either breaks a locked decision or corrupts a sibling's work; the only exception is a revised brief from the plan author.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
2. Read the chain end to end (lines 1286-1495 plus the call site at ~2663) before editing.
3. Apply the deletions.
4. `bun run skills:typecheck` — green; iterate until the compile surface proves the deletion complete.
5. Run both test commands — green.
6. Grep the file for `sentences` and confirm only the permitted identifiers remain.
7. Commit with message `refactor(verify-network): delete the dead CollectedPage.sentences chain` (or equivalent), no Test-Change trailer needed.
8. Reread section 8 and fill the report.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun run skills:typecheck`
- `bun test --test-name-pattern "dossier rows" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test --test-name-pattern "verdict bound before the change" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

Keep output through `akrogon run-check --name u2-<label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines. Run nothing else: no `akrogon verify`, no other suites.

## 8. Done-when, evidence and report

Done when typecheck and both test commands are green on your committed diff, the diff touches only `verify-network.ts`, and the grep in step 6 confirms completeness. Paste command results (short excerpts) with their `check <label>: <exit> <path>` citations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
