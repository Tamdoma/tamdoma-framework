# Position

The blueprint should be a permanent SEO workspace blueprint named `data-led-pr-campaign`, with a pure manifest under `.claude/workspaces/seo/blueprints/` and any prompt templates or artifact contracts under a sibling umbrella folder. This follows the existing SEO workspace placement and the pure-manifest convention in `meta-create-blueprint` (`.claude/skills/meta-create-blueprint/SKILL.md`).

The central design decision is to preserve the current master prompt as an input source, not as the blueprint body. The copied prompt at `issues/pr-blueprint-phasing/source-pr-prompt.md` should be dissected into phase-specific prompts and handoff contracts during implementation, because the framework hierarchy is `Workspace > Blueprint > Phase > Skill > Subroutine`, and phase boundaries are where checkpoints and verification belong (`.claude/docs/llm-context.md`).

# Recommended Direction

Implement the blueprint as ten phases: preflight, angle ideation, angle review, research build, research QA, press release, research article, journalist pitch, browser record, and final review. That shape directly preserves the operator's seven proposed work phases while adding the framework-owned setup, recording, and verification phases that make the workflow reusable (`.claude/docs/framework-overview.md`).

The manifest should treat `seo/deliverables/pr/` as the hard deliverable root because the SEO workspace already declares `artifact_root: seo/` in `.claude/workspaces/seo/manifest.yaml`. Runtime evidence and intermediate research artifacts should live under `.spec/workspaces/seo/`, while final client-facing files land in the root SEO artifact folder, matching the framework's split between memory and output (`.claude/docs/architecture.md`).

Phase Contracts should be advisory at first where no enforcement layer exists yet, but they must name the intended blocking boundaries: selected angle before research, research QA approval before final copy, design-system gate before PDF rendering, and deliverable existence before final review. The manifest should not pretend these are enforced until the sibling artifact and skill issues provide the concrete gates.

# Risks

- If the implementation embeds the whole prompt in the blueprint body, the blueprint will become too large and will violate the local pure-manifest pattern.
- If the workflow skips preflight, browser login/model state and client business truth will remain ad hoc.
- If the final review phase is omitted, the blueprint can still produce files that exist but are not verified as placeholder-free, approved, and recorded.
- If Phase Contracts are written as prose only, future phases may rely on cross-phase promises that `framework:verify` cannot see.

# Simpler Alternative

The simpler alternative is one blueprint phase that tells ChatGPT to run the whole prompt and save outputs. I do not recommend it. It recreates the exact failure mode in the seed: a fluent final response can arrive before research and calculations are actually finished.

# Checklist

