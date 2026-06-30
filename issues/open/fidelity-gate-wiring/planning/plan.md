# Planning Brief — fidelity-gate-wiring

Seed: `issues/open/P-draft-fidelity-gate-wiring.md`

## User Intent Snapshot

- **Requested change**: Make the page-assembly Mockup Fidelity Gate and Post-Composition Mockup Verification actually fire for CUSTOM pages when a client-approved mockup is the canonical content authority, instead of silently never running.
- **Outcome sought**: When a canonical mockup exists for a CUSTOM page (e.g. the homepage), the page-assembly handoff carries `fidelity_sources` with a `canonical` entry, so the existing gates run and catch CTA/heading/paragraph/section drift automatically.
- **Why this matters now**: A real 40-page build shipped a drifted homepage (wrong CTA text, dropped paragraphs, missing headings, extra sections). 37/40 pages were correct; the 3 wrong ones were exactly the pages where a mockup — not the writer deliverable — was the real source of truth. The verification that would have caught it was never activated.
- **Constraints and exclusions**: Do not modify the gate behavior itself (it works when activated). Do not change the content-extraction authority model. Do not fix the consumer project's 3 drifted pages (app-local). Do not add page-mockups mode to the blueprints (separate issue). This is a framework wiring fix only.
- **Decision trigger**: RESOLVED via planning grill. (a) Source = `chosen_variant_path` (homepage) plus per-page definitive page-mockup HTML when present; (b) Mechanism = blueprint `development-page-assembly` phase contract declaring the obligation, backed by a minimal fail-closed resolver expansion that builds the per-page entries; (c) Identification = conditional on existence — a CUSTOM/HOME page gets a `canonical` entry iff a mockup deliverable exists for it.

## Scope

- Orchestrator/handoff-assembly path that produces the `development-page-assembly` handoff for `dev-build-astro` (scope `page-assembly`).
- The mechanism that decides and populates the page-assembly handoff's `fidelity_sources` `canonical` entry.
- Surfaces potentially in scope depending on the chosen mechanism: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/workspaces/website/blueprints/local-business-website.md` (and sibling blueprints) page-assembly phase contract, `.claude/workflow/orchestrator/handoff-schema.md` (HTML Artifact Fidelity table) and `handoff-drafting.md` / `input-resolution.md`.

## Non-Goals

- No change to the Mockup Fidelity Gate or Post-Composition Mockup Verification logic in `page-assembly.md`.
- No change to the content-extraction Step 1 authority model.
- No fix to the 3 drifted consumer-project pages.
- No new verification mechanism — the gates already exist and are well specified.
- **Does not add page-mockups mode to any blueprint.** Generating per-page definitive mockups for non-homepage CUSTOM pages is a separate pipeline change; this issue only wires whatever mockup deliverables exist into the page-assembly handoff.

## Deliverables

- A deterministic wiring path so that a CUSTOM page with a canonical mockup yields a page-assembly handoff with `fidelity_sources: [{path, authority: "canonical", surface: "page"}]`.
- Updated documentation/blueprint/resolver surface(s) consistent with whichever mechanism is chosen.
- Acceptance evidence that the gate fires for CUSTOM pages with a mockup and stays silent for template/SECONDARY pages.

## Inputs Reviewed

- Seed report: `issues/open/P-draft-fidelity-gate-wiring.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — Mockup Fidelity Gate + Post-Composition Mockup Verification, both gated on handoff-level `fidelity_sources` containing a `canonical` entry.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Step 1 authority model; `mockup_path` is an **optional skill input**, not a handoff field.
- `.claude/workflow/orchestrator/handoff-schema.md` — `fidelity_sources` field definition + "HTML Artifact Fidelity" table instructing manual population on the `composition maps + data -> page-assembly` transition.
- `.claude/workflow/orchestrator/handoff-drafting.md`, `input-resolution.md` — resolver/overlay precedence.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — only sets `fidelity_sources` from `user_overlay` or carried-forward `--existing-handoff`.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `development-page-assembly` phase contract (declares `schema_recommendations_path`, `meta_mapping_path`; does **not** declare `fidelity_sources`).

## Findings

