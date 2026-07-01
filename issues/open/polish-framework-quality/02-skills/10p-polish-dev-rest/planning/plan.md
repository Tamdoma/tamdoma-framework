# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/10p-polish-dev-rest/`

## User Intent Snapshot

Polish remaining dev-* skills (~9.7k lines; deploy, domains, pitch, anonymizer, indexer).

- Requested change: bring all `dev-*` folders except dev-build-astro up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical deploy/purchase/anonymize behavior with cleaner connectors and prose.
- Why this matters now: these skills touch external infrastructure (Cloudflare, GitHub, registrars, indexer APIs) where clarity and typed boundaries matter most.
- Constraints and exclusions: seed Operator-Locked Decisions bind; handoff schemas and API contracts frozen; no live operations exist to disturb (operator-confirmed).
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Deploy and infrastructure skills with connector code predating the quality standard.

Concretely: `dev-cf-workers-deploy` (domain-readiness, github-rest, repo-provision libraries + JSON schemas), `dev-cf-workers-setup`, `dev-cf-pages-deploy` (dual deploy_mode), `dev-cf-domain-purchase` (14 subroutines), `dev-anonymize-dom` (five-pass pipeline), `dev-create-pitch`, `dev-index-urls`.

## Expected Behavior

Identical deploy/purchase/anonymize behavior with cleaner connectors and prose.

Observable end state: identical handoff parsing, halt codes, evidence artifacts, ledger transitions, and API call shapes; all self-tests and affected runners green; secret-redaction behavior byte-identical.

## Scope Of The Leaf

.claude/skills/dev-*/** except dev-build-astro, excluding fixtures.

Named surfaces: the 7 skill folders with scripts/libraries and data/*.schema.json (structure frozen). Fixture corpora excluded.

## Non-Goals

- No schema-field, halt-code, deploy-action, or API-contract changes; no retry/redaction semantics changes (operator rule 3 violations get deferred, not fixed).
- No frontmatter edits except `description`.
- No live-infrastructure invocation during verification — parity via self-tests and mocked runners only.

## Deliverables

- Polished connector code and prose with parity notes; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index dev-* rows, package.json (skills:generate-schemas, mocked runner tests), secret-env docs references.

## Findings

- `dev-index-urls` owns mocked runner tests and a one-line stdout JSON contract — frozen output surface with a built-in parity instrument.
- `dev-cf-workers-deploy` libraries are typed and structured — likely light-touch; `dev-cf-domain-purchase`'s 14 subroutines are the prose-heavy target.
- `skills:generate-schemas` regenerates deploy schemas — run to prove schema outputs unchanged.

## Recommended Direction

Part I for connector libraries; Part II for subroutine prose; schemas' structure frozen.

Expansion: per skill — description tune-up, Part II subroutine pass with halt/checkpoint tokens frozen, Part I connector pass with mocked tests as parity check, evidence-backed dedup of repeated connector boilerplate within-leaf.

## Decision Framing

- Whether cf-* skills' overlapping Cloudflare client code can consolidate within-leaf without crossing into `_shared` (leaf 05 owns shared libs; in-leaf duplication between two dev skills may consolidate into one of them only if all importers are in-leaf).
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 7 skills with scripts, schemas, self-test lanes, and frozen-token maps (halt codes, deploy actions, stdout contracts, redaction markers).
- [ ] Baseline: mocked runner tests, `skills:generate-schemas` diff-clean, `skills:scan` green.

Workstream B — code polish:
- [ ] Part I pass per library/connector; typed boundaries per Operator rule 6; parity notes.
- [ ] Evidence-backed in-leaf dedup; free perf wins only (cold paths).

Workstream C — prose polish:
- [ ] Descriptions and subroutines to Part II; checkpoint/confirm-gate wording tokens frozen.

Workstream D — verification and preservation:
- [ ] All repo gates plus this leaf's runners green; schema regeneration byte-clean; frozen-token grep-diff empty; deferred findings recorded.

## Acceptance Criteria

All gates green including affected runners; parity note per changed file.

Checkable: runners exit 0; generated schemas byte-identical; token diff empty; parity notes complete.

## Constraints And Exclusions

Handoff schemas, halt codes, and API contracts frozen; no live operations exist to disturb.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6 (cold), 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

The 7 skills conform or carry justifications, all runners are green, and external-facing behavior is provably unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
