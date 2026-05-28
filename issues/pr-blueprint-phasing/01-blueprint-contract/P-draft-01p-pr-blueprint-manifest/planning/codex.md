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

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written from the phase brief and framework anchors.
