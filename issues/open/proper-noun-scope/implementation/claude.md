# Position

The approved planning decision is implementable as a contained, regression-safe change across three TypeScript surfaces plus one producer doc and the fixture harness. I verified the single highest-risk regression claim against live fixtures rather than assuming it: tightening the person pattern does **not** break any existing `proper-noun-fail-*` fixture, because none of them fail via a bare single-token honorific.

Concretely, traced against the live fixtures the harness asserts (`.claude/skills/test-content-quality/test/run-fixtures.ts`):

- `proper-noun-fail-name` fails on `Dr. Maya Stone` — a **multi-token** name, still a candidate after tightening, still un-allowlisted → still FAILS.
- `proper-noun-fail-credential` fails on `Dr. Lee, DDS` — carries a **credential suffix**, still a candidate, `DDS` ≠ the allowlisted `MD` → still FAILS.
- `proper-noun-fail-affiliation` (`Dr. Lee joined Sunrise Medical Group`) fails via the **affiliation** surface `Sunrise Medical Group` (matched by `AFFILIATION_PATTERN`), not via the bare `Dr. Lee` person — so dropping the bare-person candidate leaves the violation set unchanged at `['proper-noun-source']`.
- `proper-noun-ambiguous-positive` (`Dr. Lee leads … at Northstar Clinic`) already PASSes (the shared evidence aliases `Dr. Lee`; `Northstar Clinic` is allowlisted) — after tightening it still PASSes (bare `Dr. Lee` is no longer even a candidate).
- `proper-noun-ner-augmenter-hit` fails on `Prof. Mara Vale` — multi-token, unaffected.

This is the load-bearing safety result: the accepted bare-honorific limitation costs nothing in the existing fixture set, because the existing fail cases all carry an additional signal (multi-token, credential, or affiliation). The regex tightening is therefore safe **iff** it preserves matching for (a) multi-token honorific names and (b) single-token honorific names that carry a trailing credential suffix.

The second load-bearing fact is in the harness wiring: the default `handoff(name)` helper supplies `content_root` and `proper_noun_evidence_path` but **never** `unit_specs_path` (`.claude/skills/test-content-quality/test/run-fixtures.ts:20-32`). Every existing proper-noun fixture therefore runs with an empty spec index, which under the new scope-precedence rule lands on the "no `unit_specs_path` → current behavior" branch — so directory-fallback scope is preserved unchanged for all legacy fixtures. New provenance fixtures must opt into a spec path explicitly.

# Recommended Direction

Land the four workstreams in dependency order, parser-first, with the producer emission wired and proven by a landed-together fixture.

**1. Provenance field on the unit spec (Workstream B, parser half).**
Extend the one existing `UnitSpec` shape and its one parser in place — no sibling type, no second parser (`.claude/skills/test-content-quality/scripts/content-depth-core.ts:41-48,139-157`):

- Interface: add `content_origin: 'authored' | 'preserved' | 'unknown'` (non-optional in the parsed shape; the on-disk enum is `authored | preserved`, and absence is normalized to `'unknown'` at the parse boundary so the directory-fallback state is representable, not a nullable hole).
- `UnitSpecCandidate`: add `content_origin?: string`.
- `readUnitSpec`: if `parsed.content_origin` is defined and is neither `'authored'` nor `'preserved'`, throw `ValidatorHalt('INVALID_UNIT_SPECS', …)`; otherwise return `content_origin: parsed.content_origin ?? 'unknown'`. This halts on a malformed value (only reachable when `unit_specs_path` is supplied, since `buildSpecIndex` is the only caller) and never halts on a legacy spec lacking the field (`.claude/skills/test-content-quality/scripts/content-depth-core.ts:84-96,139-157`).

This is invisible to content-depth, which never reads `content_origin`, so the existing content-depth fixtures and the programmatic `writeUnitSpec` helper stay untouched (`.claude/skills/test-content-quality/scripts/content-depth-core.ts:171-195`).

