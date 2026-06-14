# PR Blueprint Integration Verification Report

Date: 2026-06-14

Verdict: framework-contract-verified, live-run pending.

This leaf verified the already-merged `data-led-pr-campaign` blueprint manifest and umbrella. It did not assemble new phases, add new PR-domain skills, create outreach/media-list scope, or require live `seo/deliverables/pr/` files before a campaign run.

## Surfaces Verified

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-deliverables.mjs`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/workflow/scripts/contracts-verify.ts`
- `package.json`

## Repo-Owned Verification Commands

### contracts:verify

Command:

```powershell
bun run contracts:verify
```

Operative result: passed.

Stable output:

```text
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: ok
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\analysis\toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\finalize\promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\phases\whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\report\render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude\skills\test-audit-backlink-portfolio\subroutines\validation\anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
```

Attribution: no finding was emitted for `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`. The warnings are under `.claude/skills/test-audit-backlink-portfolio/` and are unrelated to this PR blueprint.

Note: an earlier parallel run of `contracts:verify` observed temporary `__workspace-*` fixture workspaces while hook tests were running and failed on those fixture files. A sequential rerun after the hook tests cleaned up is the stable verifier result above.

### Blueprint Binding Hook Tests

Command:

```powershell
bun .claude/hooks/tests/test-blueprint-pack-refs.ts
```

Result: passed, 5 passed and 0 failed. Real blueprints: 10 blueprints, 1 pack registered; every production blueprint browser pack reference resolves.

Command:

```powershell
bun .claude/hooks/tests/test-blueprint-call-refs.ts
```

Result: passed, 11 passed and 0 failed. Real blueprints: 10 blueprints; every production blueprint call reference resolves and stays one-level/manual.

Command:

```powershell
bun .claude/hooks/tests/test-browser-packs-phase-field.ts
```

Result: passed, 3 passed and 0 failed.

Command:

```powershell
bun .claude/hooks/tests/test-browser-run-manifest-schema.ts
```

Result: passed, 7 passed and 0 failed, including rejection of DSL/control-flow keys in `ops`.

Command:

```powershell
bun .claude/hooks/tests/test-blueprint-extension-points.ts
```

Result: passed, 4 passed and 0 failed.

There is no dedicated PR-blueprint `test:*` runner in `package.json`; `test:satellite-network-blueprint` targets another blueprint.

### Umbrella Script Regression Tests

Command:

```powershell
node --test .claude\workspaces\seo\data-led-pr-campaign\tests\press-release-scripts.test.mjs
```

Result: passed, 9 passed and 0 failed.

Command:

```powershell
node --test .claude\workspaces\seo\data-led-pr-campaign\tests\research-article-scripts.test.mjs
```

Result: passed, 17 passed and 0 failed. Coverage includes the approved-QA requirement, press-release continuity input, PHASE 17 structure, citation/source checks, placeholder rejection, runtime artifact writing, hard deliverable writing, and run-date fork rejection.

Command:

```powershell
node --test .claude\workspaces\seo\data-led-pr-campaign\tests\journalist-pitch-scripts.test.mjs
```

Result: passed, 29 passed and 0 failed. Coverage includes approved-QA rejection, missing required inputs, subject and pitch shape checks, token-zone checks, spam/outreach leakage rejection, runtime artifact writing, hard deliverable writing, and run-date fork rejection.

## Manifest Contract Walk

The manifest phase spine is present and ends at `pr-final-review`:

1. `pr-campaign-preflight`
2. `pr-prompt-intake`
3. `pr-angle-review`
4. `pr-research-build`
5. `pr-research-qa`
6. `pr-press-release`
7. `pr-research-article`
8. `pr-journalist-pitch`
9. `pr-browser-core-recording`
10. `pr-final-review`

