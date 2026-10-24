# Review B: ranked-list-rule

Date: 2026-10-21
Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`
Reviewed head: `daca29297b8bbca9b613837d21a5da27a23ffeac`
Verdict: `ready`

## Findings

No Fixes or Nits. Reviewed the complete initial diff against the brief, design, plan and implementation report. Debate is off, so no positions or rebuttal artifacts are expected. No peer review was read.

The shared finder preserves the previous audit traversal and heading predicate. Assembly applies it to the injected body only for the planned topn page with an effective body link and successful injection, outside swap repairs. URL normalization matches the audit. The e2e runner retains its placement and anchor-text assertions through the shared finder.

The changed behavior is documented in `page-kind-topn_list.md` and `repair-links.md`, and both required lines appear in the report. Checked the existing `validation/check-link-payload.md` contract and renderer options and card grouping. Audit acceptance remains unchanged. No AREA.md or lesson removal occurs in the diff. The only committed transcript matching the two changed prompt filenames contains a directory listing, not their injected contents, so no model recapture is required.

## Verification

- Criterion 1: read back `check c1-assemble-page: 0 implementation/check-c1-assemble-page-1792618463616-3313501.log`: 58 pass, including all nine ranked-list cases and their pass/skip subcases. The full file with the configured `--isolate` runner includes every case in the plan's filtered command. Read back the planned red log: four required failure shapes red before implementation, five pass/skip cases green.
- Criterion 2: read back `check c2-ranked-list-unit: 0 implementation/check-c2-ranked-list-unit-1792618465390-3313716.log`: 10 pass, including linked headings and both nesting cases. Read back `check c2-audit-fixtures: 0 implementation/check-c2-audit-fixtures-1792618526936-3313783.log`: existing rank fixture scenarios pass unchanged. The report had run fixtures and new unit tests separately. Closed the missing named-command evidence with `check review-B-audit-planned: 0 implementation/check-review-B-audit-planned-1792618755685-3494226.log`: exact planned `bun run test:audit-satellite-network`, after locked setup, passes fixtures plus 42 tests across six files. No proof-command correction needed.
- Criterion 3: read back `check c3-one-client-link-e2e: 0 implementation/check-c3-one-client-link-e2e-1792618539046-3327259.log`: one e2e test passes. Diff confirms the local traversal is removed.
- Criterion 4: report quotes match the changed template and repair instructions.
- Required checks: read back the green `akrogon verify` cheap log `implementation/check-cheap-1792618579041-3332227.log`. The report's proof head `73cc43bf0` and reviewed head have identical tree `2f27ba39a5002327de3af400f61eea9c4af24a14`, independently confirmed in `check review-B-proof-map: 0 implementation/check-review-B-proof-map-1792618686016-3490938.log`. Tests and their inputs have not changed since the recorded green runs. No check or runner configuration was skipped or disabled by this diff.

Review traces: `check review-B-context: 0 implementation/check-review-B-context-1792618669962-3477860.log`, `check review-B-docs: 0 implementation/check-review-B-docs-1792618694023-3495030.log`, and `check review-B-recording-detail: 0 implementation/check-review-B-recording-detail-1792618723559-3506938.log`. Initial inspection used two incorrect lookup paths, subsequently resolved to the installed akrogon `src/test-files.ts` and the audit's `subroutines/validation/check-link-payload.md`. These were inspection errors, not failed product checks.

## Test-Change trailers

The installed `src/test-files.ts` classifies both existing changed files as tests through their `test` directory.

- `979a13d9360015a4e5cbafbfd544c307f644db33`: `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds the ranked-list-rule describe covering criteria 1 fail/pass/skip shapes; no existing expectation changed`. Accepted: adds brief criterion 1 cases and changes no old assertions.
- `20d09ad210055fb6eef64c4b2f5a8aac8acb5985`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts replaces its inline h2/sibling ranked-list walk with the shared firstRankedListItem per plan D4; same placement assertion kept via descendsFrom, no existing expectation changed`. Accepted: brief criterion 3 explicitly requires the shared finder, with the original anchor assertions retained.

No operator actions or reusable Nits remain.

## Merge attempt bf1ed22f-8136-4d5e-8e30-820182e53091

Rebase target: `bd38d7ecc6b7b9396f22243058f51517670cab28`.
Tested head: `a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b`.
Prior reviewed base/head: `a66a2ff9ec711419565eec9f9e3231fe7c995a12` / `daca29297b8bbca9b613837d21a5da27a23ffeac`.

`check merge-B-range: 0 implementation/check-merge-B-range-1792619644935-4045931.log` confirms all six commits rebased unchanged. Worktree is clean and HEAD equals the supplied top.

Automatic land verification run `0e1cfe06-e2e2-4d6f-9ebd-6fc7d7a4918e` failed. Read `implementation/check-verify-1792619618029-3867698.log` with `akrogon log`. The failing configured command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Its red child command, `bun run test:remote-image`, invokes `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The control intentionally rejects a Shopify fetch. The actual fixture subsequently fails `[FAIL] no network attempts during build: GET /; GET /` and exits 1, making `framework:verify:core` and `framework:verify` exit 1.

Cause judgment: unrelated to this leaf. The remote-image runner copies dev-build-astro into an isolated fixture and builds its kit template. No changed leaf path participates in that build, and the leaf changes neither its runner, fixtures, dependency configuration nor installation helper. Source trace: `check merge-B-failure-source: 0 implementation/check-merge-B-failure-source-1792619655374-4046473.log` and `check merge-B-fixture-boundary: 0 implementation/check-merge-B-fixture-boundary-1792619660570-4046896.log`. Required unchanged-head retry started with `akrogon verify --attempt bf1ed22f-8136-4d5e-8e30-820182e53091`.

Retry run `4621565a-2472-4eb4-87f7-c3744b8b7ac5` passed on unchanged head `a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b`: `verify merge a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b: green`. Read back `implementation/check-verify-1792619917025-4046380.log`, including the successful actual remote-image no-network assertion. Disposition: initial verify is **inconsistent**, with original and retry logs retained above. No repair or known-red comparison needed.

`akrogon phase ranked-list-rule merged --slot B --check --attempt bf1ed22f-8136-4d5e-8e30-820182e53091` returned `ok`. Gathered the epic's ISSUE.md and all four leaf briefs in `check merge-B-completion-briefs: 0 implementation/check-merge-B-completion-briefs-1792619702011-4076450.log` before the push.
