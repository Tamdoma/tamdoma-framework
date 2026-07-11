# Position

The audience-register boundary should be enforced at two existing chokepoints, adding no new pipeline stage: the translation obligation lands in `prep/extract-unit-specs` as prose contract text (the interpretation boundary the file already claims to own — "unit specs are complete and deterministic so unit writers don't re-interpret upstream artifacts", `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`), and the deterministic meta-jargon guard lands in `test-content-quality` as a new core-script check wired into the existing `validation/run-content-quality` route.

`test-content-quality` is the strongest host for the guard on evidence, not preference:

- It is already the framework's deterministic post-write content gate: script-backed per-failure-class cores (`content-quality-core.ts`, `meta-description-core.ts`, `proper-noun-core.ts`, `render-ready-core.ts`), blocking violations exit 1, and downstream phases stay blocked until violations are resolved or checkpoint-approved (`.claude/skills/test-content-quality/SKILL.md`).
- It already matches each writer deliverable to its unit spec — the meta-description check reads matched `inputs.seo.description` (`.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`). That is exactly the plumbing the override needs: the guard can read the same matched spec's `voice.vocabulary.use` with zero new inputs.
- The operator-locked coverage (body prose plus SEO title and meta description) is one skill's job here; the deliverable body and the spec's SEO fields are both already in the runner's hands.

Writer-side placement would put a deterministic gate inside `write-content`, which has no deterministic validation surface today (its only script is `competitor-content-metrics.js`; unit acceptance is LLM-run — searched surfaces: `.claude/skills/write-content/scripts/`, `.claude/skills/write-content/subroutines/units/`, `.claude/skills/write-content/subroutines/batch/`). That would be a new parallel abstraction type in that skill. `dev-build-astro` placement fires too late: its purity gates check composed build output, after the writer deliverable has already been accepted and extraction has run (`.claude/skills/dev-build-astro/verification-gates.json`), and the incident showed the leak must be attributed to the writing contract, not discovered at build.

# Recommended Direction

1. **Prep translation rule (no new mechanism).** Amend `extract-unit-specs.md` Step 2/Step 3: USPs emitted into renderable spec fields (`inputs.business.usps`, `inputs.brand.usps`, cover-if-present per the operator lock) must be restated as customer-visible benefit statements; blocklisted methodology vocabulary must not pass through verbatim. Untranslatable USPs are excluded from renderable fields and reported through the existing Step 6.5 DATA GAPS channel as `warning` entries (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`).
2. **Guard as a new test-content-quality core script.** Add a meta-jargon core (e.g. `meta-jargon-core.ts`) beside the existing cores, wired into `validation/run-content-quality` as a blocking check over deliverable body prose plus the matched spec's `inputs.seo.title` and `inputs.seo.description`. Follow the existing report shape: violations in `violations[]`, FAIL exit 1 (`.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`).
3. **Blocklist as a shared library data file.** Both prep (rule text names the vocabulary class) and the guard (deterministic matcher) should cite one source. The established cross-skill home is `_shared/libraries/` — test-content-quality already consumes `../_shared/libraries/humanizer-validator/INDEX.md` as a required library (`.claude/skills/test-content-quality/SKILL.md`). Author the blocklist there as a small data file with the seed's initial terms.
4. **Override via `voice.vocabulary.use` (operator-locked).** The guard exempts exact terms present in the matched spec's `inputs.voice.vocabulary.use`; the field already exists in the unit-spec contract with max 10 approved words (`.claude/skills/write-content/kit/contracts.md`).
5. **Failure code and message.** One stable SCREAMING_SNAKE code in the existing convention (e.g. `META_JARGON_IN_RENDERABLE_PROSE`), message naming the term, the deliverable path, and the owning contract, matching the precedent set by `SECTION_DISCLAIMER_IN_NARRATIVE` (`.claude/skills/dev-build-astro/verification-gates.json`) and prep's own HALT messages.
6. **Layering documented, not changed.** `voice.vocabulary.avoid` behavior stays byte-identical; `kit/contracts.md` gains a short note that the framework blocklist sits beneath it.

# Risks

- **Word-boundary false positives.** "SEO" can appear inside legitimate proper nouns or product names. Mitigate with exact-token matching (word boundaries, case rules defined in the blocklist file), never substring matching; encode the matching rule in the blocklist data file so prep and guard agree.
- **Guard placement misses non-writer prose.** Content edited after test-content-quality runs (targeted rewrites, preserved units) could reintroduce jargon without re-running the gate. The gate blocks downstream phases when run in sequence; re-run semantics after targeted edits should be named in the implementation plan, not silently assumed.
- **Prep rule is LLM-enforced, not deterministic.** The translation obligation improves the input but cannot guarantee it — that is precisely why the deterministic guard exists downstream. Planning must not treat the prep rule as the safety net; the guard is.
- **Blocklist scope creep.** "And similar" invites growth into a style linter. The framework file should stay a short methodology-vocabulary list; anything project-specific belongs in `voice.vocabulary.avoid`.

# Simpler Alternative

Skip the shared-library blocklist file and hardcode the term list inside the new test-content-quality core script, with the prep rule describing the vocabulary class in prose only. Less machinery, but it was explicitly rejected by the operator lock (framework data file, extendable without editing guard logic), and it would leave prep and guard citing two divergent term sources. Recorded for completeness, not recommended.

# Checklist

- [ ] Amend `extract-unit-specs.md` Step 2 (USP extraction) and Step 3 templates with the customer-visible-benefit obligation, cover-if-present across local/national/core-page renderable USP fields.
- [ ] Extend Step 6.5 DATA GAPS classification with the untranslatable-USP `warning` entry; no HALT.
- [ ] Author the framework blocklist data file under `_shared/libraries/` with initial terms (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel) and the exact-token matching rule.
- [ ] Add the meta-jargon core script to `test-content-quality/scripts/` following the existing core naming pattern; wire it into `validation/run-content-quality` as a blocking check.
- [ ] Cover deliverable body prose plus matched spec `inputs.seo.title` and `inputs.seo.description`.
- [ ] Implement the `voice.vocabulary.use` exact-term exemption from the matched unit spec.
- [ ] Emit the stable failure code with term, deliverable, and owning contract in the message; violations in `violations[]`, FAIL exit 1.
- [ ] Add fixture-style tests for pass, jargon-in-body, jargon-in-meta, and override-exemption cases, following the section-content-purity fixture precedent.
- [ ] Note the layering (framework blocklist beneath `voice.vocabulary.avoid`) in `write-content/kit/contracts.md`; no behavior change to voice rules.
- [ ] Regression: existing content-quality checks, DATA GAPS output, and prep HALT codes unchanged for non-USP inputs.

## Rebuttal Addendum

Codex's independent position and mine converge on the decisive fork: the deterministic guard lives in `test-content-quality` as a composed validator in the existing runner, with the prep translation rule as the upstream boundary and no `dev-build-astro` duplicate. That agreement is strong evidence for synthesis — both consultants reached it independently from the same brief. The remaining differences are refinements, one concession, and two challenges.

**Concession — blocklist location.** Codex's `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` is better-grounded than my `_shared/libraries/` suggestion. The exact precedent exists live: `render-ready-prohibitions.json` sits in `_shared/constants/` with a versioned `$schema` marker, and `render-ready-core.ts` reads it via a `constantsPath` into a validated shape (`.claude/skills/_shared/constants/render-ready-prohibitions.json`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts`). A constants JSON parallel to that file is the host pattern; my libraries placement would have been a second location type for the same kind of data. Adopt Codex's placement.