1. **The seed's premise is half right; the load-bearing half is corrected.** `mockup_path` **is** a real handoff *input* for the upstream `dev-build-astro` phases (`content-extraction`, `mockup-analysis`, `build-verify`, `whole-skill-default`) — the orchestrator does place it in `handoff.inputs.mockup_path` there (`content-extraction.md` line 14; `SKILL.md`). The seed's "passed `mockup_path` to all content-extraction handoffs" holds. **But** the `development-page-assembly` handoff declares neither `mockup_path` nor `fidelity_sources` as inputs (`page-assembly.md` inputs = `composition_maps_path, pages, component_map, data_files_path, design_system_path`). So page-assembly has no mockup field to copy from; the wiring must **introduce** a per-page `fidelity_sources` entry, not bridge an existing page-assembly field.
2. **`fidelity_sources` is the only canonical-mockup field at the handoff layer, and it is populated only by hand today.** `handoff-resolver.ts` sets `fidelity_sources` solely from `user_overlay` (line 229) or carried-forward `--existing-handoff` (line 332). There is no automatic derivation rule.
3. **Population for page-assembly is currently un-enforced prose.** Only the "HTML Artifact Fidelity" table in `handoff-schema.md` plus the page-assembly authority convention instruct the orchestrator to set it; the blueprint `development-page-assembly` phase declares no `fidelity_sources`, and nothing fails closed when it is omitted — which is exactly why every page-assembly handoff in the reported build lacked it.
4. **The canonical mockup deliverable already has a producer-tracked identity.** `chosen_variant_path` (`skill-dependencies.yaml` line 37; producer `design-create-mockup`; pattern `.../design/mockups/[project]/variant-*-*.html`) is the client-chosen homepage mockup. `design-create-mockup` also has a **page-mockups mode** (`whole-skill-page-mockups`) that can emit per-page definitive mockup HTML — but no blueprint currently invokes it, so on disk today only the homepage has a mockup at page-assembly time.
5. **Homepage `pageType` nuance.** The homepage is `pageType: HOME` (→ `src/pages/index.astro`), a distinct strategy from `CUSTOM` in the page-assembly file-strategy table; the fidelity-gate prose says "CUSTOM and template pages." The wiring must ensure the homepage is covered even though it is `HOME`, since it is the primary drift victim. Carried as a risk/open item.
6. **The true gap is "no fail-closed, deterministic source for the page-assembly `fidelity_sources` entries."** Resolved direction (see Decision below).

## Judge Synthesis

Both consultants ran independent positions, one rebuttal each, and one user-requested second-round rebuttal each. They converged completely; each explicitly recorded that no open fork remains. Synthesis confirmed every load-bearing claim against live code rather than trusting authorship. The merged plan adopts the union of both positions and resolves the one place they originally differed (fail-closed posture) into a single pageType-conditional rule.

Settled by both sides (no fork):

- The Mockup Fidelity Gate and Post-Composition Mockup Verification are correct and untouched; the defect is upstream handoff construction (`page-assembly.md`).
- No `mockup_path` field exists on the page-assembly handoff to bridge; the entry is **introduced** from the producer-tracked mockup deliverable, not copied.
- Source = `chosen_variant_path` for HOME; definitive page-mockup HTML under the Page Mockups Mode output dir when present for CUSTOM (confirmed `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/`, `design-create-mockup/kit/orchestration.md`).
- Precedence = derive-only-when-absent; operator `user_overlay`/existing-handoff `fidelity_sources` wins (`handoff-resolver.ts` lines 229/332).
- Mechanism = resolver-backed derivation for `scope: page-assembly` **plus** a visible blueprint Phase Contracts row; prose-only and resolver-only both rejected for the reasons in Decision.
- Scope = all four mockup-bearing blueprints.

Three corrections the debate added to the pre-synthesis brief, all adopted:

1. **Page identity is correctness, not polish (both sides).** The authority convention is one canonical per page surface, and repeated `surface: "page"` entries in a multi-page batch are a construction error (`handoff-schema.md`). Structured entries need a minimal per-page discriminator (`page_id`/route/slug); schema prose, resolver tests, and batch consumption move together.
2. **Batch threading is where the drift actually escaped (both sides).** `development-page-assembly` is `parallelizable: true` and dispatched to `batch/page-assembly-batch`, which runs the gate **inline** and whose declared inputs omit `fidelity_sources` (`batch/page-assembly-batch.md`). Deriving onto only the outer handoff leaves the inline gate blind. The derived per-page entry must reach the batch-assignment / inline-invocation shape, not just the phase handoff.
3. **Blueprint-row endpoint correction (both sides).** The existing `handoff:fidelity_sources->approved_image_sources` row is the page-assembly→render-verify image-provenance edge and stays that. The new obligation is `fidelity_sources` arriving **at** page-assembly for its own gate, produced by the resolver/design deliverable — reuse the table vocabulary, but do not imply a prior runtime phase emits it.

