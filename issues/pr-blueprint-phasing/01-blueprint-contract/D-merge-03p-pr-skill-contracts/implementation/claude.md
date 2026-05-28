# Position

I largely endorse the corrected zero-writers brief, with one correction the live surfaces force: the one new skill (`dev-build-styled-pdf`) has **no rendering engine available today**, which reshapes both its contract and the create-vs-defer decision. This position resolves all four Open Execution Decisions against the live framework surfaces.

Headline: **build nothing in this leaf.** This is the *contract* leaf of the contract phase (`01-blueprint-contract`); its acceptance surface is an accepted skill contract, not a working skill. Finalize the name, shape, inputs/outputs, and the engine-gap finding here; defer creation to the leaf that first exercises the skill.

Load-bearing discovery: `connectors/browser-automation` (the shared connector wrapping `browser-core`) renders **PNG/JPEG only** — its Render path (`render_html`, `capture_creative`) takes `--format png|jpeg` and has no PDF output (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`). So "no markdown -> PDF renderer exists" holds in a stronger sense than the brief states: the framework's rendering primitive itself cannot emit PDF. `dev-build-styled-pdf` cannot be built until that gap is closed.

# Recommended Direction

**Decision 1 - Scope of this leaf: finalize the contract, defer creation.**

- Phase 01 is "Blueprint contract" and its barrier is "skill contracts must be accepted before prompted workflow leaves hard-pin handoff names" (`issues/pr-blueprint-phasing/SERIES.md`). A name + shape is sufficient to hard-pin; a working skill is not required.
- The skill's real inputs are set downstream of this wave: the approved press-release markdown shape and the `seo/deliverables/pr/` output path come from `02p-pr-artifact-contracts` and phase-02. Building now means building against unsettled inputs.
- Create the skill in `08p-pr-press-release` (the first and only consumer of the rendered PDF); verify it in `13s` integration. Refine the open decision's "here vs `13s`" framing: `08p` is the truer build site because it consumes the output; `13s` is the integration verifier, not the builder.

**Decision 2 - Research-bundle QA gate: reuse `test-audit-deliverable`, no new skill.**

- `test-audit-deliverable` is the framework's generic rule-pack-driven deliverable validator. The research bundle (source ledger + method + findings) is a new deliverable *class*, which is exactly what a new rule pack under its `libraries/rules/` is for — the existing extension point.
- A standalone `test-audit-research-bundle` would duplicate the audit harness (`checks/universal`, `reporting/qa-report`) for one artifact class; the Standard Review Sequence forbids that parallel path when an existing primitive covers the need.
- The rule-pack authoring is owned by `07s-pr-research-qa`, not this leaf. This leaf only records that no new skill is created for the research-QA gate.

**Decision 3 - Extraction wiring: reuse the existing shared connector; no new skill and no new connector.**

- `connectors/browser-automation` already exposes `eval` ("read structured data from the page") and `html` (element outerHTML) (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`). Pulling ChatGPT's returned markdown blocks is an `eval`/`html` call against the live tab — already covered.
- Extraction therefore needs neither a new top-level skill nor a new connector subroutine. The deliverable/recording leaves (`08p`/`09p`/`10p`/`11p`) invoke the existing connector. This leaf records that; concrete invocation is phase-03/`11p` work.

**Decision 4 - Naming: add `pdf` to the allowlist; rename is the fallback.**

- `pdf` is the same class of widely-recognized abbreviation as the existing allowlist entries (`ia, qa, e2e, seo, ui, ux, api, db, ci, ga4, gtm`) (`.claude/docs/naming-convention.md`). The non-abbreviated alternatives ("document", "print-ready") lose the precise deliverable class.
- Verb `build` is correct and has precedent (`dev-build-astro`). The one-line allowlist edit rides with skill creation at `08p`. Fallback, if a reviewer rejects expanding the shared allowlist: a precise non-abbreviated object keeping `build`.
- The *name* is decided here so phase-02 can hard-pin it; the *edit* lands when the folder is created (the skill-shape scanner only checks real skill folders, so a referenced-but-unbuilt name does not trip it).

**The `dev-build-styled-pdf` contract (recorded here, built at `08p`):**

- Input: approved press-release markdown + resolved design system. Output: `{client}-press-release-mm-dd-yyyy.pdf` under `seo/deliverables/pr/`.
- Engine: author styled HTML, then render to PDF. Lowest-net-complexity engine path is to extend `browser-core`'s render path with a `print_pdf` op (Chrome CDP `Page.printToPDF`), reusing the framework's existing rendering primitive rather than adding a parallel PDF library. This is a `browser-core` script change and a prerequisite the build leaf must close first.
- Shape: `context: fork`, `disable-model-invocation: true`, `allowed-tools` without `Agent`/`Task`, `output-type: artifact`, declared `inputs.required[]`, required `kit/quickref.md`, Validation Checklist with output-existence + no-placeholder checks (`.claude/workflow/skill-shape-contract.md`).
- Single deliverable class (styled PDF) and one reason to change (render engine + design-system gate) — passes the skill gates.

