# Business root ownership under default deny

## Question
Q1: Under default deny in every phase, what happens to framework steps that write generated artifacts under `/.spec/shared/business/` (journey-strategy distill, media manifest, team JSON, project-init templates)?

### Carries
- Report #109 Expected behavior: agents must not edit `/.spec/shared/business/` by default in any phase or sub-phase (INTAKE.md).
- Map: slots/map-merged.md F1, F2.

## Findings
See slots/map-merged.md F2 (B, A verified).

Operator 2026-10-01 on Q1: "1a -  where would those be moved?" (move generated artifacts out of the business root; partial, destinations open)

Q2: Where does each generated artifact move?
Q3: May project setup still create the blank business template files?

- (A) Existing convention: every skill writes `.spec/workspaces/<ws>/deliverables/<category>/<skill>/<name>` (validate-spec-path.ts:156-157). `deliverables/audit/journey-strategy/` already holds the audit (34 refs). `deliverables/development/data/` exists (3 refs).
- (A) Readers: strategy only in journey-strategy-buildout extension.yaml and test-audit-journey-strategy (4 files); media manifest 6 files incl. skill-dependencies.yaml:168-176; team data in parse-team-csv.md and skill-dependencies.yaml:266-272.
- (A) Proposed: strategy -> `deliverables/audit/journey-strategy/distilled/`; media manifest -> `deliverables/development/media/media-manifest.json`; team data -> `deliverables/development/data/team-data.json`. Effect: these become per-workspace instead of shared across workspaces.
- (B, map) Blueprint makes the orchestrator create blank business templates at project-init (local-business-website.md:11-18).
- (B check, accepted) Strategy runs are keyed by `client_slug` (test-audit-journey-strategy/SKILL.md:18-24) and distill writes the same nine names each run, so the destination is `deliverables/audit/journey-strategy/<client_slug>/distilled/`, passed through extension.yaml:17-33 contributions. Team data is also read by dev-build-astro team-data-integration (SKILL.md:400) and content-extraction.md:289. Media manifest move keeps the schema's canonical-path contract (_shared/schemas/media-manifest.md:17).

## Taken
Operator 2026-10-01: Q1 "1a -  where would those be moved?", then Q2/Q3 "2a | 3a |"
- Q1 1a: generated artifacts leave the business root, so it holds only operator-owned facts and default deny has no producer exceptions. Foreclosed: named producer exceptions (1b), manual operator writes (1c).
- Q2 2a: strategy to `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client_slug>/distilled/`, media manifest to `.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json`, team data to `.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. Every reader in Findings moves with them. These become per-workspace.
- Q3 3a: project setup may create a missing blank business template file, never modify an existing one.
