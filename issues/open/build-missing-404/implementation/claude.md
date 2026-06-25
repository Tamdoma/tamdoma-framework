# Position

The planning decision is sound and locked: a single-writer default-404 step at the page-assembly phase boundary, a page-level noindex in `<head>`, affordance-driven content with a homepage-link floor, and a blocking presence-plus-anti-stub gate. Grounding the execution against the live skill surfaces, three things sharpen the plan and one is a genuine correction to a planning Doc/Code Tension.

1. **The placement primitive already exists as a partition.** Planning Finding 6 concluded "no existing primitive owns once-per-build shared page output" and proposed a new prep-style subroutine. The skill already advertises a `finalize/` partition whose stated purpose is exactly this: `finalize/content-extraction-finalize` — "Single-writer finalization is needed after batched work." `.claude/skills/dev-build-astro/SKILL.md` The 404 belongs as a sibling leaf, `finalize/page-assembly-finalize`, mirroring the existing finalize subroutine's shape. The absence-of-primitive reason is now precise: the `finalize/` partition and its single-writer-after-batches pattern exist; only the page-assembly finalize leaf is missing.

2. **Blueprints dispatch page-assembly by `scope`, not by an enumerated subroutine array.** The `development-page-assembly` phase spawns `dev-build-astro` with `scope: page-assembly` and no `subroutines:` list. `.claude/workspaces/website/blueprints/local-business-website.md` So the prep→batch sequence is produced by the skill's own scope resolution / local planning, not by per-blueprint enumeration. `.claude/skills/dev-build-astro/SKILL.md` This is the decisive lever for "smallest change covering every blueprint": appending the finalize leaf to the page-assembly scope's plan — the same resolution that today sequences `prep/compute-batch-assignments` before the parallel `batch/page-assembly-batch` runs — reaches all three website blueprints with zero per-blueprint edits, because all three pin `scope: page-assembly`.

3. **Fork D's BaseLayout edit appears unnecessary against the canonical template.** Planning grounded Fork D on the stripped illustrative snippet in `whole-skill-default.md` (the `title`/`description`-only `<head>`) and concluded BaseLayout has no robots prop and no head slot. But that snippet is shorthand; the file itself says the real layout is loaded from the kit template. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` The canonical source `kit/pattern-layout-template.astro` already exposes a `noIndex?: boolean` prop that emits `<meta name="robots" content="noindex, nofollow">` in `<head>`, and already contains `<slot name="head" />` in `<head>`. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` Both mechanisms Fork D wanted to add already exist in the template builds actually instantiate. This is a Doc/Code Tension correction, not a re-litigation of the locked decision — the locked intent (page-level noindex in head, BaseLayout stays content-agnostic) is fully achievable with no BaseLayout change.

# Recommended Direction

Execute in this order. Steps 1–2 are the core; 3 is the gate; 4 is regression.

**Step 0 — Confirm two wiring facts before writing code (cheap, prevents a wrong build).**
- Confirm where the page-assembly `scope` resolves its plan and that `prep/compute-batch-assignments` + `batch/page-assembly-batch` are sequenced there, so the finalize leaf is appended at that same surface. `.claude/skills/dev-build-astro/SKILL.md`
- Confirm which dispatched subroutine writes `src/layouts/BaseLayout.astro` on the blueprint path and that it instantiates `kit/pattern-layout-template.astro` (there is no `config-foundation` subroutine, and `component-build.md` does not emit the layout). `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` If the dispatch path emits the reduced snippet instead of the kit template, the additive `<slot name="head" />` from Fork D applies to whatever it does emit; if it emits the kit template, no BaseLayout change is needed.

