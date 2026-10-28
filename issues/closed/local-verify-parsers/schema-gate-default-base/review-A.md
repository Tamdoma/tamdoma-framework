# Review A: schema-gate-default-base

Base `1fc2ba495`, reviewed head `9c7220ed8`. Diff: `schema-producer-gate.ts` (+42/-16) and `schema-gate.fixtures.ts` (+136/-30, test commit `8ea7c255d` with `Test-Change` trailer).

## Verified

- D1–D4 implemented as planned: `{ ref, source }` selection `--base` > `AKROGON_BASE` > resolvable `origin/HEAD`; supplied unresolvable keeps `GitCommandError`; malformed argv throws `UsageError` before any base read; USAGE names all three; `baseline.base_source` present.
- Fixture suite 20/20 green on reviewed head (`check schema-gate-fixtures: 0`, check-schema-gate-fixtures-1793138110662-2572545.log); `akrogon verify` green on `9c7220ed8`; `env -u AKROGON_BASE` direct run in worktree exits 0 with `base_source: "origin/HEAD"` (`check gate-origin-head-direct: 0`).
- `runProducerGate` has no external callers (grep over repo minus node_modules). No `AREA.md` in the diff. Doc rule: no agent or human doc names the base-source rule — one line, nothing stale.
- Deliberate-break red evidence recorded in `plan.md` covers precedence inversion, silent fallback, and malformed-argv acceptance.

## Fix

**F1. The `origin/HEAD` ref is selected and compared unqualified, so a local `refs/heads/origin/HEAD` branch or `refs/tags/origin/HEAD` tag silently becomes the comparison base.**

- Realistic source: a checkout where someone ran `git checkout -b origin/HEAD` or `git branch origin/HEAD` (accepted silently — no warning, confirmed today) or a tag of the same spelling. Git's rev-parse disambiguation checks `refs/` heads/tags before `refs/remotes/`, so `rev-parse --verify origin/HEAD^{commit}` and `merge-base origin/HEAD` resolve the local ref.
- Reproduced on reviewed head in a tmp clone: after `git checkout -b origin/HEAD` + a commit, `git rev-parse origin/HEAD` warns `refname 'origin/HEAD' is ambiguous` and returns the local HEAD; the gate run reports `base_ref` equal to `head_ref` — it compares HEAD against itself, so an unbumped schema change on that branch exits clean instead of flagged. Separately, a repo with only `refs/tags/origin/HEAD` and no remote at all satisfies `hasOriginHead`, defeating criterion 4's no-source UsageError.
- Consequence today: the implicit base can be a local branch — the "no silent fallback to local main" mechanism the 2026-10-10 lock and binding decision Q1 1a ("git's remote default-branch symbolic ref; never local main") are built to exclude — and the gate can pass comparing HEAD to itself.
- Criteria hit: criterion 2 (unbumped change ahead of `origin/HEAD` goes unflagged when the selected "base" is the shadowing local HEAD) and criterion 4 (a remote-less repo with a shadow ref takes the `origin/HEAD` branch instead of UsageError).
- Repair direction: select and compare the fully qualified `refs/remotes/origin/HEAD` (probe `git rev-parse --verify refs/remotes/origin/HEAD^{commit}`, pass the qualified ref into `captureProducerSnapshot`); `base_input`/`base_source` stay `origin/HEAD` per the 2026-10-27 correction. Adding a shadow-ref case to the fixture suite needs a `Test-Change` trailer and is A-side under the test-rule exception.

## Nits

- N1. `hasOriginHead` probes `rev-parse` and `captureProducerSnapshot` resolves the same ref again; one extra subprocess per no-input run. No consequence; a shared resolve would complicate the error mapping. Deferred unless touched anyway.
- N2. Report omits wall time for `akrogon verify` (minutes-sized command); the verify receipt itself logs stage times, so verification is unaffected. Deferred: immaterial to correctness.

## Verdict

`fix` — F1 blocks.
