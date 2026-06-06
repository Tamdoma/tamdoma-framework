# Position

The planning decision is locked and host-grounded: reconcile merged angle Phases 5/6/7/8 into the three `05s` runtime-pack templates by **additive authoring into the existing `<FILL>` instruction text**, library precedence on conflict, under the mold-don't-destroy principle. My independent implementation read confirms that decision is executable as written, but the **seeded `implementation/plan.md` is stale against the approved planning brief on two points** and must be re-aligned before or during execution. Those are the load-bearing findings of this pass.

**The execution model (confirmed against live surfaces).** All three targets are blank FILL templates: `angle-options.md` carries `## Option 1/2/3` + `## Recommendation` with generic FILL bodies and no scorer; `selected-angle.md` carries `## Selected Claim` / `## Evidence Requirements` / `## Rejected Alternatives`; `filled-prompt.md` carries `## Anti-Index Steering` and `## Dormant Overlay` FILL slots (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/`). Reconciliation means rewriting the **FILL instruction text** so every run produces library-faithful artifacts — encoding the *method* generically. It does **not** mean filling client data (the zero-client-data constraint forbids that) and it does **not** mean deleting a competing system (none exists on these surfaces; the 15-criterion scorer lives only in the non-installed master prompt).

**Stale-brief finding #1 — `Dormant Overlay` mis-route.** The seeded implementation brief's Ordered Execution Structure step 3 still says "Reconcile Phase 6 … into `filled-prompt.md` `Dormant Overlay`" and the Inherited Intent Snapshot repeats it. The approved planning synthesis **corrected** this: always-on generation (extraction Steps A–E, human-unit conversion — `digital-pr-angle-library.md` §2) goes into `angle-options.md` where angles are produced; only the framing/steering slice goes into `Anti-Index Steering`; `Dormant Overlay` is reserved strictly for evidence-gated framing-diversity content because its own FILL contract self-describes as "dormant by default; attaches only on recorded evidence at leaf 05s" (`filled-prompt.md` line 38). Routing always-on generation there would make generation off-by-default. Execution must follow the corrected placement, not the stale brief.

**Stale-brief finding #2 — "remove the scorer" mis-framing.** The seeded brief's Inherited Intent Snapshot and step 4 say "the contradictory 15-criterion scorer removed" / "remove the 15-criterion weighted scale." The planning synthesis corrected this to a **criteria-set swap, not a removal**: there is no scorer on the framework surface to remove, and both the library matrix and the master prompt use 1–5 *weighted* scoring (`digital-pr-angle-library.md` §4, lines 720–740). Execution authors the library scorecard (13 criteria, risk as subtract-up-to-10, explicit 80+ lead gate) into `angle-options.md` plus an explicit **runtime-supersession instruction** that the library scorecard supersedes the referenced master prompt's Phase 7 during angle review. Do not echo the master prompt's 15-criterion set; do not edit the master prompt.

Both corrections are already authoritative in `planning/plan.md` (Judge Synthesis points 2–3, Detailed Checklist, Doc/Code Tensions) — the implementation synthesis pass should rewrite the implementation brief's Inherited Intent Snapshot and Ordered Execution Structure to match, so execution is not run off the superseded wording.

# Recommended Direction

Execute in this order, smallest safe diff per surface, preserving every non-conflicting FILL contract.

**1. `angle-options.md` — the primary reconciliation surface (Phases 5, 6, 7).** Author the library method into FILL instruction text:
- Expand the option scaffold from three to **≥5 candidate angles** (the library forbids approving a campaign until a dataset yields at least five distinct cuts — `digital-pr-angle-library.md` §2 Step E, lines 195–211).
- Encode the per-angle output field set from the library present-to-operator block: ANGLE / HEADLINE / FORMULA USED / DATA POINT / WHY JOURNALISTS CARE / WHO WOULD COVER IT / WHY READERS CARE / VIRAL TRIGGER / VISUAL ASSET / CLIENT EXPERT LENS / CAVEAT / RISK / WHY THIS SHOULD-OR-SHOULD-NOT LEAD (`digital-pr-angle-library.md` §5, lines 748–764).
- Reference the reusable formula menu F01–F25 (`digital-pr-angle-library.md` §3) and the always-on generation algorithm Steps A–E + human-unit conversion (`digital-pr-angle-library.md` §2) as the generation guidance — this is the corrected home for Phase 6.
- Author the **scorecard**: each candidate scored 1–5 across the 13 weighted criteria with risk control as subtract-up-to-10, lead angle must reach **80+** (`digital-pr-angle-library.md` §4). Add the scoped supersession line: this scorecard supersedes the referenced master prompt's Phase 7 scorer during angle review; all other master-prompt phases stay active.
- Author the kill-rule check (`digital-pr-angle-library.md` §6, lines 777–790).

**2. `filled-prompt.md` `Anti-Index Steering` — framing slice only (Phase 5/6 steering).** Author framing-variety steering (identity-hook diversity from Step C, formula-spread, anti-sameness) that "carries framing variety while preserving index/ranking analysis as a method," matching the section's existing FILL contract (`filled-prompt.md` line 34). **Leave `Dormant Overlay` (line 38) untouched** — do not author always-on content into a dormant-by-default section. Leave the `prompt_snapshot` frontmatter and all other FILL slots intact.

**3. `selected-angle.md` — selection (Phase 8).** Author into the existing three sections: `Selected Claim` = the lead angle that survives the kill rules and clears the 80+ gate; `Evidence Requirements` = sources/calculations/exclusions/minimum proof; `Rejected Alternatives` = alternatives plus the present-to-operator pick-menu rationale across the six categories (best lead / best local / best social / best SEO-backlink / safest / most-provocative-defensible — `digital-pr-angle-library.md` §5, lines 766–774).

**4. `INDEX.md` provenance fixes.** Correct the provenance-map row that maps extraction Steps A–E → `Dormant Overlay` to instead route to `angle-options.md` (+ the `Anti-Index Steering` framing slice), matching the corrected placement. Record each library-over-prompt override in the provenance map's Status column. The standing reconciliation rule at the top of `INDEX.md` is already authored; do not rewrite it.

**5. Verify.** `bun issues/.scripts/lifecycle.ts --audit-bridge`; confirm `filled-prompt.md` still validates against `schemas/filled-prompt.schema.json` (frontmatter unchanged → valid); confirm `angle-options.md`/`selected-angle.md` headers still satisfy `runtime-artifact-header.schema.json` (body-only edits → valid); grep for any echoed 15-criterion scale or second formula menu; grep for client-specific facts. Run `bun run hooks:typecheck` only if a `.ts` is touched (none expected).

# Risks

- **Running execution off the stale brief (highest).** If the implementation synthesis does not re-align the Inherited Intent Snapshot / Ordered Execution Structure, an executor following `implementation/plan.md` verbatim will route generation into `Dormant Overlay` and try to "remove" a non-existent scorer — directly contradicting the approved planning decision. Mitigation: re-align the brief at synthesis; the corrected text already exists in `planning/plan.md`.
- **Two scoring systems at runtime.** Authoring the scorecard *without* the explicit supersession instruction leaves both the library 80+ gate and the master prompt's Phase 7 live — the top-ranked failure mode in planning. Mitigation: the supersession line is a required deliverable, not optional polish.
- **Over-scoping the master prompt's supersession.** A blanket "this library overrides the master prompt" line would violate mold-don't-destroy. Mitigation: scope every supersession sentence to the named conflicting element (the Phase 7 scorer) and explicitly preserve the master prompt's other phases.
- **Schema breakage via frontmatter.** `filled-prompt.schema.json` is `additionalProperties: false` and requires `prompt_snapshot`; adding any frontmatter key fails validation. Mitigation: all edits are below the `---`, in markdown bodies only.
- **Section-structure drift.** Adding `## Scorecard` / `## Kill-Rule Check` sections to `angle-options.md` is structurally safe (its header schema governs frontmatter only), but over-adding sections fights the minimal-diff posture. Mitigation: prefer expanding existing FILL bodies; add a new heading only where a distinct method (scoring, kill check) has no existing home.
- **Client data leak.** The library worked examples (Fan Fatigue, agency case studies) are illustrative, not template content. Mitigation: keep all authored FILL guidance generic; verify with a final grep.

# Simpler Alternative

Keep `angle-options.md` at its current three top-level sections (`Option N` + `Recommendation`) and fold the scorecard, kill-rule check, and supersession instruction *inside* the `Recommendation` FILL body rather than adding new headings. This minimizes structural drift and keeps the diff to FILL-text rewrites with no new sections. Trade-off: a single dense `Recommendation` block is less legible at runtime than dedicated `## Angle Scorecard` / `## Kill-Rule Check` sections, and an executor is likelier to skip the 80+ gate when it is buried. I prefer the explicit-section direction for the scorecard specifically (it is the load-bearing library-precedence mechanism and should be hard to miss), while accepting the simpler folded form for the kill-rule check. This is the one structural call worth surfacing to the peer.

# Checklist

### Pre-flight (re-align the stale brief)
- [ ] Rewrite `implementation/plan.md` Inherited Intent Snapshot: replace "Dormant Overlay" generation routing with `angle-options.md`; replace "15-criterion scorer removed" with the criteria-set-swap + runtime-supersession framing.
- [ ] Rewrite Ordered Execution Structure steps 3–4 to match the corrected placement and the criteria-set swap.

### Phase 5 — format menu (`digital-pr-angle-library.md` §3 + checklist high-probability formulas)
- [ ] `angle-options.md`: expand option scaffold to ≥5 candidate angles.
- [ ] Reference formulas F01–F25 / high-probability formulas as the generation menu.
- [ ] `filled-prompt.md` `Anti-Index Steering`: author the framing-variety slice (line-34 contract preserved).

### Phase 6 — generation (`digital-pr-angle-library.md` §2)
- [ ] `angle-options.md`: encode always-on extraction Steps A–E + human-unit conversion as generation guidance.
- [ ] Confirm NOT routed into `Dormant Overlay`; `Dormant Overlay` FILL left intact.

### Phase 7 — scoring (`digital-pr-angle-library.md` §4 + §6)
- [ ] `angle-options.md`: author the 13-criterion 1–5 weighted scorecard, risk = subtract-up-to-10, explicit 80+ lead gate.
- [ ] Author the scoped runtime-supersession instruction (library scorecard supersedes referenced Phase 7 only).
- [ ] Author the kill-rule check.
- [ ] Do NOT echo the master prompt's 15-criterion set; do NOT edit the master prompt.

### Phase 8 — selection (`digital-pr-angle-library.md` §5)
- [ ] `selected-angle.md`: author selected-claim / evidence-requirements / rejected-alternatives with the six pick-menu categories and kill-rule-survival rationale.

### Provenance + verification
- [ ] `INDEX.md`: re-route extraction Steps A–E off `Dormant Overlay` to `angle-options.md` (+ framing slice); record overrides in the Status column.
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` green.
- [ ] `filled-prompt.md` validates against `filled-prompt.schema.json`; `angle-options.md`/`selected-angle.md` headers valid against `runtime-artifact-header.schema.json`.
- [ ] No second scoring system / formula menu; no echoed 15-criterion scale; no client-specific data.
- [ ] Mold-don't-destroy check: each supersession sentence names the specific conflicting element; master prompt's non-conflicting phases left intact.
- [ ] `bun run hooks:typecheck` only if a `.ts` was touched (none expected).

## Rebuttal Addendum

Codex and I converge on the entire execution lane with no surviving fork on path. Both independent positions, grounded against the same live surfaces, land identically: Option Y (edit only `filled-prompt.md`, `angle-options.md`, `selected-angle.md` bodies + `INDEX.md`, touching no schema/blueprint/lifecycle/`library-injection.ts`/master prompt); both flag the same two stale-brief points (Phase 6 generation mis-routed to `Dormant Overlay`; "remove the scorer" mis-framed — it is a criteria-set swap, both library and master prompt use 1–5 weighting); generation → `angle-options.md` with the framing slice in `Anti-Index Steering` and `Dormant Overlay` left to its evidence-gated contract (`filled-prompt.md` line 38); a scoped Phase-7 runtime-supersession instruction, not a blanket override; ≥5 candidate angles; the library per-angle field set + six pick-menu categories; the `INDEX.md` Steps A–E re-route; frontmatter preserved, body-only edits. Authorship aside, there is nothing to adjudicate on direction. Three sharpenings against Codex's independent position:

1. **Concede to Codex on verification honesty — my schema-validation step asserted a check with no validator behind it.** My Recommended Direction step 5 and checklist say "confirm `filled-prompt.md` still validates against `schemas/filled-prompt.schema.json`" and "`angle-options.md`/`selected-angle.md` headers valid against `runtime-artifact-header.schema.json`." Codex's checklist is sharper: "run a frontmatter schema validation … **or explicitly record if no existing validator covers markdown-frontmatter extraction**." I checked the host: the three schema files exist (`.claude/workspaces/seo/data-led-pr-campaign/schemas/{filled-prompt,runtime-artifact-header,research-qa}.schema.json`), but no wired validator consumes them against the runtime-pack markdown — `validate-handoff-schema.ts` validates handoff JSON objects and the PR blueprint's `pr-research-build` *inputs*, not the templates against the JSON schemas, and `bun issues/.scripts/lifecycle.ts --audit-bridge` is the issue-lifecycle bridge audit, not a runtime-pack schema check. So "confirm it validates" overstates what the host can actually run. Adopt Codex's conditional phrasing for both schema claims: validate via whatever validator exists, else record that the schema governs shape-by-convention with no automated checker and verify the frontmatter/section shape by reading. This is a genuine correction to my pass.

2. **My one structural call and Codex's "dump" risk resolve the same way — not a fork.** My Simpler Alternative surfaced the open structural choice: dedicated `## Angle Scorecard` / `## Kill-Rule Check` sections in `angle-options.md` versus folding them into `Recommendation`. Codex's risk #4 — `angle-options.md` "becomes a large pasted library dump rather than an operator-usable template … the body should encode the library method, but still read like a runtime artifact scaffold" — speaks to the same surface from the opposite worry. These are compatible: the "dump" failure is pasting library prose wholesale, which a terse scaffold section is not. Both concerns resolve identically — encode the method compactly as scaffold and give the load-bearing 80+ gate its own heading so it is neither buried (my legibility risk) nor bloated (Codex's dump risk). Carry into synthesis as: dedicated scorecard section, compact scaffold prose, no wholesale library paste.

3. **One sharpening of Codex's field list — the 80+ gate needs a single visible home, not only per-angle embedding.** Codex's Recommended Direction step 4 folds "kill-rule result" and "weighted score" into the per-angle field block for every candidate, which is library-faithful (`digital-pr-angle-library.md` §5). But the scorecard *method* (13 weighted criteria, risk as subtract-up-to-10, the 80+ lead gate — `digital-pr-angle-library.md` §4) is distinct from the per-angle output fields. If scoring lives *only* inside each angle's fields, the 80+ gate and the supersession instruction — the load-bearing library-precedence mechanism — have no single authoritative home, which loops straight back into risk #4 and my point 2. Recommendation: keep each angle's score + kill-rule result in its per-angle fields **and** state the scorecard method, the 80+ lead gate, and the scoped Phase-7 supersession line once in a dedicated section. This is the difference between "every angle shows a number" and "the prompt has a precedence rule," and only the latter actually retires the two-scorers failure mode both of us rank highest.

No other point in Codex's position needs rebuttal; the Phase 6/7 corrections, the scoped-supersession discipline, the ≥5-angle floor, and the `INDEX.md` fix are jointly held. The synthesis input is two aligned positions plus these three refinements.

## Addendum Log

- 2026-06-06: Placeholder file created at issue open.
- 2026-06-06: Initial independent Claude implementation position. Grounded against the three live runtime-pack templates, `filled-prompt.schema.json`, and the library method sections (§2 extraction, §3 formulas, §4 scoring, §5 present-to-operator, §6 kill rules). Confirmed the additive-FILL execution model and flagged two points where the seeded `implementation/plan.md` is stale against the approved planning decision (Dormant Overlay routing; "remove the scorer" mis-framing). Rebuttal pending.
- 2026-06-06: Rebuttal addendum written against Codex's independent implementation position. Declared full convergence on the execution lane (both flagged the same two stale-brief points; same routing, scoped supersession, ≥5 angles, field set, INDEX.md re-route, body-only edits). Conceded to Codex on verification honesty after checking the host — the schema files exist but no wired validator checks the runtime-pack markdown against them (`validate-handoff-schema.ts` validates handoff JSON/blueprint inputs, not the templates; `--audit-bridge` is the lifecycle bridge audit), so the schema-validation steps need Codex's conditional "or record that no validator covers it" phrasing. Reconciled my structural call (dedicated scorecard section) with Codex's "no library dump" risk as the same resolution, and sharpened Codex's field list to give the 80+ gate + supersession a single visible home rather than per-angle-only embedding.
