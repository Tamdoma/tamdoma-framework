# Landing multi-offer (static and EmDash)

## Question
Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
Q1. How does a second offer start in a client's landing workspace whose first walk finished: per-offer walks inside one workspace, or another mechanism?
Q2. Static join: how does a new offer enter the one Astro project and Worker without changing running offers, and what proves running offers' output is unchanged?
Q3. Existing standalone landing projects: move into a client site, or leave as they are?
Q4. Is static multi-offer its own issue that the EmDash join depends on?

### Carries
- Locks: landing-fleet Taken (one EmDash site per client), landing-hub Taken (1a join mode, 2a offer folders and per-offer collections, 3a shared vs per offer).

## Findings
- Not supported today. A named workspace has one runtime state root, one artifact root `<name>/` and one deploy config `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` (workflow/orchestrator/workspace-activation.md:60-86, dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md:21-56). `dev-build-astro` writes one project at the artifact root with one `project_name` (workflow/orchestrator/input-resolution.md:291-304). Deliverables use `[project]`, but nothing defines a second offer's walk or a join into a live Worker.
- Round 2026-09-29: `slots/landing-multi-offer-merged.md` (A,B,C with rebuttals).
- Blueprint re-entry exists: it refuses unfinished dispatches, clears old dispatch records and extension selections, and takes declared bindings (hooks/infrastructure/hook-state-checkpoint.ts:669-748). `[project]` falls back to scope or blueprint name (hooks/infrastructure/handoff-resolver.ts:241-248).
- Bringup reuses a recorded Worker and Builds trigger (dev-cf-workers-deploy/scripts/deploy-core.ts:1530-1542).
- Forms merge is keyed by action and source (forms-declaration.md:51-59). Analytics apply is create-or-skip by exact name and doesn't check definitions (execute-api-sequence.md:5-37,114-135).

## Taken
Operator 2026-09-29, verbatim: " 1a | 2a | 3a | 4a |"
- 1a: offers are walked one after another in the client's landing workspace and repo. The blueprint declares an `offer_slug` binding, passed as the project on every handoff. Re-entry uses the existing blueprint entry, and the finished offer's receipt and evidence paths are saved first. Each walk answers the extension offer again. Foreclosed: 1b workspace per offer, 1c mini-blueprint per offer.
- 2a: join is a landing blueprint feature, with or without EmDash. Offer folder `src/offers/<slug>/`, routes `/<slug>` and `/<slug>/v/<variant>` reserved before assembly. One `deploy.yaml`: prep keeps the push checkpoint, bringup waits for Builds on the existing Worker, go-live checks new paths without cutover. One forms declaration per offer with its own env name. Analytics reuses the shared GTM and GA4 base and adds only offer-slug-named tags and triggers limited to the offer's paths, with a before/after container read and a browser check on an existing and the new offer. New gate: for every existing route, HTML with asset names normalized plus the contents of every loaded asset match the live commit's build, and only declared additions may differ. Foreclosed: 2b full-file diff, 2c no proof.
- 3a: standalone landing projects stay as they are. Moving one in is a client-requested one-off, a mini-blueprint fit. Foreclosed: 3b mass move.
- 4a: static multi-offer is its own issue that ships first. The EmDash "add to client site" extension depends on it and adds REST schema and entry creation, preview compare and publish. Foreclosed: 4b inside the EmDash epic.