# Risks

1. **(High) No PDF engine exists.** `browser-core` renders PNG/JPEG only; there is no PDF output anywhere in the framework. `dev-build-styled-pdf` is unbuildable until this is closed. Smallest safe fix: resolve the engine before `08p` builds the skill — preferably a `print_pdf` op on `browser-core` (CDP `Page.printToPDF`). Verify: a round-trip test rendering known HTML to a PDF on disk. This is the strongest reason to defer creation out of this contract leaf.
2. **(Med) Building against unsettled inputs.** Creating the skill here hard-codes a press-release markdown shape and output path that `02p`/phase-02 have not finalized — guaranteed rework. Fix: defer creation (Decision 1). Verify: the `02p` artifact contract is accepted before `08p` builds.
3. **(Med) Allowlist edit is a shared-doc change.** Adding `pdf` to `.claude/docs/naming-convention.md` affects all skills. Low blast radius (additive) but it is governance. Fix: scope the edit to the creating leaf and record the rename fallback. Verify: `bun run skills:scan` passes on the new folder.
4. **(Low) Phantom-name window.** Phase-02 references `dev-build-styled-pdf` for waves before it exists. Acceptable: a contract name is a forward reference; mark consuming phases advisory/missing until the skill lands (the brief's Rollout Notes already say this). Verify: `13s` confirms the reference resolves.

# Simpler Alternative

The brief is already near-minimal. The only further simplification: if a reviewer wants zero framework-doc edits, drop the allowlist change and name the skill with a non-abbreviated object keeping `build` (Decision 4 fallback). That removes the shared-doc touch entirely at the cost of a less obvious name. I do not recommend it — `pdf` belongs in the allowlist — but it is the strictly smaller-footprint option.

# Checklist

### This leaf (contract only)

- [ ] Record the `dev-build-styled-pdf` contract: input, output path, single deliverable class, one reason to change, shape requirements.
- [ ] Record the engine gap (`browser-core` = PNG/JPEG only) and the recommended `print_pdf` / `Page.printToPDF` resolution as an `08p` prerequisite.
- [ ] Resolve Decision 1: creation deferred to `08p`; verification at `13s`.
- [ ] Resolve Decision 2: research-bundle QA reuses `test-audit-deliverable` via a rule pack; authoring owned by `07s`.
- [ ] Resolve Decision 3: extraction reuses existing `connectors/browser-automation` (`eval`/`html`); no new skill/connector.
- [ ] Resolve Decision 4: add `pdf` to the allowlist (edit rides with `08p`); record the rename fallback.
- [ ] Hand the resolved name `dev-build-styled-pdf` to phase-02 before it hard-pins handoff identifiers.
- [ ] Flag reference-index registration of the new skill as an `08p`/merge obligation.

### Regression / preservation

- [ ] No writing skill is created.
- [ ] No new top-level skill is created in this leaf.
- [ ] `test-content-quality` / `test-audit-deliverable` not broadened beyond documented scope.
- [ ] `connectors/browser-automation` not modified by this leaf.
- [ ] Existing `dev-build-*` skills unchanged.

### Deferred to creating leaf (`08p`)

- [ ] Resolve the PDF engine before scaffolding the skill.
- [ ] Scaffold to skill-shape (frontmatter, `kit/quickref.md`, `inputs.required[]`, Validation Checklist, design-system gate + operator HALT, logo/color evidence on agent-derived branding).
- [ ] Run `bun run skills:scan` / `bun run framework:verify`.
- [ ] Land the allowlist edit (or rename fallback) atomically with the folder.
- [ ] Register in `.claude/docs/reference-index.md`.

## Rebuttal Addendum

Responding to Codex's independent implementation position. We converge on the load-bearing premise (zero writing skills; framework orchestrates/extracts/renders; one new skill = the press-release PDF renderer; controlled verb `build`; no new top-level skill for extraction; `13s` is the wrong creation site). Four points of engagement, highest-impact first.

**1. Concede Decision 2 (research-bundle QA) to Codex — my rule-pack path does not fit the live harness.** My independent position proposed a new rule pack under `test-audit-deliverable/libraries/rules/` treating the research bundle as a new deliverable class. The live contract refutes this. `test-audit-deliverable` requires `target_skill` resolving to a real `.claude/skills/[target_skill]/SKILL.md` and HALTs in Step 2 when the category cannot be derived from a skill prefix; Phase 1 reads the target skill's Output/Validation Checklist/Quality Criteria, and Phase 3 audits the deliverable against *that skill's* Quality Criteria. Its rule packs are category(=skill-prefix)-keyed (`libraries/rules/[category].md`; the nine packs map 1:1 to the nine prefixes), and `subroutines/checks/category-rules.md` structures every pack as "Universal Rules (apply to all [category] skills)" + "When `target_skill = [skill-name]`". The research bundle is ChatGPT-authored — no framework skill, therefore no `target_skill` and no category. Force-fitting it would require a fake `target_skill` or a synthetic tenth category, both of which clash with the harness contract. Codex's read is correct: this is a quiet contract mismatch. I retract the rule-pack recommendation and adopt Codex's path — the research-QA judgment is a ChatGPT-UI prompt, and the framework-side gate is a small set of deterministic checks (QA-verdict presence, source-ledger presence, placeholder absence, calculated-finding status) owned by `07s-pr-research-qa`, not `test-audit-deliverable`.

**2. Decision 1 (create now vs defer): hold defer — to `08p`, not `13s` — because the engine gap is decisive.** Codex's create-now rests on the series barrier wanting a real surface over an advisory name. Advisory-state is undesirable, agreed, but creating the skill in this contract leaf does not escape it. Codex's own position concedes there is "no PDF-producing skill or operation surfaced by `browser-core`"; the live render path is PNG/JPEG only (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`, Render `--format png|jpeg`). A skill whose Validation Checklist must carry an output-existence check (`.claude/workflow/skill-shape-contract.md`) cannot satisfy its own contract with no engine: create-now yields either a runtime-hollow folder that fails its first `08p` invocation, or it silently drags a `browser-core` `print_pdf` (CDP `Page.printToPDF`) engine build into a contract leaf — past the brief's complexity posture ("add only `dev-build-styled-pdf`"). `skills:scan`/`framework:verify` pass on a shape-valid but non-functional folder, giving false confidence. Compounding this, the skill's `inputs.required[]` and output path depend on the press-release markdown shape and `seo/deliverables/pr/` path that `02p`/phase-02 have not finalized — building `SKILL.md` now bakes in rework. Smallest safe fix: record the name + shape + I/O contract here (all the barrier needs to hard-pin), create the folder at `08p` where the engine prerequisite resolves alongside its first consumer, verify at `13s`. We agree `13s` is the wrong creation site; the real fork is create-here vs create-at-`08p`.

**3. Decision 4 (naming): move to Codex/Merged — decide a compliant-on-arrival name now; make the `pdf` allowlist edit independent hygiene, not a barrier dependency.** Codex's strongest point lands: hard-pinning `dev-build-styled-pdf` makes every phase-02 handoff depend on a not-yet-approved edit to `.claude/docs/naming-convention.md`; if that shared-doc edit is contested, the barrier eats a cascade rename. `dev-build-press-release-document` is compliant on arrival — controlled verb `build`, no banned token, within the 2-4-token post-prefix limit (`.claude/docs/naming-convention.md`) — and is exactly my own stated fallback. I concede the cascade risk and adopt a compliant name as the hard-pinned identifier. I keep one element of my position: still add `pdf` to the allowlist downstream as independent hygiene (same class as `seo`/`api`/`ui`; unblocks any future `*-pdf` skill), but decouple it from the critical path so the barrier never waits on it. Net: compliant name now (Codex), allowlist edit later as non-blocking cleanup (Claude). One weak caveat against Codex's name — it couples the renderer to a single deliverable — but under YAGNI and the single-deliverable-class gate that coupling is acceptable and does not change the call.

**4. Decision 3 (extraction): converged; I only tighten it.** We agree — no new top-level skill; browser-core via a connector. The sharpening: the extraction capability already exists — `.claude/skills/_shared/subroutines/connectors/browser-automation.md` exposes `eval`/`html` (Codex's position acknowledges "eval/html extraction" already lives in the adapter), so no new connector capability is needed. Whether a consuming leaf wires it through the shared connector or a thin skill-local connector subroutine (pattern: `connectors/browser-core-verify.md`) is a per-leaf detail for `11p`, not new framework surface. This leaf only records that extraction is covered.

Net for synthesis: I concede Decision 2 fully to Codex, move Decision 4 to Codex/Merged, hold Decision 1 (defer creation to `08p`; engine gap decisive), and Decision 3 is converged. The single open fork is Decision 1's create-here-vs-`08p` timing.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Wrote independent Claude implementation position against the corrected zero-writers brief. Resolved all four Open Execution Decisions (defer creation to `08p`; reuse `test-audit-deliverable` for research-bundle QA; reuse existing `connectors/browser-automation` for extraction; add `pdf` to the allowlist). Surfaced the load-bearing engine gap: `browser-core` renders PNG/JPEG only, so `dev-build-styled-pdf` is unbuildable until a PDF render path (CDP `Page.printToPDF`) is added.
- 2026-05-28: Wrote Claude implementation rebuttal addendum against Codex's independent position. Conceded Decision 2 (research-bundle QA) to Codex on live-surface evidence (`test-audit-deliverable` is target-skill/category-keyed and HALTs without a resolvable `target_skill`, so it cannot audit a skill-less ChatGPT-authored bundle); moved Decision 4 (naming) toward Codex/Merged (adopt a compliant-on-arrival name to de-risk the phase-02 hard-pin, decouple the `pdf` allowlist edit as non-blocking hygiene); held Decision 1 (defer creation to `08p`, engine gap decisive, refined to defer-to-`08p` not `13s`); confirmed Decision 3 converged. Leaf stays `I-draft` pending Codex's rebuttal addendum.
