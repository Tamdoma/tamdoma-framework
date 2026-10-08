# U3 Report: security-audit doc oracle replacement (D9)

Commit: ded4d472cc9a9ae733aa776b1235954f9d86985f — one commit, 12 doc files, no code.

## Changed files and reasons

Owned per original brief:

- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — frontmatter `inputs` swapped `analytics_config_path` for `dist_root` (published build root whose `_headers`/`csp-policy.json` hold the compiled policy); input-table row updated; "Analytics CSP Completeness Check" section (bullets + findings table + fixtures table) replaced by "Effective CSP Policy Check": codebase mode runs `bun .claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts --built --dist-root <published build root> --base-url <site origin>` (exact usage text quoted from the landed CLI), live-site mode evaluates all served header policies + meta CSPs against collected page requests on the CSP3 fallback chains matching `effective-policy.ts`, findings name route/request URL/kind/directive/policy source, Lens review origins in a production policy are a High finding naming origin and directive. Required-headers table, live curl, codebase checks, status/redirect sections untouched.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — frontmatter `analytics_config_path` row replaced by `dist_root`; catalog row (:364) rewritten (effective CSP policy of the build identity; optional dist_root).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md` — frontmatter input replaced by `dist_root`; V6 line (:77) now passes `handoff.inputs.dist_root` to security-audit for the effective-policy check.

Added to owned paths via revised brief (parent decision):

- `subroutines/planning/{content-cluster-mapping,ecommerce-meta-tag-generation,ecommerce-schema-recommendation,meta-tag-generation,national-meta-tag-generation,national-schema-recommendation,schema-recommendation}.md` — stale `analytics_config_path` description line updated to "used by analytics-in-scope audit flows" (input itself stays; other flows pass it).
- `subroutines/validation/{content-cluster-validation,ecommerce-seo-validation}.md` — same line fix.

## Tests run

- `bun install` — clean.
- `export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c && bun run hooks:parity && bun run contracts:verify` — parity 23/23 pass; contracts: ok (warnings only, all in unrelated test-audit-backlink-portfolio).
- `grep -rn "csp_hints" .claude/skills/test-audit-technical-seo/` — no matches (exit 1).
- CLI usage verified against the landed script: `check-effective-policy.ts --built --dist-root <dir> --base-url <url>` / `--served --capture <file> [--dist-root <dir>] [--base-url <url>]`; exit 0 clean / 1 findings / 2 usage errors. No invented flags.
- No Test-Change trailer: no existing test file changed.

## Known limitations

- None beyond plan R1 (runtime JS fetch calls are not collectable by static analysis; the doc's live-site instruction inherits that limit).

## Unverified criteria

- None. AC5 initially failed on 9 files outside the original owned list; resolved by revised brief adding them to owned paths, then re-verified clean.
