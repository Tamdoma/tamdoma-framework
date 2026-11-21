# Review A: status-page-obligations (check.review, initial)

Base `ea587806d7`, reviewed head `22a6202b92` (two commits: test commit `ae3dd58df3`, product commit `22a6202b92`).

## Evidence read

- `brief.md`, `design.md`, `plan.md`, `implementation/report.md` (leaf folder).
- Full diff `ea587806d7..HEAD`: 6 files, +171/-12.
- Implement's kept logs: `check deliverable-verification: 0`, `check forms-declaration: 0`, both red logs and both deliberate-break logs cited in report.
- `akrogon verify` on head `22a6202b92`: `verify leaf 22a6202b92...: green` (recorded by implement; receipt observed in its output).
- `node verify-form-declarations.js --self-test` rerun by me: `[PASS]` (free, seconds).
- Live check: `git status` clean; `verification-gates.json` parses as JSON.

## Judged against criteria

- C1: frontmatter drop is exactly the three locked paths; formless and offer-bound tests assert `failed === []` + `passed === true` against the live `outputs_written` — green. The offer-bound fixture binds `offer_slug` and writes data only under `src/offers/offer-a/data/`; `src/data/pages/` absent proves the drop is what passes it.
- C2: missing-404 and missing-StatusPanel tests assert `passed === false` and `failed[].path` names the absent file — green.
- C3: `FORM_TARGET_NOT_BUILT:<route>:<action>:<target>` implemented; fixtures cover bad `_redirect`, bad `_error`, correct absolute URL with query (passes), foreign origin (not compared), relative path. Gate exercised through the real CLI via `runGate` (spawnSync), honoring the suite's no-`--self-test` rule. `verify` exit code propagates findings to stderr + exit 1.
- Mechanism check (code-read): `renderedForms` captures `input[name="_redirect"]`/`_error` values per form; `routeForTarget` returns null for foreign origins, protocol-relative, unparseable and non-rooted values; base-strip guarded by `base !== ''` and `pathname === base || pathname.startsWith(base + '/')`; query/fragment never compared. `assertDistRoot` guarantees `.build-origin.json` exists and parses on the CLI path, so the `site`-absent skip can only fire on old builds without a `site` field — absolute targets then skipped rather than false-flagged; consistent with "compared on the build's own origin".
- Both deliberate breaks verified red by implement (whole-string compare, foreign-origin compare) and discarded — confirmed by diff showing the correct comparison restored.
- Doc sweep: `post-build-gate.md` enumeration + repair row updated; `verification-gates.json` description updated; script header comment updated; test header comment updated. `.claude/docs/validation.md` enumerates no `FORM_*` codes — nothing stale. `page-assembly-finalize.md` body/Step 8 correctly still documents the emitted pages (obligations dropped, work unchanged). No AREA.md in the diff. No LESSONS.md line touched.
- No model choice, no paid/live stage, no grants: count-line audit trivially clean (`check-*.log` files match report's listed runs).

## Findings

- **N1 (Nit)**: the new gate-fixture expectations assert only the `FORM_TARGET_NOT_BUILT:/` prefix and finding count, not that the line names the action and target verbatim. The criterion's "naming route, form and target" is implemented correctly today; a future format regression that drops the action/target fields would still satisfy the prefix match. Deferred because the failure it guards is hypothetical and the fix is a one-line assertion change; promoted to a Fix if a consumer is found parsing fields beyond the route, or if a format change ships.

## Verdict

`nits` — all three done-criteria proven on head, no Fix-bar defect found.