**2. Provenance-aware proper-noun scope (Workstream B, consumer half).**
In `proper-noun-core.ts`, add a private `isAuthoredInScope(filePath, contentRoot, specIndex)` that encodes the precedence exactly: spec `content_origin === 'authored'` → in scope; `=== 'preserved'` → skipped; `'unknown'` / no matched spec / empty index → fall through to the existing `isInScope` directory test (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts:360-363`). Thread `specIndex` into `validateProperNounSources` and replace its `isInScope` guard with `isAuthoredInScope` (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts:118-130`). `proper-noun-core.ts` takes a **type-only** `import type { UnitSpec }` from `content-depth-core.ts` — type-only, so no runtime cycle (`content-depth-core.ts` does not import `proper-noun-core.ts`).

**3. Conditional evidence + reorder (Workstream C).**
Replace `hasInScopeMarkdown` as the evidence predicate with a candidate-and-provenance-aware predicate that does not load evidence records. Add `requiresProperNounEvidence(contentRoot, specIndex)` to `proper-noun-core.ts`: walk markdown, keep only `isAuthoredInScope` files, and return `true` iff at least one survives `extractCandidatesFromMarkdown(...).length > 0`. Then reorder `runContentQuality` so the spec index is built before the predicate runs (`.claude/skills/test-content-quality/scripts/content-quality-core.ts:66-71`):

```
const markdownFiles = walkMarkdown(contentRoot);
const unitSpecsPath = handoff.inputs.unit_specs_path ? resolveRepoPathField(...) : null;
const specIndex = unitSpecsPath === null ? new Map() : buildSpecIndex(unitSpecsPath);
const requiresEvidence = requiresProperNounEvidence(contentRoot, specIndex);
const properNounEvidencePath = resolveProperNounEvidencePath(handoff, requiresEvidence);
const properNounAllowlist = properNounEvidencePath === null ? [] : buildProperNounAllowlist(properNounEvidencePath);
```

Then pass `specIndex` into `validateProperNounSources(file, contentRoot, properNounAllowlist, specIndex)` at the file loop (`.claude/skills/test-content-quality/scripts/content-quality-core.ts:75`). Because the predicate runs after tightening, an authored bare `Dr. <token>` produces no candidate and therefore does not demand evidence; an authored multi-token / credentialed / affiliated claim still demands it and still HALTs with `MISSING_INPUT` when unsourced (`.claude/skills/test-content-quality/scripts/content-quality-core.ts:103-107`). `hasInScopeMarkdown` becomes dead and should be removed, with its import dropped from `content-quality-core.ts:6`.

**4. Person-vs-brand tightening (Workstream A).**
Rewrite `TITLE_PATTERN` as two alternatives so the bare single-token honorific is dropped while both surviving fixture shapes keep matching (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts:11`):

- multi-token: honorific + token + `(?:\s+[A-Z]…){1,3}` + optional credential suffix;
- credentialed single-token: honorific + token + `,\s*` + credential suffix.

`CREDENTIAL_PATTERN` and `AFFILIATION_PATTERN` are unchanged, so credentialed names and affiliations still surface independently (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts:12-13`). The `kind` derivation at `proper-noun-core.ts:107-114` is unaffected.

**5. Fixtures (Workstream A/B/C verification).**
Wire `unit_specs_path` into the harness the same conditional way `business-data` is wired today: in `handoff(name)`, set `unit_specs_path` when `fixtures/<name>/unit-specs/` exists (`.claude/skills/test-content-quality/test/run-fixtures.ts:20-32`). Then add on-disk fixtures, each registered with one `expectRun(...)` / `expectHalt(...)` line in the results array (the harness asserts from the inline `status` + `rules` args; `expected.json` is descriptive, not loaded):

- brand `Dr. <Word>` in an authored unit → no `proper-noun-source` (tightening);
- a matched **preserved** unit containing an un-sourced `Dr. Jane Stone` → PASS (scope skip), and the **same** name in a matched **authored** unit → FAIL (proves the flag actually narrows scope: producer-shaped spec + consumer landed together);
- an authored unit with no person/credential/affiliation claim and **no** evidence path → PASS, no HALT (conditional evidence);
- an authored unit with an un-sourced multi-token person and no evidence path → still HALT `MISSING_INPUT`.

