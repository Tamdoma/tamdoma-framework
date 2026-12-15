# Implementation report: services-directory

Base (`AKROGON_BASE`): `459d6bd26e30fc899e68ce3d870e701a2c6c680c`
Committed head: `57f5ee796e` (trailer-only empty commit on `fa078daeb6`, same tree)
Branch commits: `c0bd1a114e` (planning test step, already on branch at pass start), `3e51a71f55` (implementation), `fa078daeb6` (test census reason), `57f5ee796e` (Test-Change citations for the five fixture files the phase guard matches as test files, added after the first phase move was refused for missing citations; tree unchanged from the verified head).

## Refresh

Fetched `origin` before coding and again before the final proofs. `origin/main` stayed at `459d6bd26e`, equal to `AKROGON_BASE`, so no rebase moved the branch. Prior base = new base, prior head = `c0bd1a114e` at pass start.

## Changed files and reasons

- `.claude/skills/design-create-components/libraries/canonical-sections/services-directory.md` (new): canonical doc for `comp-section-services-directory` — prop interface (`heading` + `groups` or `items`, item `{title, href, content?}`), render rule (item with `content` is a featured card in a 1/2/3-column grid, plain item is a pill link, H3 per group, `More services` is a literal group heading), one-icon rule (one inline service icon defined in the section, same on every featured card, no icon data field), accessibility contract, composition example.
- `.claude/skills/design-create-components/kit/contracts.md`: Local-Business Coverage Contract row appended after the service-area-grid row (`PLB|SAB`, `Any`, `SERVICE`, `data-display`, `["child-listing"]`, reference template above). Verifier therefore emits required ids in table order with `comp-section-services-directory` last.
- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`: `comp-section-services-directory` joins `localBusinessComponentIds`.
- `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/{plb-plumbing-positive,plb-pest-control-positive,plb-no-industry-positive,plb-cleaning-positive-gallery}/expected.json`: the four positive expectations append `comp-section-services-directory`. Negative fixtures unchanged.
- `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/README.md`: states the services-directory row alongside the client-gallery row.
- `.claude/skills/design-create-compositions/kit/contracts.md`: one line, the services directory rule, binding a local `services-grid` writer section to `comp-section-services-directory` with shape `child-listing` (`groups` for grouped copy, `items` for flat).
- `.claude/skills/design-create-components/SKILL.md`, `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`: `business_scope` and `industry` descriptions (and gap-analysis Step 3.7 plus its industry input row) name the services-directory row as applying regardless of industry.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`: the canonical local-business components sentence gains `comp-section-services-directory`.
- `.claude/docs/llm-context.md`: the local-business paragraph names `comp-section-services-directory` as required regardless of industry.
- `.claude/test-growth/services-directory.md` (new, commit `fa078daeb6`): test census reason for the planning step's +129 lines in `.claude/hooks`. Added after the first `akrogon verify` (below).

No test file changed in this pass except the local-business-coverage fixture expectations and README, which criterion 1 and plan D2 require; those five paths carry `Test-Change:` trailers citing brief criterion 1 and plan D2 in commit `57f5ee796e`. The criterion 2 step was committed at planning (`c0bd1a114e`, carries its `Test-Change:` trailer). No `## Implementation notes` were needed: the plan's gap decisions fully specify the implementation and no locked decision changed.

## Proof results

### Criterion 1: verifier requires the component for PLB/SAB

Command: `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` through `akrogon run-check --name svc-dir-verifier`, run on uncommitted implementation (`3e51a71f55` content), then `--name svc-dir-verifier-final` on commit `3e51a71f55`. Both exit 0.

Result lines (final run, log `check-svc-dir-verifier-final-1797272096473-3402683.log`):

```text
PASS plb-plumbing-positive comp-section-client-gallery, comp-section-service-area-grid, comp-section-services-directory
PASS plb-pest-control-positive comp-section-client-gallery, comp-section-services-directory
PASS plb-no-industry-positive comp-section-client-gallery, comp-section-services-directory
PASS plb-cleaning-positive-gallery comp-section-client-gallery, comp-section-services-directory
PASS plb-plumbing-negative-no-detail
PASS b2b-negative-scope
PASS negative fixtures produce no local-business components
Local-business coverage verification passed: 3 positive components, 0 inert components.
```

First run log: `check-svc-dir-verifier-1797272075680-3398488.log` (exit 0).

### Criterion 2: services-grid form extracts and binds with no GROUP_WITHOUT_PROP

Command: `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts -t svc-dir-c2` through `akrogon run-check --name svc-dir-spine`, exit 0; rerun as `--name svc-dir-spine-final` on commit `3e51a71f55`, exit 0. Final log `check-svc-dir-spine-final-1797272098745-3403122.log`:

```text
(pass) a local services-grid section binds services-directory through groups and a flat one through items [svc-dir-c2] [459.44ms]
 1 pass
 3 filtered out
 0 fail
```

The step never went red before implementation (planning red run recorded in `plan.md`; extractor already parses the form), so per the plan it was proven by one deliberate break: in `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`, the `groupsBound` check was changed from `prop.name === 'groups'` to `prop.name === 'groups-broken'`, making the grouped case report `GROUP_WITHOUT_PROP`. Run through `akrogon run-check --name svc-dir-break` on the same head, exit 1, log `check-svc-dir-break-1797272084531-3400695.log`:

```text
error: PAGE_DATA_MISFIT GROUP_WITHOUT_PROP buffalo-ny pages/buffalo-ny.md:6 services-grid
(fail) a local services-grid section binds services-directory through groups and a flat one through items [svc-dir-c2]
 0 pass
 1 fail
```

The break was reverted before committing (`derive.ts` has no diff to base) and the step passed again (`svc-dir-spine-final` above).

### Criterion 3: canonical doc and compositions contract

Proof is the reviewing seat's reading of the diff against #936 item 2 bullet 6, per the plan. The doc and the one-line binding are in commit `3e51a71f55`. Unverified by A beyond that reading assignment.

## Verify

First `akrogon verify` on `3e51a71f55`: red. `cheap` failed only on `check:test-census`: ".claude/hooks: test census rose +129 line(s) since 459d6bd26e with no reason file under .claude/test-growth/ in this diff" (log `check-cheap-1797272113016-3403860.log`). The +129 is the planning test commit `c0bd1a114e`. Fixed by adding `.claude/test-growth/services-directory.md` in commit `fa078daeb6`.

Second `akrogon verify` on `fa078daeb6ba3e654a5622e0574155ae08209fc2`: green.

```text
verify setup: 0 implementation/check-setup-1797272141003-3407293.log
verify cheap: 0 implementation/check-cheap-1797272149495-3407293.log
verify leaf fa078daeb6ba3e654a5622e0574155ae08209fc2: green
```

No `merge_checks` run, no paid or live call, no credential block (`akrogon status services-directory` prints no `Missing:` line). No command was sized minutes or longer, so no wall times are recorded.

## Known limitations

- Criterion 3 is verified only by the reviewing seat's reading, by design.
- EmDash conversion loss for `child-listing` hrefs is the design's stated exclusion; this leaf covers the static build only.
