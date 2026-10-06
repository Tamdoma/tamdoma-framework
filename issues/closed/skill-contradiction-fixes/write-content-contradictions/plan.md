# Plan: write-content-contradictions

Synthesis direct from brief/design (`debate: "no"` in state.yaml). Scan all 37 files under `.claude/skills/write-content/` (markdown plus `scripts/competitor-content-metrics.js`), classify every contradiction/stale-fact/wrong-fact candidate, decide each true row by evidence or the judge pipeline, then fix each true row in its own commit inside the skill only.

The base commit at plan time is `e612d10ee` (worktree `issues/worktrees/write-content-contradictions`).

## Decisions

- **D1 — Owned surface.** `.claude/skills/write-content/**` only: `SKILL.md`, `kit/` (3 files), `subroutines/` (24 files across 9 partitions), `libraries/` (3 files), `scripts/competitor-content-metrics.js`. Never edited: the `description:` frontmatter value (scope 4a, byte-stable), the IA Page Type mapping table `subroutines/prep/extract-unit-specs.md:602-620` (sibling leaf `pagetype-forms`), the local-business trigger block `extract-unit-specs.md:198` (sibling leaf `local-coverage-trigger`), and every path outside the skill.
- **D2 — Excluded-surface rule.** Any true row whose chosen side sits on an excluded surface is not fixed here; it is recorded as a sibling-owned row with the owning leaf named. A row with one side outside `.claude/skills/write-content/` (e.g. `_shared/scripts/repairs-envelope.ts:42-50` for the batch-size row) uses the outside side as evidence only, never as an edit target, and joins the report's seed-candidate list.
- **D3 — Row format.** Every candidate row in the scan record carries: id, both sides quoted verbatim with `file:line`, provenance (same-file / cross-file / cross-skill-edge), class (`true` / `look-alike` / `unsure`), and why the two statements apply to the same situation (kills look-alike "fixes" — the chart A-position pitfall). True rows additionally carry deciding evidence or the judge record (pick, accepting second agent, typed rejection if any, judge blind score on evidenced rows).
- **D4 — Decision order.** Evidence first: (1) code that reads/enforces the value, (2) a test asserting it, (3) a confirmed same-field consumer, (4) dated outside source re-read and confirmed by the second agent (stale facts; no quote, no fix), (5) computation with formula source plus exact inputs (wrong-by-math). No-evidence rows: judge agent picks the smallest change fitting operator goals and must record the contract-over-example consideration; a second agent accepts or rejects with a typed reason (breaks named reader → becomes evidenced; not the same case → reclass unsure; real tie → round-6 count rule on the text injected for that route, equal counts keep the judge's pick).
- **D5 — Agent separation.** Scanner, evidence collector, judge, second agent, and fix workers are distinct subagents. The judge never sees `implementation/evidence.md`; it scores every true row blind so its score on evidenced rows is measurable. The second agent reads both.
- **D6 — Commit shape.** One commit per true row, named for the row, covering every in-skill occurrence of the losing side. Prefixes: plain message for evidenced rows, `k4-policy:` for judge-decided rows, `k4-tie:` for count-rule rows. Post-fix, the skill states only the chosen side at every occurrence.
- **D7 — Test/fixture/byte-stable gate.** A row that requires changing a test, fixture, or byte-stable client text (deliverable skeletons in `kit/templates.md`, quoted question strings, fenced output examples) changes it only under the K4 two-direction proof — old test on new text fails, new test on old text fails, both commands and results in the report, and cases/assertions/fixture cases do not go down. If no proof can be produced (no test pins it), the row is a prose fix plus a list of every parser/consumer of that text in the row record.
- **D8 — Dead-looking text stays.** Unused-looking text is kept and listed in the report as a K11 gap item; removed only if a framework test already requires it absent.
- **D9 — Live test coupling.** `hooks/tests/parallel-execution-mandate.test.ts` parses live `SKILL.md` frontmatter (UNIT_EXECUTION_SKILLS, `allowed_prep`, catalog counts) and `inject-context.test.ts:556` requires `subroutines/targeted/violations.md` to exist. Any row touching SKILL.md frontmatter or that file runs `bun test --isolate` on these two files plus the three proof commands.
- **D10 — Base first.** `bun install` then the three proof commands at base, results recorded in `implementation/base-checks.md` (worktree `node_modules` absent at plan time; a check already red at base is recorded, not fixed, and must not get worse). Fix waves start only after base results exist.

## Read-first paths

- `issues/open/skill-contradiction-fixes/write-content-contradictions/{brief,design}.md`
- `issues/chart/skill-model-rewrite/forks/contradictions.md` (K4 final-shape, tie-break, rounds 5-6)
- `issues/chart/skill-model-rewrite/slots/contradictions-A.md` (evidence order, ~22-row prior sample, look-alike pitfall)
- `.claude/skills/write-content/SKILL.md` then every file under `.claude/skills/write-content/`
- `.claude/skills/_shared/scripts/repairs-envelope.ts:40-55` (batch-size evidence), `.claude/skills/_shared/scripts/batch-lane.ts` (consumes `units_per_agent_per_round`, `parallel_max`, `allowed_prep`)
- `.claude/hooks/tests/parallel-execution-mandate.test.ts`, `.claude/hooks/tests/inject-context.test.ts` (live couplings, D9)
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` (esp. leaf-artifacts-authoritative-checkout, report-verbatim-items, quoted-grep-re-run, missing-deps-baseline, input-removal-stale-kit-docs)

## Needed interfaces

- `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` — leaf proof commands, run at base (D10) and head.
- `git commit --only <paths>` per row commit; retry once on `index.lock` contention when fix units share a wave.
- `resolveUnitsPerBatch` / `batch-lane.ts fit` — read-only evidence sources for batching rows.
- No new interfaces, no code changes.

## Checklist by wave

### Wave 1 (3 units, independent)

- **U1 scan** — reads all 37 owned files; writes `implementation/scan.md`: every candidate in D3 row format, deduplicated by proposition across files; writes `implementation/pins.md`: byte-stable text list and every live test/code pin on owned text (per `grep` for `write-content` under `.claude/hooks/`); owns `implementation/{scan,pins}.md`.
- **U2 base checks** — `bun install`; runs the three proof commands at base; writes `implementation/base-checks.md`; owns that file. Shared resource: the worktree (runs install and checks, no edits).

U1 and U2 own disjoint artifacts; U2 is read/run-only on the tree.

### Wave 2 (2 units, both depend on U1)

- **U4 evidence** — for every `true` row in `scan.md`, collects evidence per D4 order (code, test, consumer, dated source re-read for stale facts, computation for wrong-math); writes `implementation/evidence.md` with the chosen side per evidenced row; owns that file.
- **U5 judge** — a judge subagent picks the smallest-change side for every `true` row, blind (never reads `evidence.md`), recording contract-over-example reasoning; a second subagent accepts or rejects each pick with a typed reason; writes `implementation/judge.md` (picks, acceptances/rejections, blind score computed against evidenced rows after both are written); owns that file.

U4 and U5 are disjoint artifacts and independence is load-bearing: U5's blind score is only meaningful if it cannot see U4's evidence.

### Wave 3+ (fix units, partition set at implement start)

- **U6..Un fixes** — rows are partitioned by the set of owned files they touch: at implement start the coordinator groups true rows into at most 3 fix units per wave by file ownership (a row spanning partitions joins the unit owning its first-cited file; cross-partition rows may force sequential waves). Each unit, per assigned row: applies the chosen side at every in-skill occurrence, honors D2/D7/D8, commits once per row per D6, and appends the row's outcome line to `implementation/report.md` (row id, commit sha, class, evidence or judge record, occurrences touched). Report appends are the unit's only shared file — append-only, one block per row.
- **Restart boundary:** any completed row commit is durable; a rerun resumes on uncommitted rows and unwritten report lines. Checks are minutes, not hours.

### Final wave

- **UF report + head checks** — assembles `implementation/report.md` final sections: full scan record (DC1), per-row commit list (DC2), seed-candidate list for out-of-skill-sided rows and sibling-owned rows (DC3, D2), look-alike/unsure no-change statement, K11 kept-text list, judge blind score, base vs head check table; re-runs the three proof commands at head plus the D9 targeted tests when applicable; owns the report.

## Affected docs

No agent or human doc outside `.claude/skills/write-content/` is affected. Inside the skill, each fixed file is listed per row in the report. If no fix lands, the report states that in one line.

## Verification (done-criterion map)

| Criterion | Proof command / evidence | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| DC1 scan record | `test -s implementation/report.md` and per-row field presence checked at review | missing/incomplete record | seconds | report rewrite |
| DC2 true rows fixed, own commit, only chosen side remains | `git log --oneline <base>..HEAD` shows one commit per true row; per-row `grep -rnF "<losing-side text>" .claude/skills/write-content/` returns only the row's own commit message/path or sanctioned remnants recorded in the report | unfixed rows, wrong-side leftovers | minutes | new fix commit |
| DC3 no edits on look-alike/unsure/out-of-skill rows | `git --no-pager diff --name-only <base>..HEAD` lists only files named in row records; zero paths outside `.claude/skills/write-content/` | scope creep | seconds | new commit |
| Leaf proof commands | `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` at head, compared against `base-checks.md` | skill-shape, contract, hook regressions | minutes | any commit |
| D9 targeted tests (conditional) | `bun test --isolate` on `parallel-execution-mandate.test.ts` and `inject-context.test.ts` | frontmatter/consumer breakage | minutes | row touching SKILL.md frontmatter or `targeted/violations.md` |
| Two-direction proof (conditional) | commands and both failing results recorded verbatim in the report per touched test/fixture/byte-stable text | test pinning an unfixed side | minutes | row touching pinned text |

## Open limitations

- A row whose fix requires changing a file outside the skill becomes a seed candidate by design (DC3); it is recorded, not fixed.
- The judge's blind score threshold is unset: a low score is recorded as a gap, per the locked fork.
- The ~22-row estimate is a hint; the scan's own count is the record.