The one fork they originally split on — fail-closed posture — resolved cleanly (see Fork 1 in the synthesis walkthrough). Claude argued HOME must HALT (the homepage mockup is an invariant of the always-run homepage-variants flow); Codex argued existence-gating (no mockup, no entry, no halt). Both are right about different pages, so the merged rule is pageType-conditional, and the halt moves to **handoff construction (resolver, pre-spawn)** — Codex's fail-fast chokepoint, which Claude conceded subsumes the batch-threading gap (a resolver that refuses to emit a blind handoff means the inline gate can never run unguarded). Claude's grounded contribution makes it buildable: `ResolverInput` today has no page list and no `pageType` (confirmed `handoff-resolver.ts` lines 40-58), so the per-page discriminator and the construction-time halt are **one** shared dependency — the resolver must first acquire per-page identity + pageType (most plausibly via its `manifest` input) before either can exist.

## Decision

Resolved via planning grill (two rounds) and dual-consultant synthesis (independent + rebuttal + user-requested deeper round, both sides). The fix:

- **Source (Fork A)**: derive each CUSTOM/HOME page's `canonical` entry from the producer-tracked mockup deliverables — `chosen_variant_path` for the homepage and per-page definitive page-mockup HTML (Page Mockups Mode output dir) when present. Not from a copied `mockup_path` (page-assembly has none).
- **Mechanism (Fork B)**: declare the fidelity obligation in each blueprint's `development-page-assembly` phase contract (reusing the existing Phase Contracts table vocabulary, with the producer endpoint = resolver/design deliverable, **not** the existing `approved_image_sources` render row), **backed by a resolver derivation for `scope: page-assembly`** that runs after existing-handoff and overlay precedence, builds the per-page `fidelity_sources` entries deterministically, and **fails closed at handoff construction**. (Resolver-only and runbook-prose-only were considered and rejected: prose repeats the human-skip failure mode that caused this issue; resolver-only drops the visible blueprint contract.)
- **Identification (Fork C)**: conditional on existence — a page gets an entry iff a mockup deliverable exists for it. Homepage qualifies today; other CUSTOM pages qualify automatically only if page-mockups mode is ever run. Template (SERVICE/LOCATION/CONDITION/DOCTOR) and SECONDARY pages never get an entry.
- **Page identity (Fork E, added in debate)**: each structured entry carries a minimal per-page discriminator (`page_id`/route/slug) so it is unambiguous in a multi-page batch; `>1` canonical per page surface HALTs.
- **Batch reachability (Fork F, added in debate)**: the derived per-page entry must be threaded/partitioned into the batch-assignment or inline-invocation shape so the inline `batch/page-assembly-batch` unit that runs the gate can see the current page's canonical entry — not only the outer handoff.
- **Fail-closed posture (Fork G, resolved in debate)**: the halt fires at handoff construction (resolver, pre-spawn), pageType-conditional:
  - **HOME / blueprint primary selected-variant page**: HALT when `chosen_variant_path` cannot be resolved, cannot be mapped to the page, or cannot be threaded into the batch-visible fidelity context. (The selected homepage mockup is an invariant of the active mockup-bearing flow, so its absence is a violation, not a normal state.)
  - **Other CUSTOM pages**: HALT only when a definitive page-mockup artifact exists but no unambiguous canonical entry reaches that page. **Do not halt merely because page-mockups mode did not run.**
- **Resolver input dependency (gating prerequisite)**: `ResolverInput` carries no page list and no `pageType` today (`handoff-resolver.ts` lines 40-58), and `fidelity_sources` is set only from overlay/existing-handoff (lines 229/332). Implementation must first wire per-page identity + `pageType` into the resolver's page-assembly derivation (most plausibly via the `manifest` input); the discriminator (Fork E) and the construction-time halt (Fork G) both depend on this single addition.
- **Scope (Fork D)**: all mockup-bearing blueprints — `local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page` — via the shared mechanism.
- **Precedence**: an explicit operator `user_overlay`/existing-handoff `fidelity_sources` still wins; the derivation only fills the entry when the operator did not supply one.

## Detailed Checklist

**Resolver input prerequisite (do first — Fork E + Fork G depend on it)**
- [ ] Wire per-page identity + `pageType` into the resolver's page-assembly construction path; `ResolverInput` carries neither today (`handoff-resolver.ts` lines 40-58). Source it most plausibly from the existing `manifest` input rather than adding a parallel input channel.
- [ ] Confirm the resolver can enumerate the pages in a `scope: page-assembly` batch and read each page's `pageType` (HOME vs CUSTOM vs template/SECONDARY) at construction time.