**Adopt — Codex's mechanical depth.** The `UnitSpec` parser extension (one validated YAML boundary via `resolveMatchedUnitSpec` rather than a second parser in the new core), whole-entry normalized equality for `voice.vocabulary.use` exemptions, boundary-aware matching preserving `E-E-A-T` punctuation, the `<!-- METADATA -->` visible-body boundary (a real parser contract — `.claude/skills/write-content/kit/contracts.md`, `<!-- METADATA -->` delimiter note), and the rule that `pv-skip` paragraph markers must not suppress this guard (the skip-marker mechanism exists in the shared humanizer validator — `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts`) are all correct, live-grounded, and sharper than my checklist items. Synthesis should carry them forward as written.

**Challenge 1 — owning contract citation.** Codex directs violation evidence at `write-content/kit/contracts.md#render-ready-field-contract`. That heading exists (`.claude/skills/write-content/kit/contracts.md`, `## Render-Ready Field Contract`), but it owns render-ready display labels, not audience register. Pointing meta-jargon failures at it misattributes the failure class and will confuse operators fixing violations. The owning contract should be the new audience-language layer section this issue adds to `kit/contracts.md` (the same section that documents the framework blocklist beneath `voice.vocabulary.avoid`); the failure message should cite that section once it exists.

**Challenge 2 — preserved-content scanning needs a scope decision, not a silent default.** Codex's risk item asserts `content_origin: preserved` units must not bypass the rule. The register logic is sound — preserved prose is still customer-visible — but it collides with the brief's exclusion: app-local cleanup of stale deliverables in existing consumer projects is out of scope, and blanket scanning of preserved units would deterministically FAIL runs over legacy content this issue explicitly declines to clean up. The escape Codex implies (checkpoint approval as the operator decision surface) exists, but relying on it turns every legacy run into a manual approval. Synthesis should decide this explicitly: either scan preserved units and accept checkpoint friction on legacy content, or scope the blocking rule to `authored` units and report preserved-unit matches as non-blocking advisories (the advisory channel already exists in the runner — content-depth advisories are reported without entering `violations[]`, `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`). I recommend the advisory path for `preserved` as the better fit with the brief's exclusions; either way the choice must be recorded, not defaulted.

**Minor note — SEO-title requiredness.** Codex extends the parsed `UnitSpec` with required `inputs.seo.title`. The producer contract does mark SEO as required from the meta-mapping lookup (`.claude/skills/write-content/kit/contracts.md`), so this is consistent; implementation should just confirm legacy specs in flight don't fail parsing for reasons unrelated to jargon.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Independent planning position written from the grilled planning brief; gate placement argued for test-content-quality plus prep translation rule, per live-surface evidence.
- 2026-07-11: Rebuttal addendum written against Codex's independent position: conceded blocklist location to `_shared/constants/`, adopted Codex's parser/matching mechanics, challenged the owning-contract citation and the silent preserved-content scanning default.
