# Map brief: installed-site-recovery

You are a consultant on a chart door (chart-issues skill). Your slot letter is in the prompt that sent you here (B, C, D or E). Work alone and read-only: edit no repo file except your own return file. You start with an empty context; everything you need is named here.

## Task

Write an independent territory map for the chart `installed-site-recovery`, then blind notes for each fork you would put to the operator. Your map is your own view, not a review of anyone else's. Do not read any `map-*.md` file in this chart's `slots/` folder other than your own return; another seat's map is excluded until all seats finish.

1. Reproduce each of the seven seeds (#661 #675 #676 #677 #678 #680 #684) at framework head (`/home/ivan/Work/infra/tamdoma/framework`, branch main) by inspection or a scratch fixture run in your own temp directory. Every seed was read on a consumer's installed copy (release `cdaafb3c` or older), not at head. Say for each seed: still reproduces, partly fixed (what is left), or fixed (by what commit).
2. Find the root mechanisms behind the seeds. Group seeds by mechanism, not by file. A plain point defect stays its own item. The intake's working grouping is "writers and phases assume a fresh install from the current blueprint"; challenge it if the code says otherwise.
3. Systems pass (operator instruction, verbatim below): name the stocks, flows, reinforcing loops and balancing loops behind these dead ends, and what to remove or simplify so the class stops, not just these instances. In particular: what in the framework decides which state a phase may assume exists, who owns consumer project files across `framework:update`, and how a walk recovers when a phase cannot close.
4. Propose the forks: the questions whose answers change the leaves, in the order you would take them, next first. For each fork give blind notes with these five parts:
   - your pick with its reason and cost;
   - each rejected option with its reason;
   - the evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source path or URL, and the date read;
   - the pitfalls over the work's lifetime and what removes each (a part of the option, a charting probe, a done-criterion, a model's recorded choice, or a named operator step);
   - any question the fork should ask and does not.
5. Propose the leaf split: one leaf per root mechanism with independently checkable outcomes, seeds as proof cases (signpost 7a). Name each leaf's owned files, what it deletes, and any real `blocked-by` (actual dependency only, never file overlap). Check overlap with leaves already open under `/home/ivan/Work/infra/tamdoma/framework/issues/open/` (read their `brief.md` only) and with the scopes of the session's later charts (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/{test-proof-integrity,single-source-contracts,site-output-signal}/INTAKE.md`, `## Scope` and `## Provenance` only); do not take their seeds.
6. Name every outside operation a leaf would call (none is expected) and every pre-existing thing a done-criterion would rest on (an existing fixture, checker, test runner or command), so the door can probe it.

Keep the return compact: about 1500 to 2500 words, plain sentences, file:line citations at head.

## Inputs

- Intake (all seven seeds verbatim, operator messages): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/INTAKE.md`
- Session signposts and their answers (locks): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/forks/signposts.md`, sections `## Taken` and `## Needs`
- Live surfaces at head (start here; follow references as needed):
  - #661: `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateWritePath` and the log lane), `.claude/workspaces/website/blueprints/technical-seo-fix.md` (review-and-plan, consumption-finalize), `.claude/skills/dev-build-redirects/SKILL.md` frontmatter and `subroutines/phases/propose-map.md`, `.claude/skills/dev-build-emdash/SKILL.md` frontmatter
  - #675: `.claude/skills/dev-build-redirects/scripts/emit-map.ts`, `subroutines/phases/emit-map.md`, `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` (status filter), `.claude/extensions/redirect-continuity/extension.yaml`, the redirect-continuity verifier under `.claude/skills/test-verify/`
  - #676: `.claude/extensions/redirect-continuity/extension.yaml` phase `redirect-rebuild`, `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` and `post-build-gate.md`, `.claude/skills/dev-build-astro/verification-gates.json`, the handoff-schema validator under `.claude/hooks/`
  - #677: `.claude/hooks/infrastructure/verification-gates.ts` (`resolveGateDistRootUncached`, `GATE_DIST_ROOT_FOREIGN_BUILD`), `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs`, `kit/pattern-page-map-writer.cjs`, `kit/pattern-astro-config-template.mjs`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`bun run framework:update`)
  - #678: `.claude/workflow/orchestrator/interaction-checkpoints.md`, `state-and-modes.md`, `invoke-contract.md` (Step 0a, Step 0), `.claude/workflow/scripts/enter-blueprint.ts`, `reconcile-phase.ts`, `advance-phase.ts`, and any `phase_reset` reader or writer in hooks code
  - #680: `.claude/workflow/scripts/record-residue-acceptance.ts`, `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/workflow/orchestrator/residue-triage.md`, `invoke-contract.md`, `advance-phase.ts`, the pretool-skill phase-sequence rule and the posttool completion path that advances on `DONE`
  - #684: `.claude/hooks/posttool/posttool-core.ts` (shared promotion call), `.claude/hooks/infrastructure/shared-promotion.ts` (`promoteSharedDeliverableForHandoff`, `readPromotionRecord`), `.claude/hooks/scripts/recheck-completion.ts`, `run-factory-update.ts`
- Consumer evidence, read-only (never write, build or run framework commands there): `/home/ivan/Work/personal/MDConsultingNY/` holds `Doctor Lanna` (#675), `Glow by Elena Reitman MD` (#661 #677 #678) and `Soris Pain Vascular Institute` (#680). Use them only to confirm the shape the seed describes.
- Grounding: `/home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md` and `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md` (search it for the surfaces above; do not read it whole)
- Standing design rules the leaves must follow: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

## Locks (session signposts, A's picks under full autopilot)

- 2a: a gate, check, copy or test that cannot prove its claim or restates a contract owned elsewhere is deleted by default, naming what still catches that failure. Repair only when the gate is the only owner of a real property and can read the evidence for it.
- 3a: a new check needs a named owner, the evidence it reads, a failure that matters and the recovery the user runs, and it reads the one source instead of a copy.
- 4a: gate self-tests prove a gate with one correct case passing and one broken case failing, judged on the property; a test pinning the current literal is rewritten or deleted.
- 5a: a check runs only on evidence the site can have. A missing artifact gets a named recovery command or a recorded skip, never a silent pass and never a dead end. Writers own a marked region of shared files and keep foreign lines. `framework:update` migrates state only where the value is derivable from the project. (5b, every site carries full artifacts, and 5c, migrate consumer project files inside `framework:update`, were rejected.)
- 6a: each seed is reproduced at head before it becomes a leaf.
- 7a: one leaf per root mechanism; seeds are proof cases.
- Hard limits: client repos are read-only; no live client writes, deploys, redirect reruns or paid calls; committed fixtures use scrubbed synthetic domains.

## Operator instruction (message 4, verbatim, scope every map of this session)

"Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the scripts and docs above are the subject; read them as needed). Reads name sections, never line ranges, for process text.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/slots/map-<your slot letter>.md` (for example `map-B.md`).
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
