# Position

The planning brief is directionally correct and should proceed with a narrow shared wiring fix: make `development-page-assembly` receive canonical mockup fidelity sources deterministically, while leaving the existing page-assembly fidelity gates unchanged. The live page-assembly subroutine already runs the Mockup Fidelity Gate and Post-Composition Mockup Verification only when handoff-level `fidelity_sources` contains a `canonical` entry, so the bug is upstream handoff construction rather than gate behavior (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).

The implementation should treat `fidelity_sources` as a resolver/orchestrator-owned page-assembly context field, not as a new dev-build-astro input. The handoff schema already defines `fidelity_sources` as a contextual field and explicitly supports structured page-assembly entries shaped like `{path, authority, surface}` (`.claude/workflow/orchestrator/handoff-schema.md`). The resolver currently preserves `fidelity_sources` only from `user_overlay` or `--existing-handoff`, so there is no automatic source that can fire the gates today (`.claude/hooks/infrastructure/handoff-resolver.ts`).

I agree with the brief's locked source decision: use `chosen_variant_path` for the homepage/HOME case and use definitive page-mockup HTML from Page Mockups Mode when such deliverables exist. `chosen_variant_path` is already the producer-tracked selected mockup variant in `skill-dependencies.yaml`, and Page Mockups Mode has a separate `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/` output directory for definitive per-page mockups (`.claude/workflow/skill-dependencies.yaml`; `.claude/skills/design-create-mockup/kit/orchestration.md`; `.claude/skills/design-create-mockup/kit/quickref.md`).

The plan should explicitly carry the wiring through the bounded page-assembly path. `dev-build-astro` page-assembly scope uses batch execution for multiple pages, and `batch/page-assembly-batch` executes the page-assembly logic inline from batch assignments (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`). If the implementation only decorates the outer handoff without making the per-page canonical source visible to the batch unit that performs the inline gate, the framework can recreate the same silent omission inside the scoped execution path.

# Recommended Direction

Implement a small resolver-side derivation path for `scope: page-assembly` that runs after existing-handoff and overlay precedence have been applied. Existing or operator-supplied `fidelity_sources` should remain authoritative, matching the resolver's documented precedence model (`.claude/workflow/orchestrator/handoff-drafting.md`; `.claude/hooks/infrastructure/handoff-resolver.ts`).

The derived value should be conditional on real deliverables:

- HOME/homepage gets one `canonical` page entry when the selected `chosen_variant_path` candidate exists.
- CUSTOM pages get one `canonical` page entry only when a definitive page-mockup artifact exists for that page under the Page Mockups Mode output directory.
- Template and SECONDARY pages do not receive derived page-level canonical entries.
- Multiple canonical entries for the same page surface should halt during handoff construction, consistent with the handoff schema's page-assembly authority convention (`.claude/workflow/orchestrator/handoff-schema.md`).

Update the four mockup-bearing blueprint contract tables so the obligation is visible at the phase boundary: local-business, national-brand, ecommerce, and advertising landing page. The live blueprint phase entries currently declare `development-page-assembly` but do not declare this fidelity-source obligation; their existing contract tables already use the `handoff:fidelity_sources->approved_image_sources` pattern for render image provenance, so the new row should fit the same table vocabulary rather than inventing a parallel contract format (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

Add focused resolver tests in `test-handoff-resolver.ts`, because the resolver already has dependency-injected `fileExists` tests for canonical path behavior and overlay precedence. The minimum cases should cover homepage selected variant -> derived canonical entry, per-page mockup exists -> derived canonical entry, no mockup exists -> no entry, template/SECONDARY -> no entry, overlay/existing handoff -> preserved, and duplicate canonical candidate -> halt (`.claude/hooks/tests/test-handoff-resolver.ts`).

# Risks

The main risk is page identity. The current schema examples use `surface: "page"` without an explicit page slug, which is fine for a single-page example but ambiguous for a batched page-assembly handoff containing multiple pages (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`). The implementation plan should either add a minimal target-page discriminator to structured page entries or ensure derivation is consumed in a one-page-at-a-time/batch-assignment shape where the page identity is unambiguous.

