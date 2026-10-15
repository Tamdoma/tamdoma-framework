# Worker brief 2 — run-diff contract + fixture verifier `unavailable` semantics

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard-u2
Skill: test-audit-backlink-portfolio
Leaf: coverage-unavailable-guard

## 1. Goal

Update `libraries/run-diff-contract.md` and `scripts/verify-diff-fixture.py` so the `service_page_coverage` diff dimension carries `"unavailable"` states per plan D5/D9: a cluster `unavailable` on either side reports as unavailable and `changed: false`; a cluster absent from a side's coverage map is `unavailable` on that side, never `zero`.

## 2. Acceptance criteria

- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` prints `diff-vs-prior-run fixture verification passed` (exit 0) — all 10 committed cases green, including new `10-unavailable-coverage` and regenerated `02`.
- `coverage_states()` reads `findings["coverage_findings"]` (the real consolidate key), keys on `cluster_signature`.
- Diff emission: `.get(key, "unavailable")` both sides; `changed = current != prior and "unavailable" not in (current, prior)`; absent-on-one-side rows appear in the output keyed on union of coverage signatures (already the union today).
- `run-diff-contract.md` `service_page_coverage` shape lists `"zero" | "one" | "covered" | "unavailable"` for `current_state`/`prior_state`, with one added rule paragraph: states verbatim per side; `unavailable` whenever the cluster's coverage entry is unavailable **or missing on that side**; `changed` false whenever either side is `unavailable`; missing never defaults to `zero`.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` (:86-92 `coverage_states`, :223-232 emission, :268-271 case count)
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` (:44-49 coverage union, ~:113 migration-baseline wording pattern for style)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/` (02 re-keyed expected + new 10 — already committed; DO NOT edit fixture data)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / interfaces

Touch exactly two files:
- `scripts/verify-diff-fixture.py` — `coverage_states` key `service_page_coverage`→`coverage_findings`; both `.get(key, "zero")` → `.get(key, "unavailable")`; `changed` per the rule above; case count `9` → `10` (and the "expected nine" message text).
- `libraries/run-diff-contract.md` — the `current_state`/`prior_state` union gains `"unavailable"`; add the rule paragraph under the shape, mirroring the surrounding style.

The `prior-pack/diff.json` files in fixtures are prior-pack data, not expected values — leave them.

## 5. Do-not

- Do not touch fixture files (data is committed and final) — if a committed expected diff looks wrong, return a mismatch with the computation, do not edit it.
- Do not change `diff-vs-prior-run.md` or any other doc.
- Do not add a migration-baseline detection — design excluded it here; it's listed as a plan gap.
- Do not touch `subroutines/`, `test/`, `package.json`.

Reasons: fixture data is the proof, the verifier mirrors the contract (D5); exceptions need a revised brief from A.

## 6. Ordered steps

1. Edit `verify-diff-fixture.py` (3 small edits).
2. Run `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` — must pass.
3. Edit the contract union + rule paragraph.
4. Commit both files.

~2 files, ≤8 turns.

## 7. Commands

Your changed-test command:
```
AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```
Also run: `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` and `bun run test:backlink-diff-fixture`.

## 8. Done-when, evidence, report

Verifier passes all 10 cases; contract updated; committed. Return commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
