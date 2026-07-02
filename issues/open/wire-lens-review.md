# Seeded Issue

## User Intent Snapshot

Wire the Lens client-feedback app into the buildout workflow end to end: a new general `dev-lens-connector` skill that consumes the existing `integrations/lens` bridge through partitioned subroutines, a new user-invoked `admin-activate-partner` command that records the install's unique partner name as global `.spec` state, a refine mode on `design-create-mockup` that turns the client-chosen, client-annotated variant into the canonical homepage, and two new blueprint phases (client review, then refine) inserted after the mockup impeccable audit in every website and landing-page buildout blueprint. The intent: the client picks a homepage variant in Lens, edits it and its content through annotations, and the refined result becomes the de facto canon for components and the built homepage.

- Requested change: general Lens skill + partner activation command + mockup refine mode + Lens review/refine phases in all four buildout blueprints.
- Outcome sought: operators collect client feedback on homepage variants through Lens, and the client-approved variant (with edits applied) drives the rest of the buildout.
- Why this matters now: today the client pick happens out-of-band with no feedback loop; client edits never reach the content deliverables the build consumes.
- Constraints and exclusions: Lens-native hosting lane only (no framework widget injection, no per-project Workers deploy for mockups); env-token Cloudflare auth only (no OAuth); one partner per install; `lens-mint-key` lands first; the `/v1` upload route is Lens-repo work tracked by a companion issue.
- Decision trigger: operator requested a complex series issue after a six-round planning grill; all material forks below are operator-locked.

## Observed Gap

The buildout blueprints (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) generate 7-10 homepage variants in the mockups phase and then jump to `design-components`, which consumes a "chosen variant HTML (client picks from Phase 4b)" at `chosen_variant_path: .../deliverables/design/mockups/[project]/final.html` — but nothing in the framework produces `final.html`, publishes the variants for the client, collects the client's feedback, or applies it. The `integrations/lens` bridge exists (`doctor`, `project`, `pull`, `resolve`) but no skill consumes it, and no framework surface knows whose partner a project belongs to.

## Expected Behavior

1. `/admin-activate-partner` records the install's unique partner name once, as a minimal global `.spec` partner YAML every blueprint and workspace can read; Lens phases HALT with an instructive message when it is missing.
2. After `mockups-impeccable-audit`, a `lens-client-review` phase (new `dev-lens-connector` skill) provisions the Lens side (project + `client_slug` + project domain + project key via the `lens-mint-key` command; partner `mockup_host` ensured via `PATCH /v1/partner` when absent), publishes the audited variants plus a generated gallery index page to the partner's Mockups Worker folder `/<client_slug>/` through the new `/v1` upload route, mints one review link starting at the gallery, and verifies the `mockup_host` is live — prompting the operator with the exact DNS records when it is not.
3. The client browses the gallery, picks a variant, and annotates design and content edits in Lens. The operator relays the chosen variant to the agent.
4. A `mockups-refine` phase re-enters `design-create-mockup` in a new refine mode: input is the chosen variant plus the pulled annotations snapshot; output is one `final.html` at the existing `chosen_variant_path` plus a homepage-scoped write-back into the Phase 3 written-content deliverables so composition maps and `dev-build-astro` inherit the client-approved copy; `verify/mockup-content-coverage` re-runs against the refined output.
5. The canon is re-uploaded to the client's folder; the client may re-annotate; the loop repeats and only the operator ends it. On operator approval the agent batch-resolves the applied annotations (one confirmation covers the enumerated ids), and the blueprint advances to `design-components` with `final.html` as the unchanged downstream contract.

## Violated Intent

Blueprints promise a client-chosen variant as the design-components input, but the framework has no lane that produces it. The integration layer exists so operators drive external apps through framework commands and skills; Lens is integrated at the API level yet unreachable from any blueprint phase.

## Operator-Locked Decisions

Locked during the six-round planning grill on 2026-07-02; these are settled and must not be re-opened by planning:

1. Hosting lane is Lens-native: the tamdoma-lens Mockups Worker (`tamdoma-lens/workers/mockups/src/index.ts`) serves partner mockup folders from R2 at the partner's `mockup_host` and injects the widget at serve time. The framework uploads raw HTML only. No framework-side widget injection; no per-project `dev-cf-workers-deploy` for mockups.
2. Upload access is a new authenticated `/v1` mockup-upload route in the tamdoma-lens repo (companion seed `tamdoma-lens/issues/open/add-mockup-upload.md`); it is a dependency barrier for the framework upload command. No operator-minted R2 tokens in the framework `.env`.
3. Cloudflare/Workers auth stays on the existing env-token + account-registry mechanism; OAuth is an explicit non-goal.
4. Lens project provisioning is fully automatic when the project does not already exist in the Lens UI: ensure project (+`client_slug`), ensure project domain, mint the project key through the `lens-mint-key` command. `lens-mint-key` is a hard dependency and lands first through its own lifecycle.
5. Partner prep is a new user-invoked `admin-activate-partner` skill writing a minimal global partner YAML — a unique partner name only — under global `.spec`; one partner per install; the name is a durable global identity future features will reuse. Partner `mockup_host` lives in Lens (partner record), pulled from there and set during the phase when absent.
6. The Lens review phase inserts after `mockups-impeccable-audit` and before `design-components` in all four buildout blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`. (`technical-seo-fix` and `satellite-network` have no mockup phase and are excluded.)
7. Client variant choice happens via a generated gallery index page uploaded with the variants; one review link starts at the gallery; the operator relays the chosen variant to the agent.
8. The second pass is a refine mode on `design-create-mockup` (same skill, second blueprint phase entry): chosen variant + annotations in, one `final.html` out at the existing `chosen_variant_path`. Never a full variant regeneration.
9. Client content edits write back into the homepage-scoped Phase 3 written-content deliverables so downstream phases inherit them.
10. The review loop is operator-gated: canon re-uploaded, client may re-annotate, only the operator ends the loop; the agent never self-advances.
11. Annotation resolution is a batch resolve at operator approval: one confirmation covers the enumerated applied annotation ids.
12. The skill is `dev-lens-connector` — a general Lens-integration consumer with partitioned subroutines (doctor, provision, publish, pull, resolve); the client-review flow is the first blueprint-consumed subroutine.
13. Series slug `wire-lens-review`; a companion portable seed is authored in the tamdoma-lens repo for the upload route and treated as a dependency barrier for the publish surface.

## Recommended Direction

Build in three waves. Wave 1 (parallel): the partner activation admin skill, the Lens runner command extensions (project/domain/review-link ensure + upload), and the mockup refine mode — three disjoint file trees. Wave 2: the `dev-lens-connector` skill that composes the partner YAML and runner commands into blueprint-consumable subroutines. Wave 3 (integration): insert the two phases into the four blueprints and keep the `chosen_variant_path` contract stable so nothing downstream changes.

### Issue Series Breakdown

```yaml
series_slug: wire-lens-review
phases:
  - phase_folder: 01-foundations
    parallelization_claim:
      files_disjoint: leaf 01 touches .claude/skills/admin-activate-partner/** plus its docs rows, leaf 02 touches integrations/lens/** only, leaf 03 touches .claude/skills/design-create-mockup/** only
      runtime_independent: partner activation, runner commands, and the refine subroutine each execute and verify without the other two existing
      acceptance_independent: each leaf's acceptance is provable with fixtures local to its own surface
    dependency_barrier: lens-mint-key must reach D-merge before leaf 02's provisioning commands execute live, and the tamdoma-lens add-mockup-upload route must be deployed before leaf 02's upload command is live-verified
    is_integration_phase: false
    leaves:
      - leaf_slug: partner-activation
        leaf_file: 01p-partner-activation.md
        execution_mode: parallel
        summary: Add user-invoked admin-activate-partner that records the install's unique partner name as minimal global .spec state all blueprints and workspaces can read.
        scope: .claude/skills/admin-activate-partner/**, the global partner YAML contract and template residence, and the commands documentation rows.
        observed_symptom: No framework surface records whose partner a project belongs to, so Lens phases have no partner identity to provision against.
        expected_behavior: /admin-activate-partner interviews the operator, validates the unique name, writes the minimal partner YAML once per install idempotently, and consumers HALT instructively when it is absent.
        recommended_direction: Model the skill on admin-activate-workspace as a user-invocable admin skill with a template and docs registration.
        acceptance_criteria: Running the command creates the YAML, re-running reuses it without damage, a consumer contract for reading and HALTing exists, and docs list the command.
        constraints_and_exclusions: YAML stays minimal (unique partner name only); one partner per install; no Lens API dependency inside activation itself.
      - leaf_slug: lens-runner-commands
        leaf_file: 02p-lens-runner-commands.md
        execution_mode: parallel
        summary: Extend the integrations/lens runner with the provisioning and publishing commands the review flow needs — project ensure, domain ensure, review-link create, partner mockup_host ensure, and folder upload.
        scope: integrations/lens/** (runner commands, config, README) plus their .temp artifact contracts.
        observed_symptom: The runner only wraps doctor, project, pull, and resolve; no command can create a project, set client_slug or domains, mint review links, set partner mockup_host, or upload mockup files.
        expected_behavior: New runner commands cover the full publish path against /v1 with write guards on every write, reusing the partner-key seam lens-mint-key establishes; upload consumes the new /v1 upload route.
        recommended_direction: Follow the lens-mint-key command seam for partner-key-consuming commands and keep the declarative config translation pattern.
        acceptance_criteria: Each command runs against production Lens with credential-tolerant doctor behavior, write-guard parity with resolve, and machine-readable artifacts under .temp/integrations/lens/.
        constraints_and_exclusions: Hard dependency on lens-mint-key merging first; upload blocked on the tamdoma-lens add-mockup-upload route; no R2 credentials in the framework .env.
      - leaf_slug: mockup-refine-mode
        leaf_file: 03p-mockup-refine-mode.md
        execution_mode: parallel
        summary: Add a refine subroutine to design-create-mockup that turns the chosen variant plus the Lens annotations snapshot into one canonical final.html and a homepage-scoped content write-back.
        scope: .claude/skills/design-create-mockup/** (new refine subroutine, SKILL.md dispatch) and its interplay with verify/mockup-content-coverage.
        observed_symptom: design-create-mockup only generates variant sets; no lane consumes client feedback to produce the final.html the blueprints already reference, and client content edits cannot reach the Phase 3 content deliverables.
        expected_behavior: Refine mode consumes the chosen variant and the annotations.latest.json artifact, applies design and content edits, writes final.html at chosen_variant_path, patches homepage-scoped written-content deliverables, and re-passes content coverage.
        recommended_direction: New partitioned subroutine per the skill-shape contract with the lens pull artifact shape as its input contract.
        acceptance_criteria: Given fixture annotations and a chosen variant, refine emits final.html plus the content patch, mockup-content-coverage passes, and no other variant is regenerated.
        constraints_and_exclusions: Never regenerates the variant set; preserves the chosen variant's layout; input contract is the existing lens pull artifact shape.
  - phase_folder: 02-connector
    parallelization_claim:
      files_disjoint: sequential single-leaf phase
      runtime_independent: sequential single-leaf phase
      acceptance_independent: sequential single-leaf phase
    dependency_barrier: all three 01-foundations leaves merged
    is_integration_phase: false
    leaves:
      - leaf_slug: lens-connector-skill
        leaf_file: 04s-lens-connector-skill.md
        execution_mode: sequential
        summary: Create the general dev-lens-connector skill that consumes the Lens integration through partitioned subroutines — doctor, provision, publish, pull, resolve — with the client-review flow as the first blueprint-consumed subroutine.
        scope: .claude/skills/dev-lens-connector/** conforming to the skill-shape contract, consuming the partner YAML and the leaf 02 runner commands.
        observed_symptom: No skill consumes integrations/lens, so the orchestrator cannot route Lens work and blueprints have nothing to invoke.
        expected_behavior: The skill HALTs without the partner YAML, probes Lens and mockup_host liveness (prompting the operator with exact DNS records when the host is not live), provisions project/domain/key, publishes variants plus gallery and review link, pulls annotations into workspace artifacts, and batch-resolves on operator approval.
        recommended_direction: dev- prefix per the external-connector precedent, partitioned subroutines per the skill-shape contract, shelling to bun run integration lens commands rather than direct API calls.
        acceptance_criteria: Skill invocable through the canonical spawn lane with a handoff, every subroutine carries contracts and halt codes, and smoke fixtures cover the halt paths.
        constraints_and_exclusions: No direct Lens API fetches bypassing the integration runner; no widget injection; no Workers deploy; consumes leaf 01 and leaf 02 outputs as-is.
  - phase_folder: 03-blueprint-wiring
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    dependency_barrier: 02-connector leaf merged
    leaves:
      - leaf_slug: blueprint-lens-phases
        leaf_file: 05s-blueprint-lens-phases.md
        execution_mode: sequential
        summary: Insert the lens-client-review and mockups-refine phases after mockups-impeccable-audit in all four buildout blueprints and wire the final.html canon into design-components unchanged.
        scope: The four buildout blueprint files with their Phase Contracts rows, phase indexes, and ASCII flows, plus the framework docs rows this insertion requires.
        observed_symptom: Blueprints jump from mockups-impeccable-audit straight to design-components with an out-of-band client pick and no feedback loop phase.
        expected_behavior: Each blueprint carries the publish/review phase (operator checkpoint relaying the chosen variant and edits-done), the refine phase, the operator-gated re-review loop, and batch resolve at approval, with chosen_variant_path untouched downstream.
        recommended_direction: Model the new entries on the existing checkpoint phases and keep every downstream phase input byte-stable.
        acceptance_criteria: All four blueprints carry both phases with blocking Phase Contracts coverage, contracts-verify passes, and downstream phase inputs are unchanged.
        constraints_and_exclusions: technical-seo-fix and satellite-network untouched; no new schema fields unless planning proves the need; the loop ends only on operator say-so.
```

## Series-Wide Acceptance Criteria

1. An operator can run `/admin-activate-partner` once, then walk any of the four buildout blueprints and reach a state where the client received a review link to a live gallery of audited homepage variants on the partner's `mockup_host`.
2. After the client annotates and the operator relays the chosen variant, the refine phase produces `final.html` at the existing `chosen_variant_path`, patches the homepage-scoped content deliverables, and re-passes `verify/mockup-content-coverage`.
3. The re-review loop repeats until the operator approves; approval batch-resolves the applied annotations in Lens with a single confirmation.
4. `design-components` and everything after it run byte-for-byte on the same contracts as today.
5. `bun run hooks:typecheck`, `bun run hooks:verify`, and the blueprint contracts verifier pass.

## Constraints And Exclusions

- No OAuth lane anywhere in this series.
- No framework-side widget injection and no per-project Workers deploy for mockups.
- No R2 credentials in the framework `.env`; uploads only via the `/v1` route once the Lens-side companion issue lands.
- One partner per install; the partner YAML carries the unique name only.
- `lens-mint-key` is not absorbed; it is a hard dependency with its own lifecycle.
- The advertising-landing-page blueprint is in scope now (operator corrected the earlier website-only selection in the final grill round).

## Doc/Code Tensions

- The operator brief said "use the Workers skills and framework-native mechanism to set up the Lens subdomain" — the live tamdoma-lens repo shows the subdomain is served by the central Lens Mockups Worker from R2 with serve-time widget injection (`tamdoma-lens/workers/mockups/src/index.ts`, `tamdoma-lens/docs/architecture.md`). Resolved: Lens-native lane; `dev-cf-workers-deploy` is not the vehicle.
- The operator brief said the Workers connection is "acquired from the operator via oauth" — the framework-native mechanism is env API tokens plus the account registry (`.claude/skills/dev-cf-workers-setup/`). Resolved: env-token mechanism; OAuth is a non-goal.
- The round-1 grill answer "inject widget at deploy" was superseded in round 2 by the Lens-native R2 lane after the Mockups Worker evidence surfaced.
- `integrations/lens/README.md` documents R2 write tokens as "issued outside Lens" with no `/v1` upload route — resolved by the operator electing a new Lens-side upload route (companion seed) over framework-held R2 tokens.
- The round-5 "website workspace only" blueprint selection contradicted the opening brief and was corrected in the final grill round to include `advertising-landing-page`.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `integrations/lens/README.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `issues/.scripts/lifecycle.ts`
- `issues/open/lens-mint-project-key.md`
- Sibling repo: `tamdoma-lens/docs/architecture.md`, `tamdoma-lens/docs/data-model.md`, `tamdoma-lens/docs/operations.md`, `tamdoma-lens/docs/reference-index.md`, `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/api/src/handlers/domains.ts`
