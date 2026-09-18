# Design: astro-baseline-migration

## Binding decisions, verbatim
### astro-currency/forks/baseline.md · Taken
Operator 2026-09-18: "10a | 11a - How will this tested upgrade look like? What do I tell the developers? Or is it gonna be automatic? The sides must not break."
Q10: recorded tested baseline (7.3.3 today) with integrations and lockfile, bumped by explicit decision. Q11: framework generation on the baseline plus a tested migration route; no consumer repo touched by a leaf. Foreclosed: floating latest, consumer execution in this batch.
Operator 2026-09-18, round 2: "1a"
Migration route as one transaction: read-only preflight that halts on unrecognized shapes, baseline capture, migration on an isolated copy keyed on inspected usage, candidate build compared on routes, sitemap, structural form check and pageview, patch and lockfile applied only on full pass, real project untouched on failure. Two independently buildable origin fixtures (5.x, 6.4.7). Developers run the build skill per project; not automatic across repos. Foreclosed: in-place edits with gates afterwards.
### astro-mpa-default/forks/route-model.md · Taken (applies: the router step)
Operator 2026-09-18: "9a" MPA-only generation. Foreclosed: SPA opt-in.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: the route runs the real build and the existing Playwright smoke on the candidate with its own server; the comparison report is the artifact. Negative tests: unrecognized config, unbuildable origin, unsupported Node, byte-identity after late halt. No consumer repo is touched. Agent-owned.
Held point: B asked for a recovery contract for broken partial upgrades. A chose halt-and-restore over recovery because a baseline cannot be captured without a build and the operator's decision names buildable origins. The implementer does not add a recovery path.

## Leaf architecture
Owned surfaces: `dev-build-astro/SKILL.md` subroutine registration and dispatch, `kit/` (manifest template, baseline constant, config, content config, layout after astro-mpa-generation), `subroutines/phases/{environment-check,version-migration,verification-gates,whole-skill-default}.md`, `libraries/{csp-security-guide,testing-setup,content-collections-guide,islands-patterns}.md` version statements, fixtures under the skill's test directory.
Interfaces: `version-migration` inputs `output_path`; outputs `migration_report` (preflight, baseline, comparison, applied|halted); baseline constant read by environment-check, the manifest template and docs-lookup-points.
Exclusions: router removal semantics, checks and library lifecycle guidance (astro-mpa-generation, prerequisite); documentation lookup (docs-lookup-points consumes the baseline constant); consumer repos.
Dependencies: blocked-by astro-mpa-generation.
Credentials: none. Node 22.12 must be installed on the machine running the skill (developer environment, not a secret).

