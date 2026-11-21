# Seed decision #774: Render coverage rewrites page-map data_file claims to src/data/_approved/, so finalize sta

## Question

Tamdoma/tamdoma-framework#774, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z:
- author ivanjuras: `permission` admin; no body edits.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:774){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed on D1 and D2).

- D1. `render-paragraph-coverage` resolves every page-map `data_file` claim verbatim. The page map already records the data file each page imports: assembled pages name their `src/data/_approved/...` mirror file, and finalize status pages name `src/data/pages/<name>.json`. The `_approved` rewrite (`APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment`) is removed from `scripts/lib/route-pairing.ts`.
- D2. `home` is a secondary prose key in `scripts/lib/data-extractor.ts` (`SECONDARY_PROSE_KEYS`), so the status pages' home-link label is classified instead of unclassified.
- D3. Tests that encoded the rewrite are replaced. `.claude/hooks/tests/page-map-data-pairing.test.ts` now proves that an approved-mirror page and a finalize status page pair side by side, and that one data file claimed by two routes halts `PAIRING_AMBIGUOUS_ROUTE`. The rewrite case in `.claude/hooks/tests/approved-render-coverage.test.ts` is deleted. `INDEX.md` step 3 says claims resolve verbatim.

Verification: `hooks:typecheck` and `skills:typecheck` clean, `hooks:verify` exit 0 (hooks:selftest 5499 pass, 0 fail), `validators:verify-render-coverage-fixtures` PASS, pairing and coverage tests 10 pass, 0 fail. On Buffalo Exterminators the render-verify rerun (test-verify handoff 2bb22879) paired all 134 routes with no `PAIRING_UNMATCHED_FILE`, and `/404`, `/thank-you` and `/form-error` passed render coverage with `home` classified. The other routes still fail render coverage for separate reasons (link and number values counted as copy, template routes that map to no build unit), reported separately.

Not in scope: custom `thank_you_path` stems outside the archetype list (current writers emit only `/<slug>/thank-you`).

Done when: a site whose finalize step adds status pages next to an `_approved` mirror passes render coverage with no `PAIRING_UNMATCHED_FILE` and no unclassified `home` key.

seed decision from Tamdoma/tamdoma-framework#774, taken at import on 2026-11-20, not asked, decided by ivanjuras
