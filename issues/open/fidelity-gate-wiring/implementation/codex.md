# Position

Codex's implementation position is that the current `implementation/plan.md` must not be treated as executable yet: it is still the seed-import placeholder, while the planning synthesis now contains the real execution contract. The next synthesis should rewrite the implementation brief from the planning decision, then implement a narrow resolver/subroutine wiring change instead of touching the fidelity gate itself.

The defect remains upstream of the gate. Page assembly already runs the Mockup Fidelity Gate only when handoff-level `fidelity_sources` contains a `canonical` entry, and otherwise keeps the original composition; the post-composition check is also gated on handoff-level `fidelity_sources` with a `canonical` entry. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

The implementation should preserve the existing resolver precedence shape. `handoff-resolver.ts` copies existing `fidelity_sources`, then applies overlay `fidelity_sources`, so any derivation must run only after those paths have had first refusal and must not overwrite them. `.claude/hooks/infrastructure/handoff-resolver.ts`

The important implementation wrinkle is batch reachability. `page-assembly` scope local-plans through `prep/compute-batch-assignments`, `batch/page-assembly-batch`, and `finalize/page-assembly-finalize`; the batch subroutine executes page assembly logic inline, reads `page_ids` from `_batch-assignments.yaml`, and its declared inputs do not include `fidelity_sources`. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

That means I would not force the resolver to invent page identity from thin air at the initial phase handoff. The lowest-complexity path is to keep page enumeration where it already exists: let `prep/compute-batch-assignments` record enough per-page identity, pageType, and fidelity mapping in the batch assignment artifact, then have the resolver or handoff-drafting path for each `batch/page-assembly-batch` handoff filter that mapping into the handoff-level `fidelity_sources` visible to the inline page-assembly logic. The prep subroutine already collects pages and writes `_batch-assignments.yaml`, so this reuses the existing bounded-batch surface instead of adding a parallel page-discovery channel. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`; `.claude/hooks/infrastructure/handoff-resolver.ts`

# Recommended Direction

1. Rewrite `implementation/plan.md` first, because it is still placeholder text. The execution brief should inherit the planning synthesis checklist rather than adding code against an empty implementation plan.

2. Add a small typed fidelity-source model for page assembly, preferably local to the resolver/test surface unless a shared contract type is already needed by another live consumer. `HandoffObject.fidelity_sources` and `UserOverlay.fidelity_sources` are currently `unknown`, so the implementation should use a typed helper before writing derived entries rather than spread raw `unknown` shapes through the resolver. `.claude/hooks/types/contracts.ts`

3. Update `handoff-schema.md` so page-assembly structured entries include a page discriminator such as `page_id` or route. The current docs allow `{path, authority, surface}` and also say multiple canonical entries for the same surface are a construction error, which is ambiguous for multi-page batches without a per-page key. `.claude/workflow/orchestrator/handoff-schema.md`

4. Resolve source paths through the existing dependency/path style: use `chosen_variant_path` for HOME and the Page Mockups Mode output directory for definitive per-page mockups when present. `chosen_variant_path` already has a producer-tracked pattern, and Page Mockups Mode documents the separate `page-mockups` output directory. `.claude/workflow/skill-dependencies.yaml`; `.claude/skills/design-create-mockup/kit/orchestration.md`; `.claude/skills/design-create-mockup/kit/quickref.md`

5. Thread fidelity through the batch artifact and batch handoff, not only the outer phase handoff. The batch unit must see the current page's canonical entry as handoff-level `fidelity_sources` before it executes `phases/page-assembly` inline. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

6. Implement fail-closed behavior at the last construction point before a blind batch can run. HOME or the blueprint primary selected-variant page should halt when the chosen variant cannot be resolved, mapped to the page, or threaded into the batch-visible context; other CUSTOM pages should halt only when a definitive page mockup exists but cannot be mapped unambiguously. This preserves the planning decision while fitting the actual prep/batch shape. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

7. Update the four mockup-bearing blueprint Phase Contracts with a new page-assembly inbound fidelity row, keeping the existing `handoff:fidelity_sources->approved_image_sources` render-verification rows distinct. Phase Contracts are verifier-scanned cross-phase promises, and the existing blueprint rows currently cover page-assembly to render verification, not resolver/design deliverables arriving at page assembly. `.claude/docs/framework-overview.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

8. Adjust the page-assembly prose so HOME is covered for the selected homepage mockup. The file strategy table treats HOME separately from CUSTOM, while the post-composition verification prose currently names CUSTOM and named-template pages. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

# Risks

- The largest risk is implementing the planning phrase "resolver derivation" too literally by making the resolver parse page inventories before the framework has produced the batch assignment artifact. That would add a second page-discovery path beside `prep/compute-batch-assignments`, which is exactly the kind of parallel logic this issue should avoid. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- A derivation that writes only the outer `development-page-assembly` handoff can still leave the inline batch logic blind, because `batch/page-assembly-batch` executes `phases/page-assembly` inline with only `page_id`, composition, content, and components. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- A broad shared schema change could create unnecessary blast radius because the current typed contract intentionally keeps `fidelity_sources` as `unknown`. Keep the first typed narrowing close to the new derivation unless tests prove a shared type is needed. `.claude/hooks/types/contracts.ts`
- HOME can still be missed if the implementation only follows the existing post-composition wording for CUSTOM and named-template pages. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

# Simpler Alternative

