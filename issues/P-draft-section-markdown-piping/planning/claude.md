# Position

The defect is real, framework-owned, and broader than the seed report frames it. The seed report names `local-business-website` and the `design-create-components` → `dev-build-astro` chain, but the same generator-side regression surface exists in `advertising-landing-page` (same chain), in `satellite-network` (`write-pbn-content` → `dev-build-astro`), and in `client-pitch-presentation` (`write-draft-pitch-copy` → `dev-create-pitch`). The fix is one contract with multiple landing points, not a per-blueprint patch.

The single most important finding is that `verify-astro-architecture.js` Check 13 (`checkBareProseInterpolation`) at line 781 already exists with a fixed 5-name allowlist (`body|text|description|answer|content`) (`/.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`). The documented contract is broader than the allowlist, so the gate passes when components use semantic field names like `lead`, `quote`, `verbatim`, `point`, `anchor`, `statement`, `paragraph` — which is exactly what the 9 affected components in the seed report (sla-list, scope-checklist, services-list-prose, legal-body, review-card-verbatim, vertical-pain-points, prose-body, city-anchor, jobsite-card) would emit. The root-cause is the source-side gate's narrow allowlist, plus the absence of an output-side belt-and-suspenders gate on rendered `dist/**/*.html` (`/.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

A second material finding is that `client-pitch-presentation` runs `dev-create-pitch` and has no markdown-piping contract anywhere in its skill folder (`/.claude/skills/dev-create-pitch/`). Limiting the fix to `dev-build-astro` would solve five of six Astro-emitting blueprints and silently leave the pitch blueprint exposed. The fix must mirror the contract onto the pitch path explicitly, not by inference (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`).

A third material finding is that `design-create-components/subroutines/build/component-construction.md` Step 4 (`/.claude/skills/design-create-components/subroutines/build/component-construction.md`) declares `contentArea` optional, while `dev-build-astro/libraries/content-separation-patterns.md` lines 602–605 (`/.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`) declares the `md()`-piping rule universal. The two adjacent subroutines disagree on whether markdown typing is per-component or universal. The component map is the contract surface that bridges design and dev; if it does not record markdown-typed prop names, the dev-side generator cannot uniformly default to `md()`-piped renders.

The seed report's recommended direction is correct in spirit but incomplete in mechanism. The seed report says "default to `set:html={md(field)}` for every prose-shaped prop" — a single helper. The framework's own documentation (`content-separation-patterns.md` lines 604–605) forbids `<p set:html={md(...)}>` because `md()` produces `<p>` tags, and prescribes `mdInline()` for inline contexts. The fix must split block vs inline by call-site context, not by global default. The generator needs to know the surrounding tag.

# Recommended Direction

I recommend a five-pillar fix anchored on one contract, registered in one principle, enforced at three layers.

**Pillar 1 — One contract: `contentArea.proseFields[]` in the component map.**

Promote `contentArea` from optional-per-component to required-when-markdown-present in `design-create-components/kit/contracts.md` and `design-create-components/subroutines/build/component-construction.md`. Add a `proseFields: string[]` slot that lists every markdown-typed prop name on that component verbatim. This becomes the single source of truth the dev-side generator and the verification gate both consume. The component map already exists, already crosses the design-dev boundary, and already carries `proseClasses` — adding `proseFields` is a minimal-shape extension, not a new contract surface.

**Pillar 2 — Generator-side default: `dev-build-astro/phases/component-build` defaults to `md()` / `mdInline()` for every name in `proseFields`.**

In `dev-build-astro/subroutines/phases/component-build.md` Step 3, the rule becomes: for every prop name in the component map's `contentArea.proseFields`, emit `set:html={md(prop)}` when the surrounding render tag is block-level (`<div>`, `<section>`, `<article>`, the children of a list, the body of an FAQ answer) and emit `set:html={mdInline(prop)}` when the surrounding tag is inline (`<li>`, `<span>`, `<td>`, inside `<p>`, inside `<button>`, inside `<a>`). The generator decides at emission time based on the canonical HTML of the wrapping element.

`dev-build-astro/subroutines/phases/page-assembly.md` Step 5 (page-level template assembly) gets the corresponding paragraph-array rule: `paragraphs.map(p => <p set:html={mdInline(p)} />)`. Never bare `{p}` iteration.

**Pillar 3 — Source-side gate: type-driven Check 13.**

Replace `checkBareProseInterpolation`'s fixed allowlist with a dynamic check. For every Astro component file, resolve the corresponding component map entry, read `contentArea.proseFields`, and assert that every name in that list renders through `set:html={md(...)}` or `set:html={mdInline(...)}`. Halt if any name renders as bare `{prop}`. This makes the gate's coverage equal the contract's surface, by construction.

Adjacent Check 8 (nested `<p set:html={md(...)}>`) gets extended to also catch nested `<p set:html={mdInline(...)}>` when `mdInline()` is misused at block scope, and to catch double-wrap mistakes like `<div set:html={mdInline(...)}>` (block context with the inline helper).

**Pillar 4 — Output-side gate: `verify-markdown-leak.js` scans `dist/**/*.html`.**

Add a new script `dev-build-astro/scripts/verify-markdown-leak.js` that walks `dist/**/*.html`, strips `<script>` and `<style>` blocks (preserving the JSON-LD content the seed report explicitly excludes), then matches the leak regex `\*\*\w|\w\*\*|\[[^\]]+\]\(/[^)]+\)|^#{1,4}\s|` `[^`]+`` against remaining text and structured attribute surfaces (`title`, `alt`, `aria-*`, `data-*`). On any match, exit non-zero with structured `file:line:column:match` diagnostics.

