# Skill table remainder, view A

Read 2026-09-29, main at 174c0480b. Pins read from each SKILL.md frontmatter. All below are `context: fork` on Opus 5.5. Inline `lane: script` skills excluded. T1, T2, T4 already answered.

## Groups and recommendation
- G1 Leftover writing.
  - `write-draft-pitch-copy` (medium), `cast-draft-changelog` (medium): trial Sonnet medium. Both are prose at Opus medium today, so D5 compares like for like.
  - `write-satellite-content` (Opus low): trial Sonnet medium. High volume website copy. D5 compares against Opus low, so it moves only if cost or time still drops.
  - `write-network-link-plan` (medium), `write-satellite-publish-cadence` (low): stay Opus. They plan links and cycles from verified sources, not prose.
- G2 Wireframes and templates: `arch-create-wireframe` (high), `arch-design-landing-wireframe` (medium), `arch-template-build-batch` (medium, batch): stay Opus. Layout decisions feed every later page, and template scope is still an open fork (templates-scope).
- G3 Extraction: `dev-extract-batch`, `test-meta-tag-batch`, `test-schema-batch`, `arch-discover-page-schema`, `design-bootstrap-image-slots` (all medium): trial Sonnet medium. Repeated, well-defined tasks with schema checks, which is the blog's stated best fit. Mechanical gates decide most of D3.
- G4 Code: `dev-assemble-batch`, `dev-build-astro` (medium): trial Sonnet medium, the build and render gates are mechanical. `dev-cf-workers-setup`, `dev-lens-connector`, `dev-create-pitch`: stay Opus. Low volume, external side effects, small saving.
- G5 Audits and reviewers: `test-check-batch`, `test-rendered-satellite-batch`, `test-audit-design-impeccable`, `test-audit-*`, `test-verify`: stay Opus. They judge Sonnet output after the switch, and a weaker reviewer hides the quality loss D2 forbids.
- G6 Script-backed forked commands (`admin-satellite-*`, `admin-activate-*`, `admin-create-resume-state`, `dev-cf-*`, `dev-index-urls`, `dev-render-satellite`, `cast-satellite-status-report`, `test-content-quality`, `arch-define-entity`, `admin-satellite-help`): no trial. They relay a script, so tokens are small. With no Sonnet low, Sonnet medium is unlikely to beat Opus low or medium under D5, and several have irreversible side effects (deploy, domain purchase, decommission).
- G7 Planning and meta: `arch-create-ia`, `arch-plan-satellite-network`, `arch-discover-providers`, `arch-differentiate-satellite-anatomy`, `arch-create-analytics-config`, `admin-design-mini-blueprint`, `meta-*`: stay Opus. Few runs, decisions shape everything downstream.

## Starting effort
Medium for every trial row, then high on failure (T3). No row starts at high: the operator's easy-first rule and D5 both favor the cheaper start.

## Pitfalls
- G3 and G4 batch workers move only with P1 slot groups and the runtime probe.
- G1 `write-satellite-content` and D5: Sonnet medium may think more than Opus low. Record tokens, not only price.
- G5 reviewers must stay Opus while any reviewed producer is on trial, or the paired check loses its judge.
