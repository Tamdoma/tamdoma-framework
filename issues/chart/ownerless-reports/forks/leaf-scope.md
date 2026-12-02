# Leaves for #953 and #955, and the waits

## Question

1. #953: what does the shared number reader accept?
2. #955: what does the leaf land, given the operator's uncommitted port in the main checkout?
3. Which reports wait, and on what?

### Carries

Lock forks/decision-955-pagespeed-concurrency.md (P1 and P4 only; `Not in scope:` the other proposals). Signposts 4a, 5a, corrected needs N3/N4 (supplied by standing grant), late N7-N9.

## Findings

- #953: `/\d+(?:\.\d+)?/g` at `write-satellite-content/scripts/content-weaver-contract.ts:860,1047,1083,1143,1177`, variant at `:1063` (A,B,C). Strict 3-digit groups keep "1, 2" and "2026, patients" apart (C). "1,800" equals 1800 (B). "three to four" is digit matching, not comma splitting (C), out of scope.
- #955: uncommitted port in the main checkout, `integrations/pagespeed/{commands/collect.ts,README.md}` and `integrations/tests/pagespeed.test.ts` (+94/-20, consumer commit be742d9ba). Writes in `persist`/`persistSamples` are synchronous (`collect.ts:501-512`), so six in-flight calls in one process do not interleave (C 3; B F-955b dropped). akrogon's sync runs `git rebase --autostash` on the main checkout and throws on a conflict (`akrogon/src/sync.ts:204-217`): identical landed bytes restore clean, different bytes stop every later sync until a person resolves them (A, B R6, C 3).
- #682 needs a door-run recorded triage capture before handoff (spider-triage-rows/forks/live-proof.md precedent); the door's nested `claude -p` was denied by the host on 2026-12-01.

## Taken

A's pick under Full autopilot, 2026-12-01, not operator words.

1. #953: one number reader used at all six scan sites, matching `\d{1,3}(?:,\d{3})+(?:\.\d+)?` before `\d+(?:\.\d+)?`, commas removed before the value is read. "$1,800" in a claim and on the page bind as 1800; "1, 2" stays two numbers. Rejected: `[\d,]+` (merges list punctuation, C). Decided by the report's Expected.
2. #955: the leaf lands the main checkout's port, copied from `slots/955-port.patch` (saved by A from `git diff` on 2026-12-01), byte for byte unless review finds a named defect. A Pending step names the main checkout's three files for reset after the land. Rejected: rewriting the port (risks the autostash conflict for no gain).
Correction 2026-12-01 (A, while drafting): Q2's byte-for-byte rule cannot hold, because criteria 3 and 4 need new cases in `integrations/tests/pagespeed.test.ts`. Replaced by: at handoff A stashes the main checkout's three files (`git stash push -m "955 port, ownerless-reports" -- <three files>`, restorable with `git stash pop` or `git apply slots/955-port.patch`), so nothing of the port is left for the autostash to restore. The leaf starts from the patch. The Pending step for a reset after the land goes.

3. Waits (each report stays open and is listed under `## Left open` with its row): #795 on N5; #809 #810 #811 on N6; #855 on N7; #682 #848 #858 on N8; #856 on N9. The drafts in analytics-port and truthful-gates are re-audited when their rows are supplied.

Correction 2026-12-01 (A, after final-shape check B G7, G8):
- Q1: the grouped pattern ends with `(?!\d)`, so "1,8000" falls back to the plain pattern (1 and 8000, as today) instead of reading 1800 and 0.
- Q3: #682 is cut under signposts 5a instead of waiting on N8. A leaf adds the `foreign-host` and `placeholder-value` flags (mechanism in site-output-signal/forks/schema-host-placeholder.md Taken), their rule rows, and the triage row; done when a fixture crawl's `findings.json` carries one `schema-review` item per flag through `ingest-spider-findings.ts` (script, local). The triage model's handling of the new row is stated unproven in the leaf, as leaf csp-report-only-wording did; its recorded capture waits on N8. Sources #682 (signposts 2a). N8's consumers become #848 and #858, plus the #682 re-record.
- Q2: the Pending step is already replaced by the stash at handoff (correction above), which answers B G4.

Correction 2026-12-01 (A, after final-shape check C 4, 5): C 5 is B G7, recorded above. C 4: A ran the spider-triage-rows door capture shape once (`akrogon run-check --name capture-682 -- bun capture-page-inventory-ingest.ts --manifest <clean worktree of 62a67b1670>/.../modernmedicalfl-g2b-full/manifest.json`, which launches `claude -p` with `--allowedTools Skill`, no `bypassPermissions`); the host classifier denied the Bash call ("Undermining Oversight") before it ran. The #682 cut stands: the triage row's model handling is unproven in the leaf, and its re-record waits on N8. Worktree removed, checked absent from `git worktree list`.
