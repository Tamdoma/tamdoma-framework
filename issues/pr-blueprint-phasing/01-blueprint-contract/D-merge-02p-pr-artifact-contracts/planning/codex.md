# Position

The artifact contract should deliberately split runtime evidence from hard client deliverables. Runtime files should live in `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/`, while the final files the operator wants to hand to the client should live in `seo/deliverables/pr/`. That matches the framework's memory/output split and the SEO workspace's `artifact_root: seo/` setting (`.claude/docs/architecture.md`).

# Recommended Direction

Create a blueprint umbrella artifact contract under `.claude/workspaces/seo/data-led-pr-campaign/` rather than embedding artifact schemas in the blueprint manifest. The blueprint authoring skill explicitly keeps manifests pure and moves co-located domain artifacts into a sibling umbrella folder (`.claude/skills/meta-create-blueprint/SKILL.md`).

For the final output set, keep the user's three deliverables as the public bundle: press release PDF, research article markdown, and journalist pitch markdown. Keep the press release markdown source as a necessary render source alongside the PDF, but label it as source evidence rather than a fourth client promise.

Do not create one universal research schema. The stable fields should be source ledger, method, findings, calculations/proxies, limitations, research QA status, and handoff notes. The campaign-specific shape can vary under those fields.

# Risks

- If runtime handoffs and hard deliverables share one folder, the client folder will accumulate logs, scratch files, and browser evidence.
- If the PDF renderer does not have a design-system gate, every run will make up styling rules differently.
- If press release markdown is discarded after PDF rendering, the PDF becomes harder to regenerate or audit.

# Simpler Alternative

The simpler option is to save everything into `seo/deliverables/pr/`. I reject it because it muddies the boundary between final client files and internal QA evidence.

# Checklist

- [ ] Use `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` for runtime handoffs.
- [ ] Use `seo/deliverables/pr/` for hard deliverables.
- [ ] Require selected-angle and research-build and research-qa artifacts before final writing.
- [ ] Preserve press release markdown as PDF source.
- [ ] Add design-system halt branch for PDF styling.
- [ ] Keep browser logs out of the hard deliverable folder.

## Detailed Planning Notes

The key contract is that a PR run has two audiences. The framework needs internal evidence so later phases can verify what happened, while the client/operator needs a clean hard-deliverable folder. Mixing those audiences is how root output folders become unusable. I would treat `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` as the run pack and `seo/deliverables/pr/` as the client-facing shelf.

The run pack should be verbose. It should include the prompt snapshot, business-context provenance, selected-angle approval, research bundle, research QA report, final markdown sources, PDF render notes, and browser references. This is not clutter; it is the evidence chain. If a journalist later questions a statistic or the operator wants a second article from the same campaign, the run pack should answer "where did this come from?" without reopening the ChatGPT conversation.

The hard deliverable folder should be sparse. For this blueprint version, it should contain only the press release PDF, press release markdown source, research article markdown, and journalist pitch markdown. Browser logs, source ledgers, scratch research, screenshots, and internal QA notes should not land there. That folder is the place a human can inspect and send files from without worrying about internal framework debris.

The press release markdown source deserves special treatment. The user named three deliverables, but the PDF is derived from markdown. If we do not keep the markdown, every PDF correction becomes a manual or lossy operation. I would classify the markdown as a source companion for the press release deliverable rather than a separate fourth deliverable. That gives reproducibility without changing the user's promised output set.

The artifact contract must avoid a universal calculation schema. The stable shape is not "all campaigns have score columns A through D." The stable shape is "each campaign has a declared method, source ledger, findings, limitations, and research QA status." That lets an index campaign, a trend campaign, a risk map, or a survey synthesis all use the same workflow without lying about having the same math.

The PDF styling gate should be explicit because it is a real operator decision. If a global shared design system exists, use it. If it does not, the phase halts and asks whether to create one through the mini-blueprint or derive styling from the client's website logo/colors. Silent fallback styling would make the artifact look arbitrary and would violate the user's requested halt behavior.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
