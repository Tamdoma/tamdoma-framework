# Brief-3: refusal replays, adoption, report writer

## 1. Goal

Complete `.claude/skills/admin-factory-update/test/replay-consumer.ts` with refusal replays, the adoption case, and the report writer (plan D10, D12-D16, I1, I5), plus the `skills:typecheck` list entry. Outcome: the script runs end to end, exits 0 only when every assertion passes, writes `<report dir>/report.md`, and prints the full report plus its path to stdout.

Binding facts: worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-replay-harness`; plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/update-replay-harness/plan.md`; new runner `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`; observed agent interval `19 minutes of reflog between fetch and commit (operator-observed, not measured)`; targets: no-op under 2 s, warm replace under 5 s, zero prompts, zero model calls; six 2026-07-28 paths discovered at runtime per plan L1.

## 2. Numbered acceptance criteria

1. Refusal replays on scratch mirror `refusals.fixtures.ts` adapted to real history: dirty owned file, non-empty index, paused merge (MERGE_HEAD not equal to release), cherry-pick in progress, rebase in progress, bad `tamdomasource` URL. Each case restores scratch first, expects updater exit 1, and asserts the tree unchanged (HEAD plus full inventory). Incoming-tree cases (top-level `.spec`, top-level `issues`) run against synthetic release builds, never consumer data.
2. Adoption case on the historical consumer without marker: first run exits 2 with a stop list; the harness records the list verbatim and checks it contains the six 2026-07-28 framework-owned edited paths (discovered from the list at runtime); `--overwrite` then completes with exit 0 and those paths in the commit body. If the list lacks six recognizable paths, the harness stops and records the actual list for review instead of asserting containment (plan L1).
3. Report `<os.tmpdir()>/replay-factory-update/<timestamp>/report.md` contains: baseline single-skill wall time, flags used, spec write count; observed agent interval labeled observed; candidate cold/warm/no-op medians with min, max, sample counts; prompt count 0 and model-call count 0 with the one-line method; inventory unchanged; owned tree equal to release; commit count 1; targets with pass/fail each; refusal case table; adoption stop list and commit body quoted verbatim; a Manual observation section (brief-4 fills the outcome; this brief writes the section with a `PENDING` marker the harness replaces only when `--observe-note <file>` is passed... simpler: the harness reads an optional fourth positional note file; if absent the section says `PENDING: filled by the acceptance run`).
4. Stdout prints the full report content plus the report path; harness exit is 0 only when every assertion passes and every target is met, else exit 1 naming the failure. A failing target is recorded with its iteration; this brief does not edit the updater (a measured failure becomes a B-directed repair).
5. `skills:typecheck` in `package.json` gains the new file path, keeping the existing flag set; `bun run skills:typecheck` passes on the harness.

## 3. Read-first list

- Plan D10, D12-D16, I1, I5, L1 (path above).
- `.claude/skills/admin-factory-update/test/refusals.fixtures.ts`: the case list and unchanged-tree assertion shape to mirror.
- Brief-1/brief-2 landed code in `test/replay-consumer.ts`: reuse setup, restore, inventory, timing, scenario JSON.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Extend `.claude/skills/admin-factory-update/test/replay-consumer.ts` only: `replayRefusals(scratch, release)`, `runAdoption(scratch, release)`, `writeReport(dir, data)` plus the optional note-file positional, final `main` wiring all stages in plan order (setup, baseline, samples, refusals, adoption, report, final integrity), exit-code rule from I5.
- Edit `package.json`: append `.claude/skills/admin-factory-update/test/replay-consumer.ts` to the `skills:typecheck` command. No other keys.

## 5. Do-not, reasons and exceptions

- Do not commit consumer history or `.env` contents into the report or the repo; reason: plan V5; exception: none (report lives under `os.tmpdir()`; the six paths are file paths, not contents).
- Do not edit `scripts/run-factory-update.ts` for a failing target without a B-directed repair; reason: updater edits need recording and review; exception: a revised brief from B.
- Do not weaken an assertion to make the run green (e.g. skipping containment on a thin list); reason: L1 prescribes stop-and-record; exception: none.
- Do not change plan scope or an interface; return a mismatch with evidence instead; exception: a revised brief from B authorizing that change.
- Restated: no consumer data in repo, no solo updater edits, no weakened assertions, mismatch over scope change unless B revises the brief.

## 6. Ordered steps

1. Read the section-3 files and landed code (all criteria).
2. Add refusal replays (criterion 1); prove each case exits 1 with tree unchanged on the real-consumer scratch.
3. Add the adoption case (criterion 2); prove stop-list containment plus commit-body paths, or the L1 stop-and-record path with the actual list pasted.
4. Add the report writer, note-file positional, stdout print, and exit rule (criteria 3, 4); prove a full run writes `report.md` and prints it.
5. Add the `skills:typecheck` entry and run it (criterion 5).
6. Run the section-7 command.

Advisory size: 2 files, under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree. Changed-test command only:

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun run skills:typecheck` for criterion 5 and real harness invocations for evidence.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. Report the refusal table, adoption verbatim quotes (or L1 record), one full report output, the typecheck result, and the changed-test result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
