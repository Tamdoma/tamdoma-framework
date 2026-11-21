# Implementation report: page-unit-from-page-map

Slot A implement, 2026-11-20. Serial-solo per plan D4 (one wave, one unit); no workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`, `origin/main` merge-base): `4e5832fe2c319e2b74081d538f86a92e4f5571b0`
- Committed head: `4e8efa8f3c2229177f49752d540d57d0ec964ee6`
- Refresh: `git fetch origin` + `git rebase origin/main` — branch already up to date, no moved base. Worktree `node_modules` was empty at pass start; setup ran `bun install --frozen-lockfile --backend=copyfile` (803 packages) before any dependency-using check.
- One commit: `4e8efa8f3c fix(test-verify): resolve render-route page units through .page-map.json` — 6 files, +6/−6. No test file touched, no `Test-Change:` trailer owed.

## Changed files and reasons

- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — "Page-unit derivation" paragraph rewritten per D1: `.page-map.json` lookup compared without trailing slash or `.html`; the entry's one `src/pages/` source equals the manifest unit's `path` and owns the page; the map's `unit_id` names the template member and is not matched; several flagged routes of one unit merge into one repair entry whose `items` name each route; `spec_path` fallback kept verbatim plus its `<slug>` derivation; routes with no owned `src/pages/` source have no repair unit, naming finalize status pages `/404`, `/thank-you`, `/form-error`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — `dev-assemble-batch` mapping line repointed per D2 (1 line changed, 1/1 numstat); `design-compose-batch`, `write-batch` bullets and the finalize-ownership paragraph untouched; no `capture_id`/`reused`/`prior_review` anywhere in the file.
- `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md` — `(slug from ...)` parenthetical dropped from the pointer sentence per D3; sentences otherwise unchanged.

## Proofs

| criterion | command | commit | result |
|---|---|---|---|
| 1 (derivation text) | `akrogon run-check --name c1-derivation -- sh -c '<awk-extract paragraph; require page-map/src/pages//trailing slash/unit_id-negation/one repair entry/form-error; forbid "match the slug">'` | `4e8efa8f3c` | **exit 0**. Pre-edit baseline exit 1 (`check-c1-derivation-1795204477516-2099879.log`). Green log: `check-c1-derivation-1795204724755-2346530.log`. Locked proof remains the reviewing seat's diff read |
| 2 (pointer lines) | `akrogon run-check --name c2-pointers -- sh -c '<forbid "slug from" in 5 files; require "page-unit derivation" in each; forbid capture_id/reused/prior_review>'` | `4e8efa8f3c` | **exit 0**. Pre-edit baseline exit 1 (`check-c2-pointers-1795204480088-2100394.log`). Green log: `check-c2-pointers-1795204727145-2347003.log`. Diff-shape stand-in: `git diff --numstat` on `finished-site-review.md` = `1 1`, `git diff --name-only` = exactly the six files |
| 3 (hook tests on unchanged recording) | `akrogon run-check --name c3-hooks-verify -- bun run hooks:verify` | `4e8efa8f3c` | **exit 0**, wall time ≈ 7 min. Log: `check-c3-hooks-verify-1795204823480-2350232.log`. Baseline run before edits also green (`check-c3-hooks-verify-base-1795204630325-2106906.log`) |

## Configured checks

- `akrogon verify` (runs `checks: cheap`) on committed head `4e8efa8f3c`: **green** — `verify leaf 4e8efa8f3c2229177f49752d540d57d0ec964ee6: green`.
- `merge_checks` not run (merge turn only).
- Earlier red: first `hooks:verify` attempt exited 127 on `MODULE_NOT_FOUND` (`@babel/parser`) inside `test:image-prop-wiring`; cause was the worktree's empty `node_modules`, resolved by setup install, not by any code change. Log: `check-c3-hooks-verify-base-1795204487100-2102467.log`. No leaf-diff cause, no retry/known-red needed (the rerun after install went green on the unchanged head).

## Known limitations / unproven

- #777 "Done when" (template-generated page maps to its template's batch unit; emit never reports a template page unmappable) stays unproven here by brief criterion 3; the recorded-run proof (exact unit id and `path`, both routes in one entry) is owned by the browser-gate-cost re-record leaf for `fixtures/finished-site-review/recordings/`.
- Criteria 1 and 2 are prose-diff criteria; the locked proof is the reviewing seat's diff read. The two run-checks are mechanical stand-ins, not the criterion proof.
- No grants used, no credentials (`env_names: []`), no paid or live calls. Count lines: none — no covered launches.
- No `## Implementation notes` needed: no implementation-only constraint absent from `plan.md`, no model-choice reading applicable.

## Docs

Plan-named docs updated: the six subroutine files. No other doc made stale by the diff (`grep -rln "match the slug" .claude/skills/test-verify/` covers all slug-rule restatements; none outside the six). No `AREA.md` under the touched directory.