Register the script as a blocking gate in `dev-build-astro/verification-gates.json` under the id `markdown-leak-dist`, scoped to `phases: ["development"]`, with `blocking: true`. This is the belt-and-suspenders catch when type-driven Check 13 misses a surface — for example, when a writer-authored string flows through a non-prop path (a structured-data field, an aria label, a title attribute).

**Pillar 5 — Pitch mirror: `dev-create-pitch` carries the same contract on its own render surfaces.**

Add a `## Markdown Piping` section to `dev-create-pitch/SKILL.md` (or, more precisely, to the `composition/clip-talking-points-reveal` and `finalize/assemble-pitch-page` subroutines that render writer prose). Mirror the same `md()` / `mdInline()` selection rule. Wire `verify-markdown-leak.js` to scan the pitch's deploy artifact directory as well — the same script with a configurable scan root works for both `dev-build-astro` and `dev-create-pitch`.

**Cross-cutting — Principles and reference-index.**

Codify the contract in `.claude/skills/_principles/principles-dev.md` as a category-level rule named "Markdown Piping" with the same three-layer enforcement summary. Update `.claude/docs/reference-index.md` rows for `dev-build-astro/`, `design-create-components/`, and `dev-create-pitch/` to point at the new contract surfaces, so merge-time documentation maintenance catches drift the next time someone touches these skills.

# Risks

**R1 — Type-driven Check 13 needs a reliable way to resolve a component file to its component map entry.**