**6. Producer emission + docs (Workstream B/D).**
Add `content_origin: authored | preserved` to the Step-3 spec templates in `extract-unit-specs.md` and a short rule for how prep assigns it (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:264-353`). Update the proper-noun contract docs to advertise the provenance input and the conditional-HALT semantics (`.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`, `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`) and document the accepted bare-honorific limitation there. Resolve the linked-doc tension noted in planning (`reference-index.md` points proper-noun surfaces at `validation.md`, which does not carry the contract).

# Risks

- **Producer determination is the soft spot, not the field itself.** Adding `content_origin` to the spec template is trivial; teaching `extract-unit-specs` *which* units are `preserved` is the real work. The framework prep generates specs for pages it authors (all `authored`); verbatim-preserved client copy in the operator's project may have **no** spec at all, which lands on directory fallback → `unknown` → flagged, i.e. the original bug persists for exactly the units the issue targets. The planning Doc/Code Tension already resolved that the app-local `content_mode` is not framework vocabulary. So the producer half is only real if prep is given an explicit preserved signal to read; without it, the consumer/parser/scope/tightening changes are correct but the end-to-end operator outcome is only provable via hand-authored fixtures. This is the item most likely to ship as a no-op. The "landed-together" fixture is the guard, and I rank closing the prep determination rule as the top execution risk.
- **Regex over-tightening.** If the multi-token alternative is written so that a trailing credential on a multi-token name no longer matches, or the single-token-credential alternative is dropped, `proper-noun-fail-name` / `proper-noun-fail-credential` regress. The two surviving shapes above are the exact contract the rewrite must preserve.
- **Type-only import direction.** Importing `UnitSpec` into `proper-noun-core.ts` is safe only as `import type`; a value import would create a cycle through `content-quality-core.ts`. Keep it type-only.
- **Empty-index equivalence.** The "no `unit_specs_path` → current behavior" guarantee depends on `isAuthoredInScope` treating an empty `specIndex` identically to "no matched spec." The `specIndex.get(rel)?.content_origin` → `undefined` → fallback path delivers that; it must not be special-cased.

# Simpler Alternative

Decouple `proper-noun-core.ts` from `UnitSpec` entirely: have `content-quality-core.ts` derive a `Set<string>` of authored relpaths and a `Set<string>` of preserved relpaths from `specIndex` and pass those into `validateProperNounSources` and `requiresProperNounEvidence`. This removes the cross-module type import and keeps proper-noun scope ignorant of the unit-spec shape. It is marginally more plumbing at the call site for slightly cleaner module boundaries; I prefer the type-only import because it is fewer moving parts and keeps the precedence logic in one helper, but this is the fallback if the import direction is judged undesirable.

# Checklist

### A — Person-vs-brand tightening
- [ ] Rewrite `TITLE_PATTERN` as multi-token OR credentialed-single-token alternatives (`proper-noun-core.ts:11`); leave `CREDENTIAL_PATTERN`/`AFFILIATION_PATTERN` untouched.
- [ ] Confirm `proper-noun-fail-name` (`Dr. Maya Stone`), `proper-noun-fail-credential` (`Dr. Lee, DDS`), `proper-noun-fail-affiliation`, `proper-noun-ner-augmenter-hit` all still FAIL with `['proper-noun-source']`.
- [ ] Add fixture: authored brand `Dr. <Word>` not flagged.

### B — Provenance carrier + scope
- [ ] Add `content_origin: 'authored' | 'preserved' | 'unknown'` to `UnitSpec`; parse with absent→`'unknown'`, malformed→`INVALID_UNIT_SPECS` (`content-depth-core.ts:41-48,139-157`).
- [ ] Add `content_origin?: string` to `UnitSpecCandidate` (`content-depth-core.ts:50-57`).
- [ ] Add `isAuthoredInScope` precedence helper; thread `specIndex` into `validateProperNounSources` (`proper-noun-core.ts:118-130,360-363`).
- [ ] `import type { UnitSpec }` into `proper-noun-core.ts`; verify no runtime cycle.
- [ ] Demote `INSCOPE_PATH_PARTS`/`isInScope` to the fallback branch only; preserved must not be re-included by directory inference.
- [ ] Emit `content_origin` in `extract-unit-specs.md` Step-3 templates + a determination rule (`extract-unit-specs.md:264-353`).

### C — Conditional evidence + reorder
- [ ] Add `requiresProperNounEvidence(contentRoot, specIndex)` to `proper-noun-core.ts`; remove `hasInScopeMarkdown` and its import (`proper-noun-core.ts:140-142`, `content-quality-core.ts:6`).
- [ ] Reorder `runContentQuality`: build `specIndex` before the evidence predicate; pass `specIndex` into the file loop (`content-quality-core.ts:66-76`).
- [ ] Keep `MISSING_INPUT` HALT when an authored qualifying candidate survives (`content-quality-core.ts:103-107`).
- [ ] Add fixtures: authored no-claim + no-evidence → PASS no HALT; authored un-sourced multi-token person + no-evidence → HALT.

### D — Docs + harness
- [ ] Wire `unit_specs_path` into `handoff(name)` conditionally on `fixtures/<name>/unit-specs/` (`run-fixtures.ts:20-32`).
- [ ] Add the authored-vs-preserved same-name fixture pair proving scope actually narrows.
- [ ] Update `proper-noun-source.md` + `run-content-quality.md` for the provenance input, conditional HALT, and the accepted bare-honorific limitation.
- [ ] Resolve the `reference-index.md` → `validation.md` doc tension.

### Verification & regression
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun .claude/skills/test-content-quality/test/run-fixtures.ts` — all existing cases green, new cases pass.
- [ ] No regression to evidence formats (heading+bullet, table, frontmatter business/brand).

## Rebuttal Addendum

Rebutting Codex's independent implementation position. We converge on every load-bearing call — reuse `unit_specs_path`/`UnitSpec`/`buildSpecIndex` over a new manifest, `content_origin` enum with absent→fallback and malformed→`INVALID_UNIT_SPECS`, spec-index-before-evidence reorder, one shared scope helper feeding both the predicate and `validateProperNounSources`, pattern-tightening as the sole non-circular brand repair, and no brand registry (`.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`). The differences are signature-shape and one risk-coverage gap.

**1. Concede: Codex's predicate signature is strictly better — it kills an existing double-walk; mine perpetuates it.** Codex threads the already-discovered `markdownFiles` into `requiresProperNounEvidence(markdownFiles, contentRoot, specIndex, …)`; my `requiresProperNounEvidence(contentRoot, specIndex)` re-walks. Verified against live code: `runContentQuality` already calls `walkMarkdown(contentRoot)` at `content-quality-core.ts:66`, and the *current* `hasInScopeMarkdown` calls `walkMarkdown` a **second** time at `proper-noun-core.ts:140-141`. My re-walking signature reproduces that double traversal; Codex's reuse of line 66's list removes it. I adopt Codex's `markdownFiles`-in signature. This is the one place the peer's shape beats mine.

**2. Hold: non-optional `content_origin: 'authored' | 'preserved' | 'unknown'` over Codex's optional `content_origin?: 'authored' | 'preserved'` (omit-when-absent).** Codex returns the field only when present, leaving `spec.content_origin` `undefined` on legacy specs. The parsed `UnitSpec` has exactly one constructor — `readUnitSpec` is the only producer, called only by `buildSpecIndex` (`.claude/skills/test-content-quality/scripts/content-depth-core.ts:84-96,139-157`) — so normalizing absence to `'unknown'` at that single boundary makes the directory-fallback state a named, representable value instead of a nullable hole every read site must `?.`-guard. The planning decision's own framing is "make the illegal states unrepresentable; enum not boolean" (`issues/open/proper-noun-scope/planning/plan.md` Decision item 2). A three-state discriminated value honors that more directly than an optional-or-undefined; both behave identically at the precedence helper, so this costs Codex nothing to adopt.

**3. Hold, softened: `unitSpecsPath` on the scope helper is redundant decision-state, though not anti-convention.** Codex passes `unitSpecsPath` into `isProperNounFileInScope(filePath, contentRoot, specIndex, unitSpecsPath)` to separate "no `unit_specs_path` → current behavior" from "path present, no match." But `content-quality-core.ts:71` collapses both into one observable: an absent path yields an empty `Map`, so `specIndex.get(rel)` is `undefined` in both cases and the precedence rule sends both to the same directory fallback. The scope decision needs only `specIndex`; threading `unitSpecsPath` adds a parameter that cannot change the outcome — which is exactly the "empty-index equivalence" hazard Codex itself lists under Risks. I concede this is not a convention break: the sibling `validateContentDepth(file, contentRoot, specIndex, unitSpecsPath)` call already passes both (`content-quality-core.ts:76`). So keep the param if mirroring content-depth's signature is wanted for consistency, but it is inert for scope and should not carry precedence logic.

**4. Hold: a single two-alternative `TITLE_PATTERN` over Codex's broad-pattern-plus-downstream-filter.** Codex keeps `TITLE_PATTERN` broad and filters title matches where the honorific "has one token, no credential suffix, and no allowlist context." The "no allowlist context" clause cannot run at predicate time — the evidence requirement is computed at `content-quality-core.ts:67`, *before* the allowlist is built at `:68-69` — so Codex's filter must operate in two modes: token+credential-only inside the predicate, then token+credential+allowlist at validation. That dual-mode candidate definition is the multi-mode branching the brief's complexity posture asks us to avoid. My two-alternative regex (multi-token OR credentialed-single-token) yields one candidate contract applied identically in both places. Codex's genuine gain: a bare evidence-backed `Dr. Lee` stays a candidate and is *validated* against evidence, where mine simply never extracts it. But planning Decision item 6 (user-accepted) only requires bare forms be **not flagged**, not validated — so the extra validation Codex preserves is above the accepted bar, and the simpler single-contract regex meets the decision. If synthesis wants evidence-backed bare forms still validated, Codex's filter is the route — but then the dual-mode subtlety must be made explicit, not implicit.

**5. Gap: Codex underweights the producer-determination no-op risk — my top execution risk.** Codex's Risk #1 is parser robustness (don't invalidate legacy specs); its checklist says "update `extract-unit-specs.md` templates to emit `content_origin`" but never addresses *how prep decides `preserved`*. That is the soft spot: `write-content` prep authors specs only for pages it generates (all `authored`); verbatim-preserved client copy typically has **no** spec at all → empty `get(rel)` → `'unknown'` → directory fallback → still flagged — i.e. the bug persists for exactly the units this issue targets (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`). The consumer/parser/scope/regex changes are fixture-provable in isolation, but the end-to-end operator outcome is only real if prep is given an explicit preserved signal. Codex's plan would correctly land the consumer half while the producer half ships as a no-op for preserved units. Both of us name the "landed-together" same-name fixture as the guard, but only my position ranks closing the prep determination rule as the gating risk. Synthesis must keep it that way.

Net: take Codex's `markdownFiles`-in predicate signature; keep my non-optional three-state `content_origin`, single-contract regex, and scope helper that decides on `specIndex` alone; and carry my producer-determination risk forward as the top execution hazard rather than Codex's parser-validity framing.

## Addendum Log

- Independent implementation position written against the approved `planning/plan.md` decision and live framework surfaces (`content-depth-core.ts`, `content-quality-core.ts`, `proper-noun-core.ts`, `run-fixtures.ts`, `extract-unit-specs.md`, and the five existing `proper-noun-fail/ambiguous` fixtures). Verified the person-pattern tightening is regression-safe against every existing failing fixture and that the default fixture handoff supplies no `unit_specs_path`. Rebuttal pending Codex's independent position.
- Rebuttal addendum written against Codex's independent position (Codex's pending rebuttal not read). Re-confirmed three live-code claims this turn against `content-quality-core.ts:66-71` and `proper-noun-core.ts:140-141`: the existing double-walk, the empty-index equivalence, and the predicate-precedes-allowlist ordering. Conceded Codex's `markdownFiles`-in predicate signature (removes the double-walk); held the non-optional three-state `content_origin`, the single two-alternative `TITLE_PATTERN`, and the `specIndex`-only scope decision; flagged that Codex underweights the producer-determination no-op risk.
