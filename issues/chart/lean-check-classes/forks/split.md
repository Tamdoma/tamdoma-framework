# Split: leaves, overlap with lean-tests, shipped entry files, ledger and regrowth

## Question

1. Leaves: how the decided work (classes 1a-4a, wrong-stops 1a/2b/3b, admission reading, named-checks 1a/2a/3a) is cut into leaves, in what order, and with what blocked-by; each affected protection proven to refuse before and after (Destination). Leaf size follows the operator's akrogon change (smaller leaves, inline implement), which is not merged; contents and order are settled now, sizing at handoff.
2. lean-tests overlap: who deletes the tests of a deleted check (this chart's leaf, in the same diff, or the lean-tests audits); how the re-handed lean-tests audits and the held `hook-guard-test-audit` skip them; owners of the three conformance validators (`handoff-fixtures`, `producer-consumer-bindings`, `write-lane-reachability`).
3. N5 and shipped entry files: deleting a hook or checker file ships to consumers on the next push to main (map E9); a consumer `settings.json` naming a deleted entry file with `onFailure: block` stops every tool there until it updates. What this chart does while N5 is pending.
4. Block ledger and regrowth: the block ledger stays through the lean session (map After rebuttals, B D13); how new blocking checks are kept from growing back (map X11).

### Carries

Signposts 3a, 4a with the deterministic-code rule and the eleventh-message correction, 5a, 8a (forks/signposts.md). Split 2a (framework-lean). Taken: forks/classes.md, wrong-stops.md (parallel-workspace constraint), admission.md, named-checks.md. Map: slots/map-merged.md with After rebuttals (E9, X6, X10, X11, carries to split: ledger stays, each leaf only widens what is accepted or names the new refusal, N5 before a shipped deletion merges, mixed install is the failure to check). N3 pending: no protection branch cut before the operator's N3 answer. lean-tests: cut-rule Taken 2026-12-05 (keep rule 1a, hold until the akrogon change merges, 60-minute cap 4a, framework flips to `implement: inline` at that merge), regrowth Taken (no new test file by default), Tamdoma/akrogon#187 (core proof rule). Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Other carries: composition checkers' owner (lean-astro-lane, named-checks), the scoreboard `gate_runs` reading (lean-scoreboard), the selection caller check (lean-walk-control, wrong-stops 3b).

## Findings

- Notes: slots/split-A.md, -B.md, -C.md, -D.md; merged with rebuttals in slots/split-merged.md (`## After rebuttals`).
- Settled without a question: crash fix (checkout root) first and alone; leaves grouped by file owner so no two edit one file; variety proof before the fuzzy-metric cut, and the fuzzy and Lighthouse cuts serialized on `audit-core.ts`; each leaf records a refused input and an allowed neighbour at the real entry, before and after, with no new test file; the deleting leaf deletes the cut branch's tests in the same diff and the successor lean-tests leaves get the deleted-file and reserved-case list; no settings-named hook entry file is deleted or renamed; no stubs; the block ledger stays; one `.claude/hooks/AREA.md` line against regrowth referencing Tamdoma/akrogon#187; the five old satellite config keys stay accepted and unread; the classes 2a member table is a door step before the handoff review; leaf count is sized at handoff after the akrogon change.

## Taken

- 2026-12-05, operator, split round: "1a | 2a | 3a"
  - 1a: mixed files are cut at branch level before N3: wrong-stop branches go, every branch on the N3 proposal or that might be a protection waits for the operator's N3 answer; N3 is no prerequisite for unrelated cuts. Foreclosed: 1b (hold the four mixed protection files whole).
  - 2a: N5 for this chart: deletions of this chart's internal check files (not settings-named entries) ship with the normal release, since each arrives with the file that stopped using it. Foreclosed: 2b.
  - 3a: `validate-handoff-fixtures.ts` and its test are deleted in this chart's dead-and-warn-only leaf; recorded loss: none, since `admin-activate-partner` has no fixtures and the four Lens fixtures are checked by `dev-lens-connector/scripts/verify-connector-fixtures.ts`. Foreclosed: 3b.