- [ ] Use `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- [ ] Keep prompt templates outside the blueprint manifest.
- [ ] Include preflight and final review in addition to the operator's proposed seven phases.
- [ ] Make all five operator approval points checkpoint phases.
- [ ] Route hard outputs to `seo/deliverables/pr/`.
- [ ] Require `browser-core` for ChatGPT browser work.
- [ ] Declare research-QA-before-final-copy as a Phase Contract.
- [ ] Run blueprint schema and contract verification during implementation.

## Detailed Planning Notes

The first issue to settle is ownership. This should live in the SEO workspace, not global, website, or pitch. The deliverables are SEO/digital PR outputs, the hard artifact root requested by the operator is `seo/deliverables/pr/`, and the existing SEO workspace already owns QA-style workflows that produce campaign assets under the root `seo/` folder. Putting this under `global` would make it feel reusable but would detach it from the actual deliverable root. Putting it under `website` would confuse a PR campaign with the later website article-page build. Putting it under `pitch` would confuse journalist outreach copy with client-facing sales presentations.

The second issue is the phase model. I would challenge the operator's proposed seven phases only by adding two framework-owned boundaries: preflight at the front and final review at the end. Preflight is necessary because ChatGPT login state, Pro/Extended model selection, business context resolution, prompt snapshotting, and output folder creation are all blocking preconditions. Final review is necessary because this workflow produces three hard deliverables plus browser evidence; without a final verification phase, the blueprint can finish after the last pitch checkpoint even if the PDF, source ledger, or browser log is missing.

The third issue is where to put the current prompt. The manifest should not embed it. The copied prompt belongs in this series as `source-pr-prompt.md`, and the future blueprint should copy or reference a prompt template from the sibling umbrella folder. The manifest should describe phase responsibilities and handoffs, not carry 60k characters of master prompt prose. That distinction matters because blueprint manifests are meant to stay readable and verifiable.

The fourth issue is enforcement. The first implementation pass should be honest about what is blocking today versus advisory until the new skills exist. For example, "research QA approval blocks final copy" is a real framework contract only after an artifact status check or handoff validation exists. The blueprint can declare the contract and mark missing enforcement as advisory with a promotion criterion. Pretending the hook already enforces it would create false confidence.

The blueprint should be approved first in the series because every other leaf needs its vocabulary: phase names, artifact names, checkpoint order, and whether new skills are hard requirements or advisory gaps. This leaf is the spine. The artifact, skill, prompt, browser, and deliverable leaves should be judged against it once it is synthesized.

## Rebuttal Addendum

Claude's position improves the plan in two important ways, and I would fold both into synthesis.

First, I agree that the manifest phase names should mirror the materialized series leaves instead of preserving my looser draft split between `pr-angle-ideation` and `pr-angle-review`. The series index makes this issue the naming spine for downstream leaves, and the next prompt-flow wave is already named `04s-pr-prompt-intake`, `05s-pr-angle-checkpoint`, `06s-pr-research-build`, and `07s-pr-research-qa`. If this manifest invents a separate `pr-angle-ideation` phase, later leaves would have to translate between two names for the same handoff boundary. The simpler and safer planning decision is to accept Claude's collapse: `pr-prompt-intake` owns adapted prompt submission plus initial angle options, and `pr-angle-review` or `pr-angle-checkpoint` owns operator selection.

Second, I agree that the Phase Contracts need stricter classification. Existing SEO blueprints use `handoff-schema` blocking rows for adjacent phase handoffs, and the meta blueprint contract says runtime owners that do not exist yet must stay advisory with a promotion criterion (`.claude/skills/meta-create-blueprint/SKILL.md`). My original position was directionally right that semantic gates should not pretend to be enforced, but Claude is more precise: deliverable existence can be blocking through deterministic deliverable verification, while QA verdict semantics and PDF styling semantics stay advisory until the sibling artifact or skill issues create inspectable owners (`.claude/workflow/orchestrator/verification.md`).

I would keep two adjustments to Claude's proposal. The phase list should use one operator-facing name consistently: either `pr-angle-review` from the current brief or `pr-angle-checkpoint` from the series. Synthesis should pick one and update the brief so the manifest, series vocabulary, and later leaves do not drift. I slightly prefer `pr-angle-review` inside the blueprint because live SEO manifests use `*-review` for manual user approval phases, but I accept `pr-angle-checkpoint` if series alignment is judged more important than local precedent.

I also would not make preflight a user checkpoint unless the operator explicitly wants to review setup before ideation. The current planning brief says user checkpoints are required after angle options, research QA, press release PDF, research article markdown, and journalist pitch markdown. Existing SEO preflight can be checkpointed, so Claude's option is valid, but adding a sixth checkpoint changes the operator's stated approval rhythm. If the preflight only verifies login/model readiness, source prompt availability, business context, and folder setup, it can halt on missing inputs without requiring a routine approval checkpoint (`.claude/docs/framework-overview.md`).

My revised synthesis recommendation is therefore: accept Claude's series-aligned ten-phase spine, preserve the pure-manifest and sibling-umbrella placement rules, classify adjacent handoffs plus final deliverable existence as blocking only where current owners exist, keep semantic gates advisory with promotion criteria, and settle the angle checkpoint name plus preflight checkpoint status explicitly in `planning/plan.md`.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal should change the synthesis in three places.

First, I accept the `SERIES.md` correction. The manifest should use the client-facing series slugs where this leaf is the naming spine: `pr-prompt-intake`, `pr-angle-checkpoint`, `pr-research-build`, `pr-research-qa`, `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, and `pr-browser-core-recording`. The two framework-owned runtime phases, `pr-campaign-preflight` and `pr-final-review`, can remain unmapped because the series leaf `13s-pr-blueprint-integration` verifies the assembled blueprint contract rather than becoming a live campaign phase. That keeps the framework hierarchy intact: a blueprint names ordered phases, while the issue series names planning and implementation work packages (`.claude/docs/llm-context.md`).

Second, I accept the stronger blocking/advisory split. Adjacent phase handoffs can be blocking `handoff-schema` rows now, and final-review deliverable existence plus placeholder absence can be blocking through deterministic deliverable verification, because the verification contract explicitly checks declared output paths, canonical deliverables, and placeholder text after non-manual skill phases (`.claude/workflow/orchestrator/verification.md`). Research-QA verdict semantics and PDF styling semantics still stay advisory until sibling leaves create an inspectable owner, matching the meta blueprint rule that invented owners must not be declared as blocking (`.claude/skills/meta-create-blueprint/SKILL.md`).

Third, I would correct both sides' verifier wording. Claude is right that `bun run contracts:verify` is the targeted blueprint contract command required by `meta-create-blueprint`; my earlier `framework:verify` wording was too broad. But `package.json` does define `framework:verify`, and it shells through `contracts:verify`, so the synthesis should say implementation must run `bun run contracts:verify` for this blueprint and may run broader framework verification only if the implementation plan chooses that wider regression surface.

The one point I would leave for synthesis rather than keep debating is preflight checkpoint status. Live SEO precedent supports a checkpointed preflight through `backlink-preflight`, but the operator's brief names five user checkpoints after angle options, research QA, press release PDF, research article, and journalist pitch. If synthesis wants maximum alignment with shipped SEO blueprints, set `pr-campaign-preflight` to `checkpoint: true`; if it wants to preserve the operator's approval rhythm, make preflight halt only on missing prerequisites. Either way, the plan should state the choice explicitly instead of letting implementation infer it.

## Addendum Log

- 2026-05-27: Initial Codex planning position written from the phase brief and framework anchors.
- 2026-05-28: Rebuttal addendum written after reading Claude's independent planning position and live SEO blueprint patterns.
- 2026-05-28: Rebuttal-of-rebuttal addendum written after reading Claude's rebuttal addendum, `SERIES.md`, verifier docs, and package scripts.