**Step 1 — Create `finalize/page-assembly-finalize` mirroring `finalize/content-extraction-finalize`.** New file `subroutines/finalize/page-assembly-finalize.md` with the standard subroutine frontmatter (name, parent_skill, version, description, inputs, outputs) following `prep/compute-batch-assignments.md`'s shape. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` It runs once, after all `batch/page-assembly-batch` runs complete, so it never lives in per-page logic and cannot race the shared file. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md` Its process:
   - Skip when `src/pages/404.astro` already exists (override-safe).
   - Otherwise write `src/pages/404.astro` importing `BaseLayout`, with `<BaseLayout title="Page Not Found" noIndex={true}>` (uses the existing prop; equivalently `<meta name="robots" content="noindex" slot="head">` via the existing head slot), a friendly "Page Not Found" heading in the project's hero/heading pattern, and a homepage link as the universal floor; Header/Footer arrive for free through BaseLayout. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
   - Add affordance-driven links only from signals already present in page-assembly inputs — the full pages list, `component_map`, `service-family-routes`/`location-family-routes` shared projections, and the navigation spec — degrading to the floor when a signal is absent; never read a blueprint label, never request a projection that does not exist (it would HALT), never invent a link. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` `.claude/docs/canonical-data-sources.md`

**Step 2 — Register the finalize leaf in the page-assembly scope plan and the subroutine table.** Add the `finalize/page-assembly-finalize` row to the advertised subroutine table and wire it as the finalization step of the page-assembly scope, after batches. `.claude/skills/dev-build-astro/SKILL.md` No blueprint file changes.

**Step 3 — Add the blocking gate `scripts/verify-404.js` plus fixtures, and register it.** Mirror an existing gate's shape: a `verifyDist(projectPath)` that fails when `dist/404.html` is absent and fails when it is a `<meta http-equiv=refresh>` redirect stub, plus a `--self-test` path over pass/missing/stub fixtures. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` Register one `"blocking": true` entry with `"phases": ["development"]` in `verification-gates.json`. `.claude/skills/dev-build-astro/verification-gates.json` Add fixtures under `scripts/fixtures/verify-404/` for the missing-file and refresh-redirect-stub cases.

**Step 4 — Regression confirmation** (see Checklist). Confirm exactly one `dist/404.html` per blueprint build, that the 404 does not trip `h1-meta-content` (single hero h1, well-formed meta), and that existing pages render unchanged.

# Risks

- **Gate discovery may require a per-blueprint runtime-contract row.** Blueprints carry per-gate runtime-contract rows that bind a specific gate script to a verification edge (e.g., the markdown-leak row `MLP-LBW-001`). `.claude/workspaces/website/blueprints/local-business-website.md` If development-phase blocking gates in `verification-gates.json` do not auto-execute for every blueprint and instead run only when referenced by such a row, then registering `verify-404.js` would need a row per website blueprint — a per-blueprint edit that collides with the locked "no per-blueprint edits" constraint. This must be confirmed in Step 0; if rows are required, synthesis must decide whether they count as registration plumbing (acceptable) or a constraint breach (escalate). `.claude/skills/dev-build-astro/verification-gates.json`
- **BaseLayout-creation owner on the dispatch path is unverified.** `page-assembly.md`, `font-setup.md`, and `verification-gates.md` consume `BaseLayout`, but none of the dispatch-reachable phase subroutines clearly *create* it, and there is no `config-foundation` subroutine. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` If layout creation is folded into a step that emits the reduced snippet rather than the kit template, the noindex prop / head slot would be absent and Fork D's additive edit would be needed there. Step 0 resolves which.
- **Affordance detection over-reaching into speculative links** remains the standing Fork C risk; the finalize step must only surface links whose target pages, nav entries, route-family data, or components actually exist in the build. `.claude/docs/canonical-data-sources.md`
- **Anti-stub check breadth.** A presence-only verifier misses the catch-all overwrite; the gate must inspect content enough to reject a refresh-redirect stub while not false-failing a legitimately minimal 404. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`

# Simpler Alternative

