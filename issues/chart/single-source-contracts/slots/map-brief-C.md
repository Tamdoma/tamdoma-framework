# Map brief: single-source-contracts, slot C

You are slot C, a consultant to the chart door (slot A). Write an independent territory map for this chart. Do not read other seats' map files (`map-*.md` in this folder other than your own) until you have written yours.

## Input

- Intake (read in full, it is the subject): /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/INTAKE.md — ten seeds, each a contract restated by hand in a doc, template, catalog or checker copy that drifted from its one source: #636 emdash-env.template tells authors to put placeholder values in `.env.example`; #637 `EMDASH_ADMIN_PASSKEY` read and written but absent from `.env.example` and invisible to the secret-env index verifier; #638 `.env.example` Lens partner-key comment lists fewer commands than the Lens README; #639 EmDash env naming note ("<LABEL>_ matches the account label") vs explicit `*_env` fields in deploy-accounts; #642 `verify-mockup-fidelity.js` `SECTION_SHAPE_ROLES` hand copy misses `hero` from `section-shape-contract.ts` (blocks component builds); #653 orchestrator runbooks say `--overlay <json>` where handoff-resolver reads a file path; #663 skill authoring templates teach a manifest_path_pattern shape decideSpecPath blocks (lesson-mined); #664 test-satellite-network-blueprint hardcodes skill lists missing two satellite skills (lesson-mined); #666 write-content and dev-build-astro `variants[].when` keyed on the removed `subroutines` input (lesson-mined); #667 SKILL.md Key Inputs catalog tables not checked against subroutine manifests, 45 skills carry them (lesson-mined).
- Session signposts (locks, already taken; read sections `## Taken` and `## Needs`): /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/forks/signposts.md. Key locks: 2a delete a gate, check, copy or test that cannot prove its claim or restates a contract owned elsewhere, and name what still catches the failure; repair only when it is the only owner of a real property; 3a a new check only with owner, evidence it reads, a failure that matters and the recovery the user runs, reading the one source instead of a copy, and a lesson-mined seed fixes its instance and adds no "notices" check; 4a gate self-tests are one good case passing and one broken case failing, never literal pins; 6a reproduce each seed at framework head (fixture or inspection) during the map, a seed already fixed at head is closed with what fixed it; 7a one leaf per root mechanism, seeds are its proof cases. Hard limits: read-only on client repos, no paid calls.
- Session instruction (operator message 4, verbatim, applies to every map): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- Live surface (framework repo at /home/ivan/Work/infra/tamdoma/framework, branch main, read only): root `.env.example`; `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template`, `deploy-accounts.example.yaml`, `scripts/libraries/emdash-profile.ts`; `.claude/skills/_shared/libraries/secret-env/` (index and verifier); `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` and `admin-session.ts`; `integrations/lens/README.md`; `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` and `.claude/skills/_shared/schemas/section-shape-contract.ts`; `.claude/workflow/orchestrator/{invoke-contract,input-resolution,handoff-drafting,parallel}.md` and `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/skills/meta-create-skill/kit/`, `.claude/skills/_template/SKILL.md`, decideSpecPath; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; `.claude/skills/write-content/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`, `validate-handoff-schema.ts`; SKILL.md Key Inputs tables and the contracts-verify scripts; `learnings/LESSONS.md` and the four lesson history files the seeds name; `package.json` verify scripts. Plus whatever else you find relevant.
- Related earlier charts (read their CHART.md Destination and last marker only): issues/chart/dataforseo-integration (handed off 2026-11-14, tidied `.env.example` one section per service and left #638 #639 as written), issues/chart/shared-contracts (handed off 2026-10-16), issues/chart/agent-latitude. Check `akrogon status` or issues/open/ for open leaves touching the same files.

## Task

Write the territory map for this chart:

1. For each seed: does it reproduce at head? Give the command or path:line you used and what you saw. Mark seeds already fixed at head with what fixed them.
2. Root mechanisms: group the seeds by the mechanism that let a copy drift from its source. Say where seeds do not share a mechanism, and where a seed is better solved by deleting the copy than by syncing it.
3. Systems view per the operator's message 4: stocks (how many hand copies of each contract exist: role lists, skill lists, env-name lists, CLI usage in docs, Key Inputs tables, template patterns), flows, reinforcing and balancing loops; what to remove or simplify so the class cannot recur, preferring removal of the copy over a new sync check (locks 2a, 3a).
4. Material forks: the decisions the chart must take, each with options, what each option could break or invite later, and your pick with its reason.
5. Pitfalls over the work's lifetime and what removes each.
6. Proposed split: leaves by root mechanism, each with an observable outcome, and any real dependency between them.
7. Practitioner questions the chart should answer, and anything surprising.

Cite every claim with path:line, a command and its output, or a source with date. Mark low-confidence items.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the intake and the seeds' code are the subject here). Reads name sections and never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/slots/map-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/slots/map-C.md"