The manifest names the hard client-facing outputs under `seo/deliverables/pr/` for press release, research article, and journalist pitch. `pr-browser-core-recording` records schema-valid browser evidence, no-stop attestation, and durable output references. `pr-final-review` verifies the hard deliverables plus browser evidence; this issue leaf is not itself a live campaign phase.

`## Phase Contracts` is present with Blocking and Advisory tables. The contract verifier parsed this section successfully and returned `contracts: ok`, which confirms the PR blueprint has no missing-section, unclassified-phase, duplicate-classification, or invalid-evidence-path findings.

## Research-QA Gate

All six final-copy script families enforce approved research QA through live code:

- `press-release-draft.mjs` throws unless `research-qa.md` has `status: approved`, then writes `consumed_research_qa`.
- `research-article-draft.mjs` throws unless `research-qa.md` has `status: approved`, then writes `consumed_research_qa`.
- `journalist-pitch-draft.mjs` throws unless `research-qa.md` has `status: approved`, then writes `consumed_research_qa`.
- `press-release-deliverables.mjs` throws unless `research-qa.md` has frontmatter `status: approved`, then carries `consumed_research_qa`.
- `research-article-deliverables.mjs` throws unless `research-qa.md` has frontmatter `status: approved`, then records `consumed_research_qa`.
- `journalist-pitch-deliverables.mjs` throws unless `research-qa.md` has frontmatter `status: approved`, then carries `consumed_research_qa`.

The umbrella README also requires `consumed_research_qa` on `press-release.md`, `research-article.md`, and `journalist-pitch.md`.

## Deliverable And Root Split

The umbrella README defines the runtime handoff root as:

```text
.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/
```

The hard deliverable root is:

```text
seo/deliverables/pr/
```

The named hard deliverables are:

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`

`seo/deliverables/pr/` is absent in this checkout, which is legitimate before a live campaign run materializes client deliverables.

## Browser Evidence Shape

The manifest routes browser work through the Tier-1 `connectors/browser-automation` lane to the `browser-core` engine and states that no alternate browser MCP lane is used. It also carries the no-stop invariant for ChatGPT-driving phases: while a response is generating, observation may continue, but stop, escape, reload, navigation, tab close, or a canceling prompt must not interrupt the run.

Run evidence lives under:

```text
.spec/workspaces/seo/browser-automation/runs/<run-id>/
```

The manifest names `manifest.json`, `log.md`, and purposeful `artifacts/`. The schema requires `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`, and `ended_at`; `pack_id` and `recipe_id` are optional; control-flow keys such as `if`, `when`, `loop`, `retry`, `wait`, and `assert` are forbidden.

## Targeted Static Scans

Placeholder scan:

- Manifest and README: no unresolved `<FILL:` placeholder residue outside the documented template exemption.
- Umbrella templates under `templates/runtime-pack/` intentionally contain `<FILL: ...>` tokens and are exempt by README contract.
- One research-article test fixture intentionally injects `<FILL: ranking>` and verifies the hard markdown output does not retain `<FILL:`.

Scope scan:

- No media-list, journalist-prospecting, or outreach-sending phase was found.
- Outreach/media-list language appears only as exclusion or validation text, such as the journalist-pitch draft rule forbidding journalist names, outlet names, media lists, contacts, emails, or URLs.

## Boundary-Test Fix

The umbrella README Artifacts table omitted `research-article` scripts and tests while the same umbrella document requires `research-article.md` and the hard research-article deliverable. Disk confirmed these files exist:

- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`

This satisfied the defect-fix boundary test because one accepted contract table contradicted the umbrella's runtime/deliverable contract, and the smallest edit only listed existing artifacts. The README Artifacts table was updated and the fix is recorded in `defect-fix-log.md`.

## Readiness

Readiness remains: framework-contract-verified, live-run pending.

The framework contracts, blueprint bindings, manifest spine, research-QA gate, deliverable roots, browser evidence shape, and scope exclusions align. A live ChatGPT campaign run has not been performed in this implementation pass and remains operator-driven.