The simpler but weaker alternative is to implement only the HOME `chosen_variant_path` case and defer per-page Page Mockups Mode wiring. I do not recommend that as the final issue outcome because the planning acceptance criteria explicitly cover CUSTOM pages when definitive page mockups exist. It is acceptable only as an internal first commit if the final patch still completes the CUSTOM existence-gated path before review.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution.
- [ ] Add typed page-assembly fidelity-source helpers close to `handoff-resolver.ts`.
- [ ] Preserve existing/overlay `fidelity_sources` precedence.
- [ ] Derive HOME from `chosen_variant_path`; derive other CUSTOM pages only from definitive page-mockup artifacts that actually exist.
- [ ] Add a page discriminator to page-assembly structured `fidelity_sources` docs and emitted entries.
- [ ] Extend `_batch-assignments.yaml` or the batch handoff shape so each batch can map `page_id` to the correct canonical entry.
- [ ] Ensure `batch/page-assembly-batch` passes the current page's canonical entry into inline page-assembly logic as handoff-level `fidelity_sources`.
- [ ] Add pageType-conditional halts: strict for HOME/primary selected variant, existence-gated for other CUSTOM pages.
- [ ] Update all four mockup-bearing blueprint Phase Contracts with the inbound page-assembly fidelity obligation.
- [ ] Keep existing page-assembly-to-render `approved_image_sources` rows unchanged.
- [ ] Update `handoff-schema.md`, `page-assembly.md`, `prep/compute-batch-assignments.md`, and `batch/page-assembly-batch.md` prose only where needed to match the new runtime wiring.
- [ ] Extend `test-handoff-resolver.ts` using its existing injected `fileExists` harness for overlay preservation, HOME success, HOME halt, CUSTOM mockup success, CUSTOM no-mockup no-op, duplicate canonical halt, and batch page-id filtering.
- [ ] Add or update the smallest verification fixture needed to prove a batch handoff sees the right page-specific canonical entry.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Claude's implementation position is right on the material correction: my initial phrasing put too much page-discovery responsibility on the resolver. `ResolverInput.manifest` is the skill input schema (`required`, `optional`, `variants`), not a runtime page manifest; `activeRequiredEntries` and `allManifestEntries` consume it to resolve declared input fields, not to enumerate pages or read `pageType`. `.claude/hooks/types/contracts.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`

That correction should be adopted in synthesis. The implementation plan should not say "teach the resolver to acquire page identity via `manifest`." It should say: the resolver owns only the construction-time handoff fields it can actually see, while `prep/compute-batch-assignments` owns page enumeration and the batch-visible carrier because it already collects pages and writes `_batch-assignments.yaml`. `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`

I also accept Claude's correction on fail-closed vocabulary. In `draft()`, normal input-resolution stops are represented by `AMBIGUOUS` or `MISSING` report status with `ambiguous_fields`, `missing_fields`, and `orchestrator_next_steps`; the only ordinary throw in the draft path is the output-path policy error. So HOME fail-closed at resolver construction should be a non-`RESOLVED` resolver report, not a generic thrown exception. `.claude/hooks/infrastructure/handoff-resolver.ts`

Where I would tighten Claude's recommendation is the HOME-only alternative. It is useful as an internal first slice, but it should not become the synthesized implementation plan's accepted scope unless the phase explicitly records a deferred follow-up. The planning acceptance criteria already require CUSTOM pages with definitive page-mockup artifacts to wire in and halt when a present artifact cannot reach the page. Page-mockups mode is out of scope to generate, but wiring artifacts that already exist is in scope. `issues/open/fidelity-gate-wiring/planning/plan.md`; `.claude/skills/design-create-mockup/kit/orchestration.md`

I would merge the two positions this way:

- Keep Claude's ownership split: resolver derives and reports HOME selected-variant availability; batch prep maps page-level entries because it owns `page_ids`; batch execution feeds the current page's entry into inline page assembly. `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- Keep Codex's caution against letting HOME-only become the final outcome: implement the smallest final path that covers HOME plus existence-gated CUSTOM page-mockup artifacts, without adding page-mockups generation. `issues/open/fidelity-gate-wiring/planning/plan.md`
- Treat `page_id` as the batch-local discriminator. The current handoff-schema prose supports `{path, authority, surface}` and says one canonical source per page surface, which is ambiguous for multi-page batches until a per-page key is documented. `.claude/workflow/orchestrator/handoff-schema.md`
- Update `validate-handoff-schema.ts` only if the implementation chooses to machine-validate the new structured entry shape. A targeted scan did not show an existing `fidelity_sources` shape validator, so the mandatory change is schema prose plus resolver/batch tests; a validator addition is beneficial but should be scoped to the new invariant if added. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`
- Preserve overlay/existing-handoff precedence exactly: existing `fidelity_sources` and overlay `fidelity_sources` must still win before any derivation runs. `.claude/hooks/infrastructure/handoff-resolver.ts`

So the net rebuttal is: Claude wins the placement correction and the resolver status correction; Codex's remaining contribution is to keep the synthesized scope aligned with planning acceptance, so the final plan covers both HOME and existence-gated CUSTOM artifacts rather than silently narrowing to HOME-only.

## Addendum Log

- Scaffold created during seed import.
- Codex independent implementation position written from the placeholder implementation brief plus the approved planning synthesis; Claude's implementation file was not read.
- Codex rebuttal addendum written against Claude's independent implementation position; Claude's rebuttal addendum was not read.
