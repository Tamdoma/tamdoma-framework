# Brief: slow-case-cut-satellite

## What

Delete the slow tests of the satellite-chain (including satellite-network), satellite-plan and satellite-render test areas. On the leaf's base, a script reads the latest green land verify log and lists every test case and every custom runner command that took 5 s or more and sits in a file or `package.json` line this leaf owns. Each listed case or runner is deleted, except the kept spine files, the renderer sweep and walk-control replays. Where a deleted case is the only catcher of a P1-P11 row or of a risk area, the same diff adds a fast replacement with no browser, dev server or build.

## Why

Operator, 2026-12-06, verbatim: "that's a dumb test. It should take way less. Resolve it immediately. ... These dumb tests shouldn't even exist!" and "We need to get rid of these idiotic pointless tests, come on." Lean-tests forks/slow-tests.md Taken: slow cases are nominated by measured time, not by a file classifier, and the cut-rule 1a keep reasons do not keep a listed case. Cases of 20 s or more held 44% of all case time in the last green land (slots/slow-guard-B.md).

## Done-criteria

1. The nomination script and its output are in `implementation/`: the land log it read (run id and sha), each listed case with its file, title and seconds from that log, and each owned runner line with its seconds from one `akrogon run-check`. The rule is 5 s or more, as written in the log.
2. Each listed case or runner is deleted, or it is one of the exceptions, named in the report: every spine file the kept set names (lean-tests forks/kept-set.md Taken, `verify-area-collapse/design.md:158`, `issues/open/lean-tests/kept-spines/ISSUE.md`), including `dev-build-emdash/test/spine.test.ts`, `dev-build-astro/test/thin-build.test.ts`, `admin-factory-update/test/run-fixtures.ts`, `satellite-network/test/run-fixture-network.ts`, `ia-spine`, `client-voice-spine`, `backlink-audit-spine`, `unit-outcome-spine`, `technical-seo-spine`, `media-intake-spine`, `schema-spine` and `satellite-review-spine`, the renderer sweep (`dev-render-satellite/test/record-expectations.ts`) and walk-control replays. Paths that ran no case in the land log are listed as uncovered. A chained `package.json` line is timed per component, or recorded as unmeasured, and its fast half stays.
3. For each deleted case or runner that was the only catcher of a P1-P11 row or of a risk area (login and access, money and spend, data loss, outside service contract), the report names the failure it caught, and the same diff adds a replacement that runs without a browser, dev server or build, inside the same file or an existing fast test file of the same area, never a new unwired file. The replacement runs under 5 s, is green on the head, and a plant in a scratch worktree shows it red. A deleted case with another catcher names that catcher. No second agent.
4. Fixtures, test-only helpers, runners and `package.json` lines that no surviving tracked test, product script or skill reads after the deletes are gone, shown by a run over every tracked test that read them.
5. The report gives the count and the summed seconds of the deleted cases and runners, and of the replacements added.
6. Each deleted or modified test file has one `Test-Change` line, written by script, citing this leaf's rule.
7. After each coherent group, the leaf commits and records the completed scope in `implementation/report.md`.
