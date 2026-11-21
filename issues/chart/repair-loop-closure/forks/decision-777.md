# Seed decision #777: Render-route page-unit derivation guesses slugs, so every template-generated page is UNMAPPABLE_FIND

## Question

Tamdoma/tamdoma-framework#777, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; no body edits (`lastEditedAt` null, `userContentEdits.totalCount` 0).
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:777){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login. Edit times re-read 2026-11-20T19:16Z at folder creation: unchanged.

- Map 2026-11-20 (A,B,D): lands as written; Buffalo's #793 hunks in `finished-site-review.md` are not ported. Recorded-run proof of Done when moves to the browser-gate-cost re-record leaf (forks/rerecord-placement.md).

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. The page-unit derivation in `.claude/skills/test-verify/subroutines/verify/render-coverage.md` reads the page map instead of guessing slugs. It looks the finding's route up in the project's `.page-map.json`, compared without a trailing slash or `.html`. The entry's one `src/pages/` source equals the page-assembly manifest unit's `path`, and that unit owns the page. So every page a template renders resolves to the template unit.
- D2. The page map's `unit_id` is not matched, because it names the template member, not the batch unit. Several flagged routes of one unit become one repair entry whose `items` name each route.
- D3. The five subroutines that point at this rule drop their "slug from ..." wording: `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md` and `finished-site-review.md`. Finalize status pages (`/404`, `/thank-you`, `/form-error`) keep having no batch unit.

Verification:
- On Buffalo Exterminators, all 131 page-map routes outside the status pages resolve to exactly one of the 18 manifest units through their `src/pages/` source.
- The render-verify rerun (test-verify handoff df9adb23) emitted `repairs.json` with 12 batch units (11 from render coverage, 1 write-batch) instead of stopping on `UNMAPPABLE_FINDING`.
- `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: a script that performs the derivation (it stays agent-applied prose), and repair of a miss caused by one template member's data, which goes to a unit that edits the template, not the data.

Done when: a render-route finding on a template-generated page maps to its template's batch unit, and emit never reports a template page as unmappable.

seed decision from Tamdoma/tamdoma-framework#777, taken at import on 2026-11-20, not asked, decided by ivanjuras
