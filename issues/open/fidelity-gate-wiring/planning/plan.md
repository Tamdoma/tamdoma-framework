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

## Decision

Resolved via planning grill (two rounds). The fix:

- **Source (Fork A)**: derive each CUSTOM/HOME page's `canonical` entry from the producer-tracked mockup deliverables — `chosen_variant_path` for the homepage and per-page definitive page-mockup HTML when present. Not from a copied `mockup_path` (page-assembly has none).
- **Mechanism (Fork B)**: declare the fidelity obligation in each blueprint's `development-page-assembly` phase contract, **backed by a minimal resolver/orchestrator expansion** that builds the per-page `fidelity_sources` entries deterministically and **fails closed** — HALT when a CUSTOM/HOME page has a mockup deliverable but no `canonical` entry. (Resolver-only and runbook-prose-only were considered and rejected: prose repeats the human-skip failure mode; resolver-only drops the visible blueprint contract.)
- **Identification (Fork C)**: conditional on existence — a page gets an entry iff a mockup deliverable exists for it. Homepage qualifies today; other CUSTOM pages qualify automatically only if page-mockups mode is ever run. Template (SERVICE/LOCATION/CONDITION/DOCTOR) and SECONDARY pages never get an entry.
- **Scope (Fork D)**: all mockup-bearing blueprints — `local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page` — via the shared mechanism.
- **Precedence**: an explicit operator `user_overlay`/existing-handoff `fidelity_sources` still wins; the derivation only fills the entry when the operator did not supply one.

## Detailed Checklist

**Resolver/orchestrator expansion**
- [ ] Add a deterministic step that, for `scope: page-assembly`, builds `fidelity_sources` `canonical` entries per page from the producer-tracked mockup deliverables (`chosen_variant_path` for HOME; per-page definitive page-mockup HTML when present).
- [ ] Confirm the homepage deliverable path convention (`skill-dependencies.yaml` `chosen_variant_path`, pattern `.../design/mockups/[project]/variant-*-*.html`) and the page-mockups output convention for non-homepage pages.
- [ ] Preserve precedence: an explicit `user_overlay`/existing-handoff `fidelity_sources` wins; derive only when absent (guard against clobbering `handoff-resolver.ts` lines 229/332 behavior).
- [ ] Emit structured per-page entries `[{path, authority: "canonical", surface: "page"}]` per `handoff-schema.md` page-assembly authority convention; reject >1 canonical per surface.
- [ ] Fail closed: HALT when a CUSTOM/HOME page has a mockup deliverable but no `canonical` entry was produced.

**Blueprint phase contracts**
- [ ] Declare the fidelity obligation on `development-page-assembly` in all four mockup-bearing blueprints (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`).

**Coverage / matching**
- [ ] Ensure HOME (homepage) is covered despite `pageType: HOME` vs `CUSTOM` (Finding 5); confirm the gate prose "CUSTOM and template pages" does not exclude the homepage at runtime.
- [ ] Conditional-on-existence: pages with no mockup deliverable get no entry; template + SECONDARY never get one.

**Verification & regression**
- [ ] A HOME/CUSTOM page with a mockup logs `[FIDELITY]` gate + post-composition activity; a template/SECONDARY page does not.
- [ ] Regression: the 37/40 non-mockup path (template/SECONDARY) remains byte-unaffected.
- [ ] Add/extend resolver fixtures covering: homepage-with-mockup → entry; template/SECONDARY → no entry; mockup-present-but-entry-missing → HALT; operator overlay present → overlay preserved.

## Acceptance Criteria

- [ ] When a mockup deliverable exists for a HOME/CUSTOM page, that page's page-assembly handoff includes `fidelity_sources` with one `canonical` entry pointing to it (structured `{path, authority, surface}`).
- [ ] The Mockup Fidelity Gate fires during that page's assembly; Post-Composition Mockup Verification runs after it.
- [ ] Template (SERVICE/LOCATION/CONDITION/DOCTOR) and SECONDARY page handoffs are unaffected (no `fidelity_sources` added).
- [ ] Conditional on existence: a CUSTOM page with no mockup deliverable produces no entry and no HALT.
- [ ] Fail closed: a CUSTOM/HOME page that has a mockup deliverable but ends up with no `canonical` entry is HALTed, not silently shipped.
- [ ] An operator-supplied `fidelity_sources` (overlay/existing handoff) is preserved, not overwritten by derivation.
- [ ] The mechanism is shared across all four mockup-bearing blueprints.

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