**Resolver/orchestrator derivation**
- [ ] Add a deterministic step that, for `scope: page-assembly`, runs **after** existing-handoff and overlay precedence and builds `fidelity_sources` `canonical` entries per page from the producer-tracked mockup deliverables (`chosen_variant_path` for HOME; definitive page-mockup HTML under `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/` when present).
- [ ] Confirm the homepage deliverable path convention (`skill-dependencies.yaml` `chosen_variant_path`, pattern `.../design/mockups/[project]/variant-*-*.html`) and the page-mockups output convention for non-homepage pages; existence-gate each branch on actual `fileExists` (the resolver already injects `fileExists`, `handoff-resolver.ts` line 56) to avoid false HALTs on assumed paths.
- [ ] Preserve precedence: an explicit `user_overlay`/existing-handoff `fidelity_sources` wins; derive only when absent (guard against clobbering `handoff-resolver.ts` lines 229/332 behavior).
- [ ] Emit structured per-page entries carrying a minimal page discriminator (`page_id`/route/slug) plus `{path, authority: "canonical", surface: "page"}` per `handoff-schema.md` page-assembly authority convention; reject >1 canonical per page surface (HALT, do not silently pick).

**Page-identity schema (Fork E)**
- [ ] Add the per-page discriminator to the structured `fidelity_sources` entry shape in `handoff-schema.md` page-assembly authority prose, so the entry is unambiguous in a multi-page batch.

**Batch reachability (Fork F)**
- [ ] Thread/partition each derived per-page `canonical` entry into the batch-assignment (`_batch-assignments.yaml`) or inline-invocation shape so `batch/page-assembly-batch` can map the current `page_id` to its canonical entry; the batch unit runs the gate inline and its declared inputs omit `fidelity_sources` today (`batch/page-assembly-batch.md`).

**Fail-closed halt at construction (Fork G)**
- [ ] HOME / blueprint primary selected-variant page: HALT at handoff construction when `chosen_variant_path` cannot be resolved, cannot be mapped to the page, or cannot be threaded into the batch-visible fidelity context.
- [ ] Other CUSTOM pages: HALT only when a definitive page-mockup artifact exists but no unambiguous canonical entry reaches that page; do not halt merely because page-mockups mode did not run.

