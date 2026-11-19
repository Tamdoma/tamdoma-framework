# Rebuttal D: held-files

Re-checked at HEAD 513133c1e, 2026-11-18.

## Disagreements with the merged map

- G1 (F1, missing): both download paths stage inside the committed tree. The fresh pull downloads straight into the run folder (`integrations/seo-spider/shared.ts:835-842`). The reuse path stages in `seo/<site>/crawls/.staging-<run>` (`shared.ts:874-880`). A local strip after download therefore still leaves the project in the tree when the pull is interrupted, which is B's pitfall. Change: download into `.temp/` (ignored, and blocklisted at `step-baseline.ts:23`), strip there, then move `raw/` into the run folder. The project file then never exists under `seo/` on any exit.
- G2 (Reproduction, wording): the line "the unpushable file now lands in HEAD" (C) and my 1.5 s measure show the commit sits near the 2 s limit, not that it always lands. Under load the same add fails the whole step commit (`step-commit.ts:544-548`). Both outcomes are bad, and both go away with the strip. Say "lands in HEAD or fails the step commit".
- G3 (Systems, misattributed weight): the unfrozen-record class is listed as D,E with C "outside", but C's own line reproduces it at head ("a bare `advance-phase.ts --from` close still yields `outputs never frozen`"). It is a reproduced mechanism of #698's second half, not a side note.
- G4 (F2, missing lock note): the binding decision says readers "print the live list" (`issues/closed/hold-report/held-file-list/design.md`, hold-report Taken, readers bullet). Any grouped form amends that wording. The purpose clause, "so a skill no longer reads only passed while files are held", is kept. The fork record should say this is an amendment, taken under autopilot.

## The five differences

1. Strip locally, staged in `.temp/` (G1). I withdraw my VPS-move option: it changes the remote PowerShell script, so its proof needs a live crawl and an operator grant. Dropping `--save-crawl` has the same block, and the docs do not show exports run without it. The local strip proves fully with the fake runtime.
2. Gitignore line: no. With G1 the file never exists under `seo/`, so the line guards a state that cannot occur, and it does not clear an existing hold (binding L5). If the door rejects G1, then yes, because the interrupted-pull leftover needs some owner.
3. Always grouped, one form. The byte-budget switch (B) is two modes, and its count-only branch drops the reason. A single-path group may print its path, since that is the same line with N of 1. A group cap is acceptable only with a closing line that gives the remaining groups and paths. A silent cap repeats the #580 failure.
4. advance-phase stdout: summarized. It goes into context through the Bash result the same way, and one helper with one form is fewer parts. `held-files.ts` stays the one full list.
5. Third leaf, yes, with one condition below. The strip removes one trigger. Any retried step with an unfrozen record still holds its whole output and feeds the stock that #699 prints. C's line is the reproduction my gate asked for.

## Lock checks

- K1: the third leaf changes what commits. Files that hold today under an unproven root would commit. The prior leaf's Taken keeps "what holds, what commits" unchanged, and the operator's 2026-10-12 words are "unproven files never committed". This fix needs an operator decision on the needs sheet before it becomes a leaf. Under autopilot, chart it as blocked on that row, or record it only.
- K2: dropping `--save-crawl` and my withdrawn VPS move both break the hard limit on live crawls at charting. They need a grant row.
- K3: B's pull-owned size refusal is a new check. Signpost 3a needs its owner, evidence, failure and recovery named. With the strip it has no failure left to catch.
- K4: the gitignore managed block does not break 5a. The writer owns a marked region.
- K5: no option changes the four print points or the one-entry-per-path store.