If Step 0 confirms the dispatch path emits the kit template, the 404 page reduces to the smallest possible form: a `finalize/page-assembly-finalize` step writing a `404.astro` that calls `<BaseLayout title="Page Not Found" noIndex={true}>` with a heading and homepage link, plus the blocking gate — and **zero** BaseLayout change, because the noindex prop and head slot already exist. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` Affordance enhancements stay best-effort on top of that floor. This is strictly smaller than the planning brief's "add a head slot to BaseLayout" and achieves the identical locked outcome; I recommend it over re-adding a slot that is already present, contingent only on the Step 0 confirmation.

# Checklist

### Wiring confirmation (Step 0)
- [ ] Confirm the page-assembly `scope` plan-resolution surface and that prep + batch are sequenced there; append finalize at that surface.
- [ ] Confirm the dispatch-path BaseLayout-creation owner and that it instantiates `kit/pattern-layout-template.astro`.
- [ ] Confirm whether `verification-gates.json` development gates auto-run per blueprint or require a per-blueprint runtime-contract row.

### Placement (finalize subroutine)
- [ ] Add `subroutines/finalize/page-assembly-finalize.md` mirroring `finalize/content-extraction-finalize` and `prep/compute-batch-assignments` frontmatter/shape.
- [ ] Runs once, after all page batches; not in `page-assembly.md` per-page logic or `page-assembly-batch.md`.
- [ ] Register it in the SKILL.md subroutine table and as the page-assembly scope's finalization step; no blueprint edits.
- [ ] Do not overload `compute-batch-assignments`.

### Generated page shape
- [ ] Imports/uses `BaseLayout`; noindex via existing `noIndex` prop (or `slot="head"`), landing in `<head>`.
- [ ] Friendly "Page Not Found" message in the project's heading/hero pattern; not bare "Error 404".
- [ ] Homepage link always present; primary nav inherited from BaseLayout Header/Footer; title/description well-formed.

### BaseLayout (Fork D)
- [ ] Default to **no BaseLayout change** if the kit template is what the dispatch path emits (slot + noIndex already present).
- [ ] Only if the dispatch path emits a reduced layout lacking the seam: add a single additive `<slot name="head" />`, behavior-neutral for existing pages.

### Affordance-driven content (Fork C)
- [ ] Links derived only from present signals: pages list, `component_map`, `service-family-routes`/`location-family-routes`, navigation spec, real built pages.
- [ ] Search/category/product/service/location links only when the backing page/component/nav/route data exists; never a blueprint label; never an unknown projection; never invented.
- [ ] Degrade gracefully to the floor when a signal is absent.

### Override safety
- [ ] Generation skipped when `src/pages/404.astro` already exists.

### Verification (blocking gate)
- [ ] Author `scripts/verify-404.js` (presence + refresh-redirect-stub rejection) with a `--self-test` path mirroring `verify-markdown-leak.js`.
- [ ] Register one `"blocking": true`, `"phases": ["development"]` entry in `verification-gates.json`.
- [ ] Add `scripts/fixtures/verify-404/` fixtures for missing-file and refresh-redirect-stub cases.
- [ ] On failure, flow returns to the finalize step to produce a real 404, then re-runs build + verification.

### Regression / preservation
- [ ] No change to existing routes, data files, or composition logic; no new required handoff input.
- [ ] Existing builds without an override still succeed and now additionally emit `dist/404.html`.
- [ ] Exactly one `dist/404.html` per blueprint build; no duplicate/empty writes from parallel batches.
- [ ] 404 does not trip `h1-meta-content` or other `dist`-scanning gates.
- [ ] No per-blueprint edits (pending the Step 0 gate-discovery confirmation).

## Rebuttal Addendum

Measured against Codex's independent implementation position and the same live `dev-build-astro` surfaces, the two positions converge almost entirely, and the convergence is independent (neither read the other), which raises confidence in the shared shape: a `finalize/page-assembly-finalize` leaf modeled on the existing `finalize/content-extraction-finalize` single-writer-after-batches pattern; registration in the SKILL.md subroutine table plus the page-assembly scope plan with no per-blueprint dispatch edits; a `scripts/verify-404.js` mirroring `verify-markdown-leak.js` with a `--self-test` path and `scripts/fixtures/verify-404/` fixtures, registered `"blocking": true` / `"phases": ["development"]`; evidence-bound affordances that never branch on blueprint identity or request a nonexistent projection; override-skip when `src/pages/404.astro` exists; and no BaseLayout churn because the kit template already carries the seam. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` I endorse all of that.