**Blueprint phase contracts**
- [ ] Declare the fidelity obligation on `development-page-assembly` in all four mockup-bearing blueprints (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`), reusing the existing Phase Contracts table vocabulary with producer endpoint = resolver/design deliverable (keep the existing `handoff:fidelity_sources->approved_image_sources` render-verify row distinct and unchanged).

**Coverage / matching**
- [ ] Ensure HOME (homepage) is covered despite `pageType: HOME` vs `CUSTOM` (Finding 5); confirm the gate prose "CUSTOM and template pages" does not exclude the homepage at runtime.
- [ ] Conditional-on-existence: pages with no mockup deliverable get no entry; template + SECONDARY never get one.

**Verification & regression**
- [ ] A HOME/CUSTOM page with a mockup logs `[FIDELITY]` gate + post-composition activity, with the entry visible to the inline batch unit; a template/SECONDARY page does not.
- [ ] Regression: the 37/40 non-mockup path (template/SECONDARY) remains byte-unaffected.
- [ ] Extend `test-handoff-resolver.ts` (reuse the existing injected `fileExists`/`existsFromSet` harness) covering: homepage-with-variant → entry; per-page mockup exists → entry; no mockup → no entry; template/SECONDARY → no entry; HOME-missing-variant → HALT; mockup-present-but-no-entry-reaches-page → HALT; duplicate canonical per surface → HALT; operator overlay present → overlay preserved; batch/page-identity → entry maps to the correct `page_id`.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Acceptance Criteria

- [ ] When a mockup deliverable exists for a HOME/CUSTOM page, that page's page-assembly handoff includes `fidelity_sources` with one `canonical` entry pointing to it (structured `{path, authority, surface}` plus a per-page discriminator), and that entry is reachable by the inline batch unit that runs the gate.
- [ ] The Mockup Fidelity Gate fires during that page's assembly; Post-Composition Mockup Verification runs after it.
- [ ] Template (SERVICE/LOCATION/CONDITION/DOCTOR) and SECONDARY page handoffs are unaffected (no `fidelity_sources` added).
- [ ] Conditional on existence: a CUSTOM page with no mockup deliverable produces no entry and no HALT.
- [ ] Fail closed at construction, pageType-conditional: a HOME / primary selected-variant page that reaches page-assembly without its `chosen_variant_path` resolved, mapped, and threaded into the batch-visible fidelity context is HALTed before spawn; a CUSTOM page is HALTed only when a definitive page-mockup artifact exists but no unambiguous canonical entry reaches it.
- [ ] Page identity is unambiguous: each structured entry maps to exactly one page in a multi-page batch; >1 canonical per page surface HALTs.
- [ ] An operator-supplied `fidelity_sources` (overlay/existing handoff) is preserved, not overwritten by derivation.
- [ ] The mechanism is shared across all four mockup-bearing blueprints; the existing `approved_image_sources` render-verify row is unchanged.

## Done Means

The orchestrator deterministically attaches the canonical mockup to CUSTOM page-assembly handoffs so the existing fidelity gates run, template/SECONDARY pages stay untouched, and the omission that caused the homepage drift can no longer happen silently.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/handoff-drafting.md`
- `.claude/workflow/orchestrator/input-resolution.md`
- `.claude/hooks/infrastructure/handoff-resolver.ts`
- `.claude/hooks/tests/test-handoff-resolver.ts`
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- `.claude/skills/design-create-mockup/kit/orchestration.md`
- `.claude/workflow/skill-dependencies.yaml`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

1. **`mockup_path` vs `fidelity_sources` — seed premise partially diverges; reconciled.** Seed (`P-draft-fidelity-gate-wiring.md`) asserts the orchestrator copies `mockup_path` into every handoff and the fix bridges it to `fidelity_sources`. Live (reconciled with operator): `mockup_path` **is** a legitimate handoff *input* for the upstream `dev-build-astro` phases (`content-extraction.md` line 14, `SKILL.md` lines 22/75), so it does ride on those handoffs — but it is **not** a `handoff-v1` top-level field, is **not** a declared input of `scope: page-assembly`, and is not in `skill-dependencies.yaml` `input_producers`. So page-assembly carries no `mockup_path` to bridge from. The real source is the producer-tracked mockup *deliverable* (`chosen_variant_path`, `skill-dependencies.yaml` line 37; plus page-mockups-mode HTML), wired into the page-assembly `fidelity_sources` entry. (diverged → reconciled)
2. **"Already wired, just one field missing" vs "no automated population exists."** Seed implies the wiring exists and one derivation step is missing. Live: `handoff-resolver.ts` sets `fidelity_sources` only from `user_overlay` (line 229) or carried-forward `--existing-handoff` (line 332); the blueprint page-assembly phase declares no `fidelity_sources`; population relies on un-enforced prose in `handoff-schema.md`'s HTML Artifact Fidelity table. There is no automatic derivation to "complete." (diverged)
3. **Authority-model declaration is non-propagating (consistent with seed's Doc/Code Tension).** `content-extraction.md` Step 1 (lines 92–93) makes the mockup canonical for extraction, but emits no downstream artifact that page-assembly consumes; page-assembly gates on `fidelity_sources` independently. Seed already recorded this; confirmed against live surfaces. (confirmed)

## Addendum Log

- Imported from seed `issues/open/P-draft-fidelity-gate-wiring.md`; planning grill pass run against the sharpened brief. Grounding diverged from the seed's `mockup_path`→handoff premise; recorded in Doc/Code Tensions.
- Grill round 1: operator set owning layer = blueprint phase contract, matching = any client-iterated CUSTOM page, blueprint scope = all mockup-bearing; pushed back on the `mockup_path` premise.
- Grill round 2: reconciled premise (`mockup_path` is a real upstream handoff input, not on page-assembly); locked source = `chosen_variant_path` + per-page mockups, reach = conditional on existence (page-mockups mode out of scope), mechanism = blueprint contract + minimal fail-closed resolver expansion.
- Planning synthesis: merged both independent positions, both rebuttals, and both user-requested second-round rebuttals. Both sides converged (no open fork). Added Judge Synthesis; added Forks E (page-identity discriminator), F (batch reachability), G (construction-time pageType-conditional halt); recorded the resolver page/`pageType` input as the shared gating prerequisite (`handoff-resolver.ts` lines 40-58). Confirmed page-mockups output dir and the `fileExists`-injected resolver test harness against live code. State stays `P-synth` pending operator approval to begin implementation planning.
