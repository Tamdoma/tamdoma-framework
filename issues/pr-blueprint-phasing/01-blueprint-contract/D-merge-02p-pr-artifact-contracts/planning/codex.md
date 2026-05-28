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

Claude's position improves the plan in several concrete places, and I would carry most of it into synthesis.

First, Claude is right that the current `## Doc/Code Tensions` entry overstates the problem. The framework docs already split mutable runtime state under `.spec/workspaces/<name>/` from real workspace artifacts under the root workspace folder, and the live SEO `backlink-portfolio-audit` blueprint uses `planning_root: .spec/workspaces/seo/` with `artifact_root: seo/` (`.claude/docs/architecture.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`). The plan should record this as live precedent, not as an operator-forced exception.

Second, Claude is right that the Scope section mixes this leaf with sibling leaves. The blueprint manifest path belongs to leaf `01p-pr-blueprint-manifest`, and press-release styling halt mechanics belong to leaf `08p-pr-press-release`. I would not delete artifact-contract placement entirely, though. The `meta-create-blueprint` contract says blueprint manifests stay as single markdown files under `.claude/workspaces/<package>/blueprints/`, while co-located schemas, templates, examples, contracts, and READMEs live in a sibling umbrella folder at `.claude/workspaces/<package>/<blueprint-name>/` (`.claude/skills/meta-create-blueprint/SKILL.md`). So this leaf should depend on leaf 01 for the blueprint slug, then own artifact contract files under that umbrella, not define the manifest itself.

Third, I accept Claude's hard-output filename correction. A shared `seo/deliverables/pr/` folder needs `{client}-` on the research article and journalist pitch too, otherwise two same-day clients can overwrite each other. I also accept labeling the press-release markdown as a render source plus archival copy so the "no scratch in hard outputs" check does not accidentally reject the intentional source sibling.

Fourth, I mostly accept Claude's runtime path correction. My initial `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` path matched the framework's deliverable placement language, but Claude's proposed `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` is cleaner for this issue because the operator's hard folder also uses `deliverables/pr/`. Using different path vocabulary reduces the exact runtime-vs-hard confusion this leaf exists to prevent. The synthesis should choose one canonical runtime path and remove the plan's current `<run-id>` versus `<client-slug>/<run-id>` inconsistency.

I would keep one boundary tighter than Claude's wording: this leaf should require a placeholder scan contract, but it should not choose the exact implementation owner. The repo has multiple relevant surfaces: hook placeholder validation, the shared `detection/placeholder-scanning` subroutine, markdown-leak gates, and backlink source-citation validation (`.claude/docs/reference-index.md`). Leaf 03 can decide the skill contract or verifier reuse lane. This leaf should only require that hard deliverables cannot be written until unresolved placeholders are rejected.

Net: Claude's path, filename, and scope corrections should become the synthesized plan. My original two-layer direction still stands, but it should be rewritten with the live SEO precedent, client-prefixed hard filenames, a single client-keyed runtime path, and a narrower artifact-contract ownership boundary.

### Rebuttal Of Rebuttal

Claude's rebuttal resolves most of the remaining dispute. I agree with the three-way ownership split it now states: leaf 01 owns the single blueprint manifest under `.claude/workspaces/seo/blueprints/`, this leaf owns the sibling umbrella artifact-contract contents under `.claude/workspaces/seo/data-led-pr-campaign/`, and leaf 08 owns press-release production behavior. That split fits the framework's engine/runtime/output model and keeps this leaf's acceptance surface focused on artifact contracts rather than phase execution (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

I also agree that the hard filenames must all be client-prefixed. Claude is right to call this a concrete overwrite risk, and the synthesis should make the hard output set four physical files: press-release PDF, press-release markdown render source, research article markdown, and journalist pitch markdown, all beginning with `{client}-`.

On the runtime path, Claude's downgrade is the important correction. `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` is valid framework vocabulary because workspace deliverables do live under `.spec/workspaces/<name>/deliverables/` (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`). I still slightly prefer `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` for readability, but this should be treated as a synthesis choice, not a blocking correctness issue. The non-negotiable part is the client-key plus run-id shape.

On placeholder scanning, I accept the hard gate and would phrase it more broadly than either prior position: every hard deliverable, including the journalist pitch, must clear unresolved placeholder tokens before write or promotion. The source prompt explicitly names the press release and website article, while the planning brief expands the hard-deliverable family to the pitch as well; applying one hard-output gate to all three families is the safer contract. The implementation owner should remain deferred to leaf 03, but the existence of a placeholder detection layer and deterministic deliverable verification is already framework vocabulary (`.claude/docs/validation.md`, `.claude/docs/reference-index.md`).

Net after the second rebuttal: there is no material disagreement left. Synthesis should adopt the umbrella-folder ownership, client-prefixed hard filenames, a required placeholder-clear contract, DS provenance here with halt mechanics in leaf 08, and one canonical client-keyed runtime path chosen explicitly in the plan.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-05-28: Rebuttal addendum written after reading Claude's independent planning position.
- 2026-05-28: Rebuttal-of-rebuttal addendum written after reading Claude's rebuttal addendum.