The second risk is overclaiming page-mockups coverage. Page Mockups Mode exists and documents definitive per-page outputs, but the current website and landing-page blueprints only invoke homepage variant mockups by default (`.claude/skills/design-create-mockup/kit/quickref.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`). The implementation should remain conditional on existence and must not add page-mockups mode to blueprints in this issue.

The third risk is putting the fix only in prose. The handoff schema already says page assembly should receive canonical mockup paths, but that prose did not prevent the reported failure (`.claude/workflow/orchestrator/handoff-schema.md`). A blueprint contract row without a resolver-backed derivation still depends on a human remembering the field, so it should be treated as traceability, not the enforcement mechanism.

# Simpler Alternative

The simplest acceptable version is a resolver helper that handles only the homepage selected variant for `scope: page-assembly`, preserves overlay/existing handoff precedence, injects the HTML fidelity library, and adds blueprint contract rows for all four mockup-bearing blueprints. This would fix the known drift victim without waiting for page-mockups mode.

I would not choose that as the final plan unless implementation pressure is severe, because the brief already has a better conditional-on-existence rule and the Page Mockups Mode output convention is documented. A small generalized resolver helper can cover homepage now and future definitive page mockups without adding a new blueprint phase or changing the gates (`.claude/skills/design-create-mockup/kit/orchestration.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).

# Checklist

- [ ] Keep the page-assembly gates unchanged; verify they still key off `fidelity_sources` with `authority: "canonical"`.
- [ ] Add a narrow page-assembly fidelity-source derivation path in or immediately beside `handoff-resolver.ts`.
- [ ] Preserve existing-handoff and `user_overlay.fidelity_sources` precedence.
- [ ] Derive homepage/HOME from existing `chosen_variant_path` candidates.
- [ ] Derive CUSTOM page entries only from existing definitive page-mockup artifacts.
- [ ] Do not derive entries for template or SECONDARY pages.
- [ ] Make page identity unambiguous for batched page-assembly execution.
- [ ] Inject or preserve the HTML artifact fidelity library when derived `fidelity_sources` are present.
- [ ] Add contract rows to all four mockup-bearing blueprints using the existing Phase Contracts table vocabulary.
- [ ] Add resolver tests for positive, negative, precedence, duplicate-canonical, and batch/page-identity cases.
- [ ] Run the focused resolver test and the broader contract verification that covers blueprint phase contracts.

## Rebuttal Addendum

Claude's position lands on the same core fix I do: the gates already exist, the missing behavior is deterministic page-assembly handoff construction, and the repair should be resolver-backed derivation plus visible blueprint contract rows rather than new gate logic (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/workflow/orchestrator/handoff-schema.md`). I agree with that direction and would treat the shared parts as settled for synthesis: preserve overlay/existing-handoff precedence, derive only when a real HOME/CUSTOM mockup deliverable exists, never derive template/SECONDARY entries, and keep page-mockups mode out of scope (`.claude/workflow/orchestrator/input-resolution.md`; `.claude/skills/design-create-mockup/kit/orchestration.md`).

The main thing I would tighten before synthesis is page identity. Claude says the resolver should emit one `{path, authority: "canonical", surface: "page"}` entry per qualifying page in the batch, but the live handoff authority convention also says there is one canonical source per page surface and multiple canonical entries for the same surface are a handoff construction error (`.claude/workflow/orchestrator/handoff-schema.md`). In a multi-page `page-assembly` handoff, repeated entries with only `surface: "page"` are therefore ambiguous at best and invalid at worst. The implementation plan should require either a minimal target-page discriminator on structured page entries, or a handoff/batch shape where each batch consumer can unambiguously map the canonical source to the current page (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`).

I also agree with Claude's HOME-vs-CUSTOM warning, but would make it an acceptance requirement rather than leave it as a note. The homepage is explicitly `pageType: HOME`, while the post-composition section currently names "CUSTOM and named-template pages" even though the fidelity gate itself keys off handoff-level `fidelity_sources` (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`). Synthesis should require verification evidence that HOME with `chosen_variant_path` actually triggers both fidelity steps, or else require the smallest wording/dispatch correction needed to include HOME without changing the gate's comparison rules.