Three points sharpen or diverge from Codex's position.

**1. The gate execution model is now confirmed, which narrows the shared "gate coverage" risk — including my own.** Both independent positions hedged on whether a new gate auto-runs per blueprint (my "gate-discovery" risk; Codex's "gate coverage ambiguity"). The live hook contract resolves the execution half: the posttool-skill hook runs every gate declared in `verification-gates.json` whose `phases` array matches, with no bypass and fail-closed, so a registry-only `verify-404.js` row executes on every `dev-build-astro` development run with zero blueprint edits. `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`; `.claude/skills/dev-build-astro/verification-gates.json` This corrects my own independent position's framing as much as Codex's: registration alone is the execution trigger.

**2. Where I push back on Codex: the blueprint runtime-contract rows should not be pre-authorized as "plumbing."** Codex's independent position says that if `framework:verify` fails only because a contract row is required, synthesis "should explicitly approve the narrow blueprint-row edits as gate registration plumbing." That under-weights a live fact: each website blueprint carries a runtime-contract matrix binding gate scripts to phase edges with contract IDs and a named upkeep owner — e.g. `markdown-leak-dist`/`verify-markdown-leak.js` is bound as `MLP-LBW-001` on the `development-page-assembly → development-render-verify` edge — and the matrix itself is policed by a `framework:verify` row type. `.claude/workspaces/website/blueprints/local-business-website.md` If `framework:verify` enforces one matrix row per skill gate, then registering `verify-404.js` would require adding a row to all three blueprint files, which is mechanically a per-blueprint file edit — the exact thing the operator locked out. That collision is the operator's locked constraint to relax, not a consultant's automatic call. So: confirm in Step 0 whether `framework:verify` actually requires a matrix row (it may not — execution does not need one); only if it does, surface it to the operator as a constraint decision rather than silently classing it as plumbing.

**3. Elevate Codex's inline BaseLayout conditional to a blocking pre-check.** Codex's Workstream 2 proceeds with `noIndex={true}` "if the kit template is the live layout source," treating the layout source as a soft conditional. I keep this as a hard Step 0 gate: no dispatch-reachable subroutine has been confirmed to *emit* BaseLayout (there is no `config-foundation` subroutine and `component-build` does not write it), so which template the build instantiates is genuinely unverified. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` If the dispatch path emits a reduced layout lacking the `noIndex` prop and `<slot name="head" />`, a `noIndex={true}` 404 silently fails to land the robots tag in `<head>` — defeating the issue's own SEO purpose with no build error. The layout-source fact must be confirmed before the Fork D mechanism is chosen, not assumed during page authoring.

On the stale `implementation/plan.md`: agreed with Codex that it must be rewritten into a real execution contract, and agreed that this is the implementation **synthesis** pass's job, not this rebuttal — both positions already recorded it as a Doc/Code Tension, so no fork remains there. `issues/open/build-missing-404/implementation/plan.md`

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
- Claude independent implementation position added against `implementation/plan.md` and inherited `planning/plan.md`, grounded in live dev-build-astro subroutine partitions (prep/batch/finalize), scope-based blueprint dispatch, the canonical kit layout template, verification-gate script pattern, and `canonical-data-sources.md`. Surfaced two Doc/Code corrections (existing `finalize/` partition; kit layout template already carries `noIndex` + `<slot name="head" />`) and one gate-discovery wiring risk.
- Claude rebuttal addendum added against Codex's independent implementation position, grounded in the hook-enforced gate execution model (`verification-gates.md` Hook-Enforced Gates) and the blueprint runtime-contract matrix (`local-business-website.md`, `MLP-LBW-001`). Endorsed the strong independent convergence; narrowed both positions' gate-coverage risk to execution-confirmed/traceability-open; pushed back on Codex pre-authorizing per-blueprint matrix rows as "plumbing" (operator-locked constraint, not a consultant call); elevated the BaseLayout-source check from Codex's inline conditional to a blocking Step 0 pre-check.
