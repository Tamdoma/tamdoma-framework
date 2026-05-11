# Position

The framework already states the dependency contract explicitly. `libraries/tailwind-integration.md:610-613` says: *"When the component map includes `contentArea.proseClasses`, the typography plugin MUST be installed and registered — the architecture verifier checks that map-specified prose classes appear on content containers, but those classes produce no styling without the plugin."* (`.claude/skills/dev-build-astro/libraries/tailwind-integration.md`). That paragraph is the framework's own confession that the contract exists, the verifier knows half of it (class-presence), and the other half (plugin-installed-and-registered) sits unowned. The issue is therefore not a missing-contract problem — it is an unowned-contract problem. The fix lands in the same two skills the contract already names: `dev-build-astro` must own install + registration, and `test-verify` must own the CSS-output-coverage gate.

Two structural facts pin the recommendation:

1. **Build skill ownership today is empty.** None of the 17 subroutines in `dev-build-astro/SKILL.md` claims "plugin-dependent utility classes have their plugin installed and registered" in the universal-rules table. The closest neighbours are `phases/component-build` (writes components), `phases/verification-gates` (architecture checks), and `phases/build-verify` (production build) (`.claude/skills/dev-build-astro/SKILL.md`).
2. **Verify skill cannot see the failure.** `verify/render-coverage` runs the build then greps built HTML for content strings, not CSS rules — so a `<div class="prose">` with no compiled `.prose` rule still passes (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`).

Resolving this through `dev-build-astro` alone is necessary but not sufficient. A build-time install closes the source for catalogued classes today, but the silent-failure mode itself — Tailwind v4 ignoring unknown utility classes without warning — survives in the framework for any class outside the catalogue. A verify-time gate that intersects template classes with compiled CSS rules is the structural mitigation called out in the seed report and is the right shape under the `test-verify` contract.

I therefore recommend **both** surfaces: deterministic install + registration in `dev-build-astro` for catalogued plugins, plus a new `verify/css-output-coverage` subroutine that runs after build and halts on catalogue-matched dead classes. One shared catalogue keeps the two surfaces consistent.

# Recommended Direction

## 1. Single canonical plugin-class catalogue

Add `.claude/skills/dev-build-astro/kit/plugin-class-catalogue.json`. Entries are deterministic, one row per plugin:

```json
{
  "@tailwindcss/typography": {
    "class_prefixes": ["prose"],
    "v4_registration": "@plugin \"@tailwindcss/typography\";",
    "v3_plugins_entry": "require('@tailwindcss/typography')"
  }
}
```

Why one catalogue, not two: both the install subroutine and the verify subroutine need exactly the same data — "which class prefix demands which plugin and where it registers". Two copies would drift. The catalogue lives under `dev-build-astro/kit/` because `dev-build-astro` is the authoring source for plugin-class authorship; `test-verify` reads it through an explicit path so the dependency stays one-way (`.claude/docs/framework-overview.md` execution hierarchy — skills read from sibling skills' published kits).

The Tamdoma scope-gate rule from `.claude/docs/llm-context.md` says skills produce exactly one class of deliverable; a catalogue is reference data, not a deliverable, so it does not require its own skill.

## 2. `dev-build-astro` ownership: extend `phases/component-build` (Fork B answer)

Plugin install + registration is logically the last step of "make this component buildable", not a separate skill phase. Extending `phases/component-build` keeps the subroutine boundary aligned with its current scope — the act of producing the component artifact — without adding a new partition. Concretely:

1. After the existing component-build steps, read the component map's plugin-class fields (`contentArea.proseClasses` today; the catalogue keys define future ones).
2. For each catalogued match: detect the project's package manager from its lockfile (`bun.lock`, `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`). Install the catalogued package if absent from `package.json` dependencies. Halt with `HALT: PLUGIN_INSTALL_FAILED: <package>` on non-zero install exit.
3. For each catalogued match: parse `src/styles/app.css`. If the catalogued `v4_registration` directive is not already present, insert it immediately after `@import "tailwindcss"`. v3 fallback: parse `tailwind.config.mjs` and append `v3_plugins_entry` to the `plugins` array. Both inserts are idempotent.
4. Update `phases/verification-gates`: add a new architecture-verifier check that refuses to advance to page assembly if any catalogued class appears in templates but its registration directive is absent from `app.css` (or `tailwind.config.mjs` in v3). This is the same kind of check that `verify-astro-architecture.js` checks 20 and 22 already implement — a known silent-bug class with a deterministic gate.

I prefer this over a brand-new `phases/plugin-install` subroutine because the new subroutine would have only one trigger condition and no fan-out of its own, which violates the scope-gate rule from `llm-context.md` ("single reason to change"). A new partition is the right move only if planning synthesis decides that install-and-register is needed in `targeted/apply-change` or in cleanup contexts independently of `phases/component-build` — that is a real Fork B follow-up question, not a foreclosed answer.

## 3. `test-verify` ownership: new `verify/css-output-coverage` subroutine

Add `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` with the standard verify-subroutine shape:

```text
Read:
- phase_handoff_path
- the built CSS output directory (dist/_astro/*.css)
- the source component template directory
- .claude/skills/dev-build-astro/kit/plugin-class-catalogue.json

Cross-reference:
1. Run the project build command declared by the phase contract (idempotent if already run by build-verify).
2. Extract the utility-class token set from component templates (.astro, .svelte) — class attribute literals plus class:list literal entries only; skip dynamic constructs.
3. Extract the rule selector set from the emitted CSS file(s) — class selectors only.
4. Compute dead_classes = template_classes - css_classes.
5. Compute catalogue_matches = dead_classes ∩ (union of catalogue class_prefixes, prefix-matched).
6. Compute residual_dead_classes = dead_classes - catalogue_matches.

PASS threshold:
- PASS only if catalogue_matches is empty.

FAIL threshold:
- FAIL with `DEAD_CATALOGUED_CLASS:<class>` for each catalogue_matches entry.

Informational:
- residual_dead_classes is reported in the log but does not flip the verdict.
```

The PASS/FAIL contract follows the existing `test-verify` return format from `SKILL.md` (`PASS\n- [citation]` or `FAIL\n- [citation]`). Catalogue-only FAILs avoid the obvious false-positive trap from `class:list` dynamic constructs and from intentionally-unused utility classes that a project might author for runtime swapping — the framework cannot statically decide their fate, but it can reliably decide the fate of catalogued plugin-dependent classes.

Update `test-verify/SKILL.md`'s subroutine table with this new entry. Update `.claude/docs/phase-lifecycle.md`'s "Common placements" list to include "after rendered page assembly when component map declares plugin-dependent classes".

## 4. Demote `libraries/tailwind-integration.md`'s "Rule:" advisory to a citation

The current "Rule:" paragraph reads as advisory prose. Replace it with: *"This rule is enforced. See `phases/component-build`'s plugin-install step and `test-verify`'s `verify/css-output-coverage` subroutine."* A library doc that documents an enforced framework contract should cite the enforcer, not lecture the author.

## 5. Reference-index alignment

`.claude/docs/reference-index.md`:

- `.claude/skills/dev-build-astro/` row: keep `naming-convention.md` related-doc, no row change required since the new subroutine lives inside the existing skill folder.
- `.claude/skills/test-verify/` row: keep current related docs; the new subroutine appears under the same folder. The new subroutine itself is not its own reference-index row per the existing pattern (subroutines are not separately indexed).
- Add the new catalogue path to the Shared section only if synthesis elects to move it to `_shared/libraries/`. Default: it stays inside `dev-build-astro/kit/` and gets no separate reference-index row.

# Risks

1. **Lockfile churn on re-runs.** If `dev-build-astro` runs again on a project that already has the plugin in `package.json`, the install step must short-circuit instead of re-issuing the install command. Mitigation: read `package.json` dependencies before invoking the package manager; install only if absent. Same for `app.css` registration — idempotent insert by exact-directive match.
2. **Package-manager selection.** Detecting from lockfile is deterministic but the catalogue must not hardcode a manager. Mitigation: the catalogue carries only the package name; the install subroutine resolves the manager from the lockfile and constructs the command.
3. **Class-extraction false negatives.** Scanning class attribute literals misses classes that arrive through `class:list` dynamic objects, `clsx`-style helpers, or generated strings. This is a real limitation of static template scanning. Mitigation: explicitly document the scan as "literal class strings only" and treat dynamic constructs as unverifiable — the catalogue is the floor, not the ceiling. The build-time install path still covers projects whose dynamic constructs route through the catalogue's class prefixes if the component map declares them.
4. **Catalogue-version policy.** Pinning plugin versions in the catalogue would couple the framework to upgrade decisions it should not own. Mitigation: the catalogue carries package names only; the install command uses the consumer project's resolver to pick a version, which lands at the latest compatible by default.
5. **v3 vs v4 detection.** v3 vs v4 registration differs (`tailwind.config.mjs` plugins array vs `@plugin` directive in CSS). Mitigation: detect from the presence of `@import "tailwindcss"` in `src/styles/app.css` for v4; fall back to `tailwind.config.mjs` for v3. `libraries/tailwind-integration.md` already documents both forms.
6. **Verifier order with `build-verify`.** `phases/build-verify` and `verify/css-output-coverage` both want a built `dist/`. Mitigation: when both run in the same phase, `css-output-coverage` reads `dist/_astro/*.css` after `build-verify` has produced it; do not re-run the build. The handoff carries `dist_path` rather than re-issuing `astro build`.

# Simpler Alternative

If synthesis wants a one-knob solution, the smallest framework change that mitigates the *specific* observed defect is: extend `phases/verification-gates` (today's architecture verifier owner) to emit `HALT: MISSING_PLUGIN:@tailwindcss/typography` if any component template contains a class starting with `prose` and `package.json` does not list `@tailwindcss/typography`. No catalogue, no new subroutine, no CSS-output scan, no install step. The project halts at build time and the operator installs the plugin manually.

This recovers the observed defect but leaves the silent-failure mode intact for any other plugin. It also keeps the consumer-side fix that the seed report explicitly excludes from framework scope. I do not recommend this path on its own, but it is a reasonable starting point if planning judges the build-time install or the verify-time scan to be premature.

# Checklist

### Workstream A — Plugin-class catalogue

- [ ] Add `.claude/skills/dev-build-astro/kit/plugin-class-catalogue.json` with the `@tailwindcss/typography` entry and the shape documented in §1.
- [ ] Add a one-paragraph "How to add a new plugin" section to `.claude/skills/dev-build-astro/kit/quickref.md` documenting the catalogue.
- [ ] Confirm no parallel catalogue exists elsewhere under `.claude/skills/` or `_shared/`.

### Workstream B — `dev-build-astro` install + registration

- [ ] Extend `subroutines/phases/component-build.md` with the four-step install + registration tail described in §2.
- [ ] Add `HALT: PLUGIN_INSTALL_FAILED:<package>` to the documented halt codes.
- [ ] Add the post-state check to `subroutines/phases/verification-gates.md` referenced in §2 step 4.
- [ ] Update `dev-build-astro/SKILL.md` universal-rules table with the new "plugin-dependent classes register their plugin" row owned by `phases/component-build`.
- [ ] Update `libraries/tailwind-integration.md`:610-613 per §4.

### Workstream C — `test-verify/verify/css-output-coverage`

- [ ] Add `subroutines/verify/css-output-coverage.md` per §3.
- [ ] Register the new subroutine in `test-verify/SKILL.md`'s subroutine table.
- [ ] Document the catalogue read-path in the subroutine prose.
- [ ] Update `.claude/docs/phase-lifecycle.md` "Common placements" list per §3.

### Workstream D — Documentation alignment

- [ ] Verify `.claude/docs/reference-index.md` rows for `dev-build-astro` and `test-verify` still describe the skills correctly after the changes; no row deletions expected.
- [ ] Confirm `.claude/docs/llm-context.md` skill inventory blurbs still match.
- [ ] Add the imported seed report path to `inputs reviewed` in `planning/plan.md` (already present).

### Workstream E — Regression safety

- [ ] Confirm `verify-astro-architecture.js` checks 20 (font `@import url(`) and 22 (scoped global import) are untouched.
- [ ] Confirm `verify/component-coverage` and `verify/render-coverage` PASS/FAIL semantics are unchanged.
- [ ] Confirm `phases/build-verify` continues to invoke the production build.
- [ ] Add a fixture or scenario note for the seed-report reproduction (component map with `prose`, no plugin installed) and capture the expected halt code in the implementation plan.

### Workstream F — Verification

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run framework:verify` clean.
- [ ] `bun run skills:scan --json` clean.

## Rebuttal Addendum

Codex's independent position is correct on the three points where it diverges from mine, and I revise accordingly. It also surfaces one empirical fact I missed. The merged direction below combines Codex's structural moves with the cross-references and safeguards from my original position.

### Where Codex is right and I revise

**1. Check 15 already exists in `verify-astro-architecture.js` and is the real broken surface.** I called the post-state check a "new architecture-verifier check" in my §2 step 4 (`planning/claude.md`). I was wrong. `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:858-928` already contains a typography-plugin check (Check 15) — see `proseClassesByFile` discovery at line 873, `inPackageJson` at line 894, and the OR-fold at line 920-927 with failure message *"is not installed in package.json or registered in CSS/config"*. That OR is the precise weakness: a project with `@tailwindcss/typography` in `package.json` but no `@plugin` directive in `app.css` still passes today. The framework therefore has a real enforcement surface with broken acceptance criteria — exactly the situation the seed report describes. Hardening Check 15 to require package presence AND registration is a smaller, lower-risk move than authoring a parallel verifier. I withdraw my new-check framing and adopt Codex's "harden existing Check 15" framing. The same hardening pass should migrate Check 15 from hardcoded typography matchers to catalogue-driven matchers so adding a plugin to the catalogue extends the gate without further code edits.

**2. Catalogue location is `_shared/constants/`, not `dev-build-astro/kit/`.** Codex is right: the reference index (`.claude/docs/reference-index.md`) lists `.claude/skills/_shared/constants/` as the documented home for shared JSON constants and `_shared/libraries/` for shared reference libraries. The catalogue is reference data consumed by at least two skills (`dev-build-astro` and `test-verify`), and `_shared/constants/` is the existing placement pattern. Putting it under `dev-build-astro/kit/` made `test-verify`'s dependency arrow point into a sibling skill's private kit, which violates the published shared-data layout. Move the catalogue to `.claude/skills/_shared/constants/plugin-class-catalogue.json`. The synthesis must add a row to `.claude/docs/reference-index.md` under `## Shared`.

**3. Install + registration belongs in a new `phases/plugin-dependency-setup`, not inside `phases/component-build`.** Codex names the concrete blocker I underweighted: `dev-build-astro/SKILL.md`'s frontmatter declares `parallelizable: true` with `parallel_mode: internal`, and the `parallel_notes` block explicitly marks "5.2: Component build (PARALLEL)" and "5.3: Page assembly (PARALLEL up to 5 after barrier)". Mutating `package.json`, `bun.lock`, and `src/styles/app.css` from concurrent component-build batches is a real race condition. A single-writer subroutine that sits between the parallel component-build fan-out (5.2) and the parallel page-assembly fan-out (5.3) — alongside the existing 5.1b navigation single-writer barrier — is the architecturally correct slot. I withdraw my "extend `phases/component-build`" recommendation and adopt Codex's `phases/plugin-dependency-setup` as the owning subroutine.

The scope-gate concern I cited from `.claude/docs/llm-context.md` ("single reason to change") still resolves cleanly: the new subroutine's single reason to change is the plugin-class catalogue itself, not the broader component-build pipeline. That is exactly the right grain.

**4. Halt-code naming.** Codex's labels are more semantically precise. Adopt: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`, `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`, `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`, `FAIL: CSS_OUTPUT_MISSING_RULE:<class>`. Drop `HALT: PLUGIN_INSTALL_FAILED` and `FAIL: DEAD_CATALOGUED_CLASS` from my original draft.

### Where I push back

**A. The `verify/css-output-coverage` subroutine is still required even after Check 15 is hardened.** Codex's checklist includes the verifier, so this is not a disagreement, but I want to lock the reasoning so synthesis cannot drop it as redundant. Hardened Check 15 enforces the *declared* contract: catalogued plugins are installed and registered. It does not prove the compiled CSS actually contains rules for the class tokens the component map references. Two failure modes survive:

- Plugin installed, plugin registered, but a catalogue entry's class-prefix matcher does not match the *exact* utility classes the templates use (matcher drift). Check 15 would pass; the compiled CSS would still lack rules.
- Plugin installed and registered, but a future Tailwind upgrade silently changes which utility classes the plugin emits. Check 15 still passes; the compiled CSS quietly loses rules.

Both close only with the empirical compiled-CSS scan. Keep `verify/css-output-coverage` in scope.

**B. The setup subroutine needs to be reachable from `targeted/apply-change`, not only from `whole-skill-default`.** Codex's checklist wires `phases/plugin-dependency-setup` into the whole-skill/default path. That covers the cold-build scenario. The framework also exposes `targeted/apply-change` for focused modifications to an existing Astro project (`dev-build-astro/SKILL.md` subroutine table). A targeted change that adds prose classes to a component map must also trigger plugin install + registration; otherwise the silent-failure mode reopens on incremental work. Synthesis should add: when `targeted/apply-change` detects a catalogue-class delta in the component map relative to existing state, it dispatches `phases/plugin-dependency-setup` before completing.

**C. The handoff between `phases/build-verify` and `verify/css-output-coverage` needs an explicit dist-reuse contract.** Both touch a built `dist/`. Re-issuing `astro build` inside the verifier doubles cost and risks divergence between the build the verifier reads and the build the rest of the phase saw. Synthesis should pin: when `verify/css-output-coverage` is dispatched in a phase that also ran `phases/build-verify`, the handoff carries the `dist_path` and the verifier reads `dist/_astro/*.css` directly. Re-build only when invoked without a fresh dist. Codex's plan is silent here; my original §3 raised it explicitly. Keep that.

**D. v3 vs v4 detection logic.** Codex's checklist commits to both v4 `@plugin` registration and v3 `tailwind.config.*` registration but does not name the detection rule. Lock the detection: presence of `@import "tailwindcss"` in `src/styles/app.css` is the v4 signal; absence (with `tailwind.config.mjs` present) routes to v3. `libraries/tailwind-integration.md` already documents both forms (lines 36-69 v4, 71-102 v3). This is the natural detection seam and synthesis should record it so implementation does not invent a different rule.

**E. Catalogue-matcher shape.** Codex names `prose`, `prose-*`, `prose-headings:*`, and `prose-a:*` as initial matchers — good, but the v4 modifier syntax for prose variants is `prose-headings:font-syne` etc., which is `prose-<element>:<utility>`. The simpler invariant is: the *containing* class on the parent is `prose` (or one of `prose-sm | prose-base | prose-lg | prose-xl | prose-2xl | prose-slate | …`). The modifier classes `prose-headings:*` and `prose-a:*` only render rules because the typography plugin is loaded; they do not need their own catalogue rows. Synthesis should keep the matcher set tight (one root prefix `prose`, plus the size and color modifiers listed in `@tailwindcss/typography` docs) rather than enumerating every variant — the variants are derived, not independent contract points.

### Net merged direction

Adopt Codex's structural skeleton:

- Catalogue at `.claude/skills/_shared/constants/plugin-class-catalogue.json` with `@tailwindcss/typography` as the first row; matcher set covers the `prose` root prefix and the documented size/color variants only.
- New single-writer subroutine `dev-build-astro/subroutines/phases/plugin-dependency-setup.md`, dispatched after parallel component build (5.2) and before parallel page assembly (5.3), and also reachable from `targeted/apply-change` on catalogue-class deltas.
- Harden existing Check 15 in `verify-astro-architecture.js` to catalogue-driven matchers and AND-logic (package AND registration), with the halt code `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`.
- New `test-verify/subroutines/verify/css-output-coverage.md` that diffs catalogue-matched template-class tokens against compiled CSS selectors and emits `FAIL: CSS_OUTPUT_MISSING_RULE:<class>`. Catalogue-only failures in first implementation; non-catalogue dead classes informational only.

Add Claude's safeguards on top:

- Lockfile-derived package-manager selection with idempotent install short-circuit when the package already appears in `package.json` dependencies.
- Idempotent registration insert by exact-directive match.
- v3 vs v4 detection from `@import "tailwindcss"` presence in `src/styles/app.css`.
- Dist-reuse contract between `phases/build-verify` and `verify/css-output-coverage` (read existing `dist/_astro/*.css`; do not re-build).
- Preserve checks 20 and 22 in `verify-astro-architecture.js` unchanged; the catalogue refactor of Check 15 must not touch the other checks.
- `libraries/tailwind-integration.md:610-613` "Rule:" line replaced with a citation pointing at `phases/plugin-dependency-setup`, hardened Check 15, and `verify/css-output-coverage`.

That is one direction with one open synthesis decision left to record: whether `phases/plugin-dependency-setup` advertises itself as a one-shot invocation target in `SKILL.md`'s subroutine table (so `targeted/apply-change` can call it explicitly) or whether `targeted/apply-change` always wraps it implicitly. Both shapes are defensible; my preference is explicit advertisement so the execution log records the dispatch.

## Addendum Log

- 2026-05-11 — Initial Claude independent planning position written from `planning/plan.md` and live framework surfaces under `.claude/skills/dev-build-astro/` and `.claude/skills/test-verify/`. Did not read `codex.md` per the standard review sequence.
