# Brief: page-unit-from-page-map

## What

Change `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (page-unit derivation) and the five subroutines that point at it, `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md` and `finished-site-review.md`, so the render gate resolves a finding's batch unit through the project's `.page-map.json` instead of guessing a slug (#777 D1 to D3).

Observable outcome: the render gate's instructions resolve every page a template renders to that template's assembly unit and merge its routes into one repair entry.

## Why

On Buffalo Exterminators the slug guess found no unit for template-generated routes, so `gate-repairs.ts emit` stopped on `UNMAPPABLE_FINDING` and no repairs file was written.

## Done-criteria

1. The page-unit derivation in `render-coverage.md` states: look the finding's route up in `.page-map.json`, compared without a trailing slash or `.html`; the entry's one `src/pages/` source equals the page-assembly manifest unit's `path`, and that unit owns the page; the page map's `unit_id` is not matched; several flagged routes of one unit become one repair entry whose `items` name each route; finalize status pages (`/404`, `/thank-you`, `/form-error`) keep having no batch unit. Proof: the reviewing seat reads the diff against the lock.
2. The five pointer subroutines carry no "slug from ..." wording and point at that derivation; `finished-site-review.md` changes only in its `dev-assemble-batch` mapping line, with none of Buffalo's #793 hunks (`capture_id`, `reused`, `prior_review`). Proof: the reviewing seat reads the diff.
3. #777 `Done when:` "a render-route finding on a template-generated page maps to its template's batch unit, and emit never reports a template page as unmappable": the gate agent applies this rule, so this leaf leaves it unproven; the recorded-run proof, which must observe the exact assembly unit id and `path` and both routes in one entry (A,B), is owned by the browser-gate-cost chart's re-record leaf for `fixtures/finished-site-review/recordings/` (forks/rerecord-placement.md). The existing hook tests still pass on the unchanged recording. Proof: `bun run hooks:verify`.
