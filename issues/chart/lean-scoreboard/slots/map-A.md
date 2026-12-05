# Map A: lean-scoreboard

Written before reading map-B.md and map-C.md.

## Facts inspected (2026-12-03)

- F1 Fix-loop records exist, written by akrogon: `issues/log.jsonl` (9,778 phase moves, each with `fix_rounds`, `attempts`, `verdict`; 243 carry `failure`), `issues/merge-attempts.jsonl` (1,404 attempts: merged 908, red 476, ejected 14, held 5), `issues/verify-runs.jsonl` (4,132 runs; 449 commands carry `failures` with test names, 89 a `rerun`), `issues/timings.jsonl`.
- F2 Merge-red cause: `merge-attempts.jsonl` has no reason field. Joining `attempt` to `verify-runs.jsonl` links only 35 of 476 reds (the `attempt` field is recent); 34 of those name failing tests. Before that, a red merge has no recorded cause. Monthly reds: Oct 233, Nov 228, Dec 15.
- F3 Client-run block ledger exists: `.claude/hooks/infrastructure/block-ledger.ts` appends one line per hook refusal to `<git common dir>/tamdoma-blocks.jsonl` (since 2026-10-16), with `rule`, `code`, `skill`, `session`, `file`, `diagnostic`, `test_run`. Local copies: Buffalo Exterminators 119 real blocks (2026-11-10..12-01; top codes fork-scratch 42, spec-path 34, handoff-schema-invalid 15), Yale Pest 19 (2026-10-19..11-28).
- F4 Nothing of a client run reaches GitHub: the consumer `.gitignore` written by the framework ignores `.spec/` ("consumer-owned runtime state"); the ledger lives under `.git/`; `git ls-files .spec` is empty in Buffalo Exterminators. N4 (read consumer repos on GitHub) therefore yields marks, versions and committed outputs, never blocks, rounds, minutes or tokens.
- F5 Transcripts of client sessions on this machine: about 93 Claude sessions under `~/.claude/projects/-home-ivan-Work-personal-*` since 2026-10-03; 65 fixture run captures under `~/.claude/projects/-tmp-akr-run-run-*` (akrogon run-check). Tokens and minutes per turn can be read from these the way the chart door's `scripts/chart-usage.ts` already does for door seats.
- F6 Operator, N4: "Most of them are outdated on the PC, but they're updated on Github". Client walks run on other machines too, and their ledgers and transcripts are not here.

## Forks

### K1 Where client-run numbers come from

- (a, rec) Two sources, each for what it can prove. Real runs: the block ledger plus transcripts on the machines that ran them, read by one read-only script (this machine for the baseline). Controlled runs: one recorded fixture walk per kept blueprint through `akrogon run-check` (standing paid grant), the same runs 3a already needs as "one thin real run per touched blueprint". Cost: real-run coverage is only what reaches this machine; fixture runs cost paid sessions.
- (b) Fixture runs only. Clean before/after comparison, but says nothing about where real clients stop.
- (c) Every consumer commits a small run record outside `.spec/` so GitHub holds it. Broad coverage, but it changes every consumer and overlaps lean-deliverable-record (7a). Invites a second record format.
- Could break later: (a) ties numbers to whichever machine ran; (c) ships a new committed file to every client repo.

### K2 What counts as a false stop and a repair round, by script

- A block is an objective fact (ledger line). Whether it was false is not: it needs a judgment of whether the agent's action was actually wrong. Rec: the script counts blocks by code, plus an objective proxy (same tool action retried and passed with no change to the blocked input), labelled a proxy; a model reads a sample per top code and labels false or right, with reason recorded. Matches the 4a rule: script counts, model judges.
- Repair round (client): a phase or batch unit re-dispatched after a failed check. Which record shows it is open: dispatch records are deleted at phase advance (`hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords`, per map-merged).

### K3 Fix-loop scoreboard: who owns the reader

- (a, rec) The records are akrogon's (it writes them). A read-only summary belongs in akrogon (it already has `akrogon flaky`, `akrogon status`) as a seed per 8a; the missing merge-red reason (F2) is an akrogon seed too. This chart records the baseline numbers once by query.
- (b) A framework script reads `issues/*.jsonl`. Faster to land, but a second reader of akrogon's format in another repo (8a "one implementation per job").

### K4 Permanent script vs one-off record

- (a, rec) The baseline is a committed record (numbers plus the exact query), not a permanent test; later charts rerun the same query to report. A permanent report-only script only where reruns are frequent (client-run reader). Cost: a script that lives must be kept working.
- (b) One-off record only. Cheapest; later charts redo the query by hand and drift.

### K5 Window and noise

- Rec: fix-loop window 2026-10-03..2026-12-03 matching the intake hotspots, satellite excluded by name. Fixture runs: median of 3 per blueprint where cheap, else 1 with the spread stated. Model variance between unchanged paired runs is the main noise.

## Pitfalls over the lifetime

- P1 A telemetry system larger than what it measures. Removed by K4a and by reading existing records only.
- P2 Counting what is easy (blocks) as what matters (false blocks). Removed by K2's model-labelled sample.
- P3 A scoreboard nobody reruns. Removed by each later chart's leaf citing the record and rerun query.
- P4 Fixture runs drift from real clients. Removed by picking the fixture from a real finished project.
- P5 Client data copied into committed records. Removed by counting only codes, times and counts, never diagnostic text or transcript content.

## Questions a practitioner would ask

- Q1 Which decisions will the scoreboard change? If none, measure less.
- Q2 What is the run unit: a blueprint walk, a phase, a session?
- Q3 How many runs before a difference is real?