Finally, Claude's fail-closed requirement is right, but the halt point should be handoff construction, not late page assembly. The resolver already has file-existence injection and canonical-candidate ambiguity handling patterns, and the handoff docs say invalid overlay paths must be fixed rather than replaced by guesses (`.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/workflow/orchestrator/input-resolution.md`). So the fail-closed rule should be narrow: if the resolver can see a qualifying `chosen_variant_path` or definitive page-mockup artifact and the final handoff still lacks an unambiguous canonical fidelity entry for that page, halt before spawn. Do not halt merely because page-mockups mode did not run.

### Rebuttal of Rebuttal

Claude's second addendum changes my priority order in a way synthesis should adopt. I agree that deriving `fidelity_sources` onto only the outer `development-page-assembly` handoff is not enough unless the canonical source reaches the inline batch consumer that actually runs the page-assembly logic. The live batch subroutine executes page assembly inline, iterates `page_ids` from `_batch-assignments.yaml`, and its declared inputs omit `fidelity_sources`, while the gate itself fires only when handoff-level `fidelity_sources` contains a `canonical` entry (`.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`). Synthesis should therefore require two linked obligations: derive the canonical source during resolver/handoff construction, then thread or partition that value into the batch assignment or inline invocation shape so the current page can actually see it.

I also agree with Claude that page identity is not a polish item; it is part of correctness. The schema's structured example allows `{path, authority, surface}`, but the same authority section says there is one canonical source per page surface and multiple canonical entries for the same surface are a construction error (`.claude/workflow/orchestrator/handoff-schema.md`). In a multi-page batch, repeated `surface: "page"` entries without a page key are not safely consumable. The implementation plan should require a minimal page discriminator (`page_id`, route, or slug) or an equivalent batch-local shape, with schema prose, resolver tests, and batch consumption updated together.

Claude's blueprint-row endpoint correction is also right. The existing Phase Contracts rows use `handoff:fidelity_sources->approved_image_sources` for the later page-assembly-to-render verification edge, and that row should stay about render image provenance (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`). The new obligation is different: resolver/design deliverable authority must arrive at `development-page-assembly` for its own mockup gate. Reusing the Phase Contracts vocabulary is correct, but the producer endpoint must not imply that a prior runtime phase emitted a field it does not own.

Where I refine my earlier fail-closed wording: Claude is right that HOME cannot silently degrade when the selected mockup is an invariant of the active mockup-bearing flow. My earlier existence-gated rule remains correct for CUSTOM page-mockup HTML because page-mockups mode is out of scope and often absent, but it is too weak for the selected homepage/primary-page variant path. Synthesis should say: for HOME or the blueprint's primary selected-variant page, halt when the required `chosen_variant_path` cannot be resolved, cannot be mapped to the page, or cannot be threaded into the batch-visible fidelity context; for other CUSTOM pages, halt only when a definitive page-mockup artifact exists but no unambiguous canonical entry reaches that page (`.claude/workflow/skill-dependencies.yaml`; `.claude/skills/design-create-mockup/kit/quickref.md`; `.claude/skills/design-create-mockup/kit/orchestration.md`). That preserves the issue's no-page-mockups-mode constraint while closing the exact homepage drift escape hatch.

## Addendum Log

- Scaffold created during seed import.
- Codex independent planning position written from `planning/plan.md` and live grounding surfaces; peer consultant file intentionally not read in this pass.
- Codex planning rebuttal written against Claude's independent position only; Claude's rebuttal addendum intentionally not read.
- Codex second planning rebuttal written against Claude's rebuttal addendum after explicit operator request for a deeper debate.
