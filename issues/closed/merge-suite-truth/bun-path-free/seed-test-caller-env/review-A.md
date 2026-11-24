# Review A: seed-test-caller-env

Base `cd021adb3d21c6df66cba68f808a18ac873b86ec`, reviewed head `c49b7f2f4aaf6e158715346afd339a222c6ab755` (one commit).

## Diff judged

- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — `env: {}` → `env: { ...process.env } as Record<string, string>` at line 24. Matches plan D1 and the design's locked verify-load correction verbatim: "the test's hand-built consumer takes the caller's env, `env: { ...process.env }` at `backlink-capture-seeds.test.ts:24`". Exclusion held: no spawn in `capture-audit.ts`, `build-slice-technical-pack.ts` or `promote-deliverable.ts` changed (diff touches none).
- `learnings/LESSONS.md` + `learnings/history/2026-11-23-cast-fixture-fabricates-env.md` — plan D6 lesson. Claim checked against evidence: the builder (`satellite-replay-consumer.ts:212-216`) copies `process.env` and keeps `PATH`; the pre-change literal carried `env: {}`; `scriptEnv` (line 43) feeds `consumer.env` to the `bun` spawns. The claimed mechanism matches the code. History file links #851 as its report, satisfying the Seed clause without a fresh filing.

## Done-criteria

1. **Passes with bun only in a non-default folder on `PATH`; fails on the base.** `check P-851-fix: 0` on `c49b7f2f4a`: 1 pass / 0 fail under `bwrap --ro-bind /dev/null /usr/bin/bun`, bun only in `/tmp/seed-env-gv4B/bin` on PATH. `check P-851-head-2: 1` on base: 0 pass / 1 fail, `TypeError build.stderr.trim` at `capture-audit.ts:205`. Fail-before/pass-after shown on the real spawn boundary; the change ran before the green proof, so the run proves the committed test.

## Checks

`akrogon verify` on `c49b7f2f4a`: `verify leaf c49b7f2f4aaf6e158715346afd339a222c6ab755: green` — configured `cheap` check all green, recorded in `implementation/report.md`. No `advisory` configured. No `merge_checks` run by the seat, correctly.

## Docs

No documented behavior changed: the diff alters one test's fixture env; no `.md` under `.claude/`, `docs/` or `README.md` names `backlink-capture-seeds`, `scriptEnv` or `seedTechPack` (grep at planning, zero matches). The lesson files are additions per plan D6, not doc edits; no AREA.md in the diff.

## Tests vs criteria

Criterion's proof is the existing test under the bwrap pair — design locks "no test is added". Both sides recorded with kept logs. No case mocked the unit under test; the spawn boundary is real.

## Fixes

None.

## Nits

None recorded.

## Operator actions

None.

## Verdict

`ready`