Today `verify-astro-architecture.js` walks `src/components/**/*.astro` without per-component context. The resolution can come from the `data-section` attribute the generator already emits (`/.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 3 "Add `data-section` attributes"), which maps back to the `comp-*` ID and from there to the component map entry. If the `data-section` attribute is missing or stale, the gate cannot resolve and must halt rather than skip. Mitigation: add a Check 13 prerequisite that every component file has a resolvable `data-section`, and fail with a clear "cannot resolve component map entry" diagnostic.

**R2 — `verify-markdown-leak.js` will produce false positives if writer-authored prose legitimately contains a literal `**` (e.g., a math expression like `2 ** 3` in a technical blog page).**

The seed report excludes `<script>` JSON-LD blocks; the same exception class applies to `<pre>`, `<code>`, and explicitly-escaped runs. Mitigation: the verifier scans only outside `<script>`, `<style>`, `<pre>`, `<code>`, and respects an inline opt-out marker (e.g., `<span data-allow-asterisks>`). The opt-out marker is documented in `content-separation-patterns.md` and the verifier reads it from a fixed list, not a per-project allowlist file.

**R3 — Pitch-path mirror may not have a `verification-gates.json` registry today.**

`dev-create-pitch` may need a new `verification-gates.json` of its own, or `dev-build-astro`'s registry may need to scope a gate to the pitch deploy directory. Mitigation: introduce a per-skill `verification-gates.json` for `dev-create-pitch` to match the framework's existing per-skill registry pattern, rather than cross-skill argument-passing.

**R4 — `contentArea.proseFields` rewrite of the component map breaks downstream consumers.**

`design-create-components/kit/contracts.md` already declares `contentArea` as optional. Existing consumer projects whose component maps lack `proseFields` will trip the new design-side validation. Mitigation: stage the rollout — first emit `proseFields` as additive metadata that downstream consumers can read, run for one merge cycle with the new gate in WARN mode, then promote to BLOCKING. Make the field required-on-emit but tolerant-on-read for the first migration window.

**R5 — Writer-side data files may not annotate markdown vs plain-text typing.**

The seed report says "the writer-side markdown emission is already correct and out of scope", but the dev-side generator needs per-field type information to decide which helper to pipe through. If `phases/content-extraction` emits a flat data file with no type annotations, the component map's `proseFields` becomes the only source of truth — which means design-side has to declare every markdown-typed prop name, and content-extraction has to honour that. Mitigation: make `phases/content-extraction` write a sibling `*.types.ts` interface file with explicit `/** Markdown */` JSDoc tags on each markdown-typed field, derived from the component map's `proseFields`. The generator reads both surfaces and halts on mismatch.

**R6 — Adding a new blocking gate to `verification-gates.json` triggers hook enforcement on existing in-flight projects.**

Per `verification-gates.md` line 251, gate scripts run before the auto-advance logic. Existing in-flight projects that already have the regression will now halt mid-build the first time they re-run the development phase. Mitigation: ship the gate with a clear remediation message that points at the contract doc and the `md()` helper, so the affected projects know exactly what to patch.

# Simpler Alternative

A narrower fix could land Workstream A (generator-side default) and Workstream B (output-side `markdown-leak-dist` gate) without touching `design-create-components` or `dev-create-pitch`. This would:

- Update `phases/component-build` to default every string prop to `md()`-piped when the surrounding tag is block-level and `mdInline()` when inline, regardless of `contentArea.proseFields`.
- Add the `markdown-leak-dist` output-side gate.
- Leave `verify-astro-architecture.js` Check 13's allowlist alone (since the output-side gate becomes the new source of truth).
- Leave `design-create-components`'s `contentArea` shape alone.
- Leave `dev-create-pitch` to be a follow-up issue.

This is meaningfully simpler and would catch the seed report's specific symptom (137 stray `**` in rendered HTML). I do not recommend it because:

- It overfits to the symptom and leaves the source-side gate (Check 13) wrong by allowlist, which is exactly the pattern the seed report flags ("the defect lives in the generator, not in any one component").
- It leaves `dev-create-pitch` exposed, and the user's framing explicitly broadens the scope to all Astro-related blueprints.
- It hands future skill authors no inheritable rule — the next Astro-emitting blueprint reproduces the bug.

The simpler alternative is acceptable if the user wants to ship the symptom fix in one merge cycle and treat the contract-codification as a follow-up issue. It is not acceptable as the complete framework fix.

# Checklist

- [ ] Confirm `contentArea.proseFields: string[]` shape extension to the component map JSON in `design-create-components/kit/contracts.md`.
- [ ] Confirm `phases/component-build` block-vs-inline selection rule based on surrounding tag.
- [ ] Confirm `phases/content-extraction` emits markdown-type annotations on every field listed in `proseFields`.
- [ ] Confirm Check 13's type-driven rewrite resolves component-to-map via `data-section` attribute, with a halt path when resolution fails.
- [ ] Confirm `verify-markdown-leak.js` regex set, exception classes (`<script>`, `<style>`, `<pre>`, `<code>`, inline opt-out marker), and diagnostic format.
- [ ] Confirm `markdown-leak-dist` gate registration shape in `verification-gates.json`.
- [ ] Confirm `dev-create-pitch` carries its own `verification-gates.json` or extends `dev-build-astro`'s registry.
- [ ] Confirm `_principles/principles-dev.md` "Markdown Piping" wording.
- [ ] Confirm `.claude/docs/reference-index.md` row updates for the three affected skills.
- [ ] Confirm regression fixtures land under `dev-build-astro/scripts/fixtures/markdown-leak/` and `design-create-components/kit/fixtures/markdown-piping/` with both positive and negative cases.
- [ ] Confirm staged rollout for `contentArea.proseFields` (WARN → BLOCKING) so in-flight consumer projects do not deadlock.

## Rebuttal Addendum

Pending Codex's independent planning position.

## Addendum Log

- (entry) Initial independent planning position authored from `planning/plan.md`, the framework reference index, the live `dev-build-astro` and `design-create-components` skill surfaces, the live `verify-astro-architecture.js` Check 13 implementation, the live `verification-gates.json` registry, and the six Astro-emitting blueprint files. Did not read `codex.md` (per Initial Claude pass rule).
