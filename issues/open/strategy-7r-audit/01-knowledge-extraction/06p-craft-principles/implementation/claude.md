# Position

This is the implementation phase for `06p-craft-principles`. Planning is synthesized and approved; I inherit its three settled decisions verbatim and do **not** re-open them (four craft docs as four files; one thin `report-build-method.md` that references rather than restates `report-structure.md`; one principle `principles-intel.md` in `_principles/`). My job here is the execution contract: the exact, ordered, byte-level extract/strip/rephrase operations, grounded against the live source and target.

The leaf is a knowledge-copy job with **four near-verbatim lands** and **two surgical transforms**. Most of it is a straight copy; the real work is concentrated in two files.

**Landing homes confirmed against live target:**
- Target `.claude/skills/_shared/libraries/` exists and lacks all four craft docs (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`) — confirmed by directory listing.
- Target `.claude/skills/_principles/` owns eight principle files and lacks `principles-intel.md` — confirmed by listing + `ls` miss.
- The five target-owned principles `arch/design/dev/test/write` are byte-identical to source — confirmed by `diff -q` (IDENTICAL ×5) against `.claude/skills/_principles/`. Workstream C is one file, as decided.

**Four near-verbatim lands (no transform needed — grounded):**
- `conversion-copy.md` (source 2,943 B) carries Rule of One, VOC two mirrors, awareness→report-depth (G4), Seven Sweeps, Discipline; sibling refs `resonance-model.md` / `relatability-model.md` only; **no engine/script-naming line present** (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/conversion-copy.md`). It is already the 7R digest — it does not embed the canon `joanna-wiebe-methodology.md`, so "keep only the digest" needs no edit, only a non-copy of the canon file.
- `seo-conversion-manual.md` (source 3,494 B) carries core philosophy, the 12 principles, the master formula (G6), and the 7-point paragraph check with thresholds (G5: 7/7 keep · 6/7 minor polish · 5/7 rewrite recommended · ≤4/7 rewrite required; checks 1–2 non-negotiable); sibling refs `usability-readability.md`; **no engine/script-naming line** (`.../_shared/libraries/seo-conversion-manual.md`).
- `usability-readability.md` (source 2,676 B) carries readability hard limits, NN/g scannability, Krug, the Nielsen 10-heuristic 0–4 rubric (G10); sibling refs `relatability-model.md` / `resonance-model.md` / `seo-conversion-manual.md`; **no engine/script-naming line** (`.../_shared/libraries/usability-readability.md`).
- `principles-intel.md` (source 1,897 B) is plain doctrine prose (7 principles: capability-registry-first, graceful degradation, provenance+timestamp, direct-vs-indirect, secrets-at-dispatch, hypothesis-with-label, reason-from-parsed-brief). Principle #5 names the `{ secret_env: "NAME" }` binding and `process.env` as **doctrine**, not as executable machinery — it lands verbatim, engine-free, no strip (`.../_principles/principles-intel.md`).

**Two surgical transforms (where the work is):**

*Transform 1 — `report-structure.md` visual-shell rephrase.* The inherited Decision named two strip locations (§Form & craft, §Trust-signal row). Live grounding finds **three** Tamdoma-visual-shell touchpoints in `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`:
- **Line 16** (§7 "Who you can become", spine list): "The identity panel is a **client slot** (`.client-zone`) inside the Tamdoma shell." — a third, in-spine visual-shell reference the planning estimate did not list.
- **Line 86** (§Trust-signal placement table row): "...near the offer/CTA | the Tamdoma military shell + craft of the report itself (the medium proves the rigor)" — visual shell braided with the in-scope G9 method clause.
- **Line 91** (§Form & craft): "Visual: the **Tamdoma military/HUD shell** is the fixed delivery skin (green-on-black telemetry, mono labels)... See `_shared/brand/tamdoma-brand.md`. The shell proves Tamdoma's rigor..." — the full visual-shell detail plus the only `tamdoma-brand.md` pointer in the file.

The G9 method clause to **preserve** is line 90: "The report **itself** is the strongest trust signal: a flawless, fast, hand-crafted document proves the craft (old-brain). Medium is the message." Lines 92 (charts), 21 and 36 (the "7R Tamdoma Framework" *methodology* branding — in-scope named IP, not the visual shell) all stay. The branding requirement on line 36 is the anchor `report-build-method.md` references, confirmed present.

Leaving line 16 untouched would leave a dangling visual-shell reference, which the Workstream D verification ("confirm the brand shell is not preserved as a dangling ref") forbids. So I recommend the rephrase cover **all three** locations, not two.

*Transform 2 — `report-build-guide.md` → `report-build-method.md` method/machinery split.* Grounded the full guide (10,136 B) and `dev-build-report/SKILL.md` (15,058 B). The non-overlapping method to carry is exactly three blocks; everything else is machinery or already-owned-by-`report-structure.md`:

| Source passage | Disposition |
|---|---|
| Guide §"Inputs → sections (synthesis map)" (deliverable→section table + "SEO is one slice" + "render honestly / never fabricate") | **CARRY** — the synthesis map |
| Guide §"Pricing & services catalog" steps 2–4 (named service lines: Google Ads · Meta Ads · Authority & PR · Agentic Automation · Web/Jamstack · Ecommerce/Headless · Growth Factory; no-organic-SMM rule; funnel coverage Discover/Capture/Convert/Trust; gap→offer ranked by impact×effort; ROI framing; "never expose internal module IDs") | **CARRY** — services-catalog doctrine (offer-derivation/ROI *method* only) |
| SKILL.md Step 4 language clause (lines 123–124): "write ALL report copy in `report_language`... keep verbatim VOC quotes in their original tongue but translate the framing" | **CARRY** — the report-language rule (sourced from SKILL.md, **not** the guide) |
| Guide §"Pricing & services catalog" step 1 — `bun .claude/skills/_shared/intel/office-extract.ts` (SKILL Step 3) | **STRIP** — pricing extraction code |
| Guide §"Pre-ship checklist" — `bun .claude/skills/dev-build-report/scripts/report-qa.ts` (SKILL Step 5) + HTML validation list | **STRIP** — report-QA script + assembly QA |
| Guide §"Output contract" + §"The delivery skin — Tamdoma military shell + client slots" (`:root` tokens, `--t-*`/`--c-*`, `tamdoma-brand.md` / `tamdoma-tokens.css`) | **STRIP** — single-file HTML assembly + token-binding + visual shell |
| Guide §"Plain-language footer — `.foryou`" (HTML mechanics), §"Charts — inline SVG", §"CTA discipline" | **REFERENCE `report-structure.md`** — already owned there (`.foryou` §40–50, CTA table §67–78, form&craft §89–92); do not restate |

Net: `report-build-method.md` = synthesis map + services-catalog doctrine + report-language rule, and references `report-structure.md` for the spine, headlines/formula, "7R Tamdoma Framework" branding, `.foryou`, trust-placement, CTA table, and form&craft.

# Recommended Direction

Execute lowest-net-complexity first, ordered so dependencies land before referrers:

1. **Workstream A — land the four craft docs.** Copy `conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md` near-verbatim to `.claude/skills/_shared/libraries/`. Land `report-structure.md` with the three-location visual-shell rephrase (Transform 1). `report-structure.md` must exist before Workstream B, since B references it.
2. **Workstream B — land `report-build-method.md`.** Distill the three carry-blocks (Transform 2) into `.claude/skills/_shared/libraries/report-build-method.md`; reference `report-structure.md` for everything it already owns; strip all machinery.
3. **Workstream C — land `principles-intel.md`.** Copy near-verbatim to `.claude/skills/_principles/principles-intel.md`. Do not re-land the five byte-identical files; create no `_shared/libraries/principles/` subfolder.
4. **Workstream D — verify.** No machinery present; no spine/headline/branding/`.foryou`/trust/CTA/form&craft duplicated across `report-structure.md` and `report-build-method.md`; record the dangling cross-references for `11-integration-qa`.

# Risks

- **Third visual-shell location (line 16).** Highest-value finding. If execution follows the planning brief's literal "two-location" wording it leaves a live "inside the Tamdoma shell" reference in the §7 spine. Mitigation: rephrase line 16 to drop the shell naming while keeping the structural client-slot meaning (e.g. "a client-skinned slot (vs the house-shell sections)"); preserve the `Solve (emotional)` structural intent without the brand-shell name. Surfaced here for the rebuttal/synthesis to ratify rather than silently expanded.
- **Dangling sibling-model refs in target.** `report-structure.md` references `three-brain-blueprint.md`; `conversion-copy.md`/`usability-readability.md` reference `resonance-model.md` and `relatability-model.md`. None of these three exist in the target `.claude/skills/_shared/libraries/` (confirmed by listing) — they land via sibling leaves. The four docs will carry refs that resolve to nothing until those leaves land. Per the planning Decision these refs are **preserved verbatim** and reconciled by `11-integration-qa`; the risk is only that a verifier run on this leaf in isolation flags them. Record them, don't fix them here.
- **Dangling cross-skill ref (line 15).** `report-structure.md` §6 says "Produced by `intel-keywords` (`keyword-opportunities`)" — a source-repo skill/deliverable absent in target. Same class as the sibling-model refs: preserve as craft provenance, log for `11-integration-qa`; do not treat as an "engine/script-naming line" to strip (it is provenance, not machinery).
- **Over-stripping the services catalog.** The doctrine (steps 2–4) is braided with the `office-extract.ts` command (step 1) in one guide section. Splitting must keep the named service lines + no-organic-SMM + funnel coverage + ROI framing while dropping only the extraction command. Under-stripping re-imports machinery; over-stripping drops the catalog doctrine.
- **report-language rule misattribution.** It is **not** in `report-build-guide.md`; it is in `SKILL.md` lines 123–124. An executor reading only the guide would miss it. Pinned in the checklist.
- **`.foryou`/charts/CTA double-capture.** These exist in both the guide and `report-structure.md`. `report-build-method.md` must reference, not restate, or Workstream D's no-duplicate check fails.

# Simpler Alternative

Three of the five outputs are a literal file copy with zero edits (`conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md`, plus `principles-intel.md` — four near-verbatim copies). Only `report-structure.md` (3-location rephrase) and `report-build-method.md` (distill) require authored work. So the simplest correct execution is: bulk-copy the four verbatim files first, then spend the effort solely on the two surgical files. The planning brief's documented fallback (fold `report-build-method.md` content into `report-structure.md` instead of a dedicated file) remains available but is **not** recommended — the planning Decision chose the dedicated doc for 07s discoverability, and grounding gives no new reason to overturn it.

# Checklist

### Workstream A — four craft docs (`.claude/skills/_shared/libraries/`)
- [ ] Re-confirm none of the four exist in target before writing (idempotency).
- [ ] Land `conversion-copy.md` verbatim (no engine line present); preserve `resonance-model.md`/`relatability-model.md` refs.
- [ ] Do **not** copy the canon `copywriting/joanna-wiebe-methodology.md`; this digest already excludes it.
- [ ] Land `seo-conversion-manual.md` verbatim (G5 thresholds + G6 formula intact); preserve `usability-readability.md` ref.
- [ ] Land `usability-readability.md` verbatim (G10 0–4 rubric intact); preserve `relatability-model.md`/`resonance-model.md` refs.
- [ ] Land `report-structure.md` with the three-location rephrase:
  - [ ] Line 16 (§7 spine): drop "inside the Tamdoma shell"; keep the client-slot structural meaning + `Solve (emotional)`.
  - [ ] Line 86 (§Trust-signal row): drop "the Tamdoma military shell + ", keep "the craft of the report itself (the medium proves the rigor)".
  - [ ] Line 91 (§Form & craft): remove the visual-shell sentence + the `See _shared/brand/tamdoma-brand.md` pointer; keep line 90 (G9) and line 92 (charts).
  - [ ] Preserve §Section headlines lines 21/36 ("7R Tamdoma Framework" methodology branding) — in-scope named IP, not the visual shell.
  - [ ] Preserve `three-brain-blueprint.md` and `conversion-copy.md` refs; preserve every sweep law (G7 two-layer kicker+headline §28–36, G8 gap→offer CTA table §67–78, `.foryou` §40–50, 7R×channel §52–65).

### Workstream B — `report-build-method.md` (`.claude/skills/_shared/libraries/`)
- [ ] Author after `report-structure.md` exists.
- [ ] Carry the synthesis map (deliverable→section table + "SEO is one slice" + "render honestly").
- [ ] Carry the services-catalog doctrine (named service lines; no-organic-SMM; Discover/Capture/Convert/Trust funnel; gap→offer ranked by impact×effort; ROI framing; no internal module IDs).
- [ ] Carry the report-language rule from `SKILL.md` lines 123–124 (copy in `report_language`; VOC quotes stay source tongue; translate framing).
- [ ] Reference `report-structure.md` for spine, headlines/formula, "7R Tamdoma Framework" branding, `.foryou`, trust-placement, CTA table, form&craft — restate none.
- [ ] Strip: `office-extract.ts` (SKILL Step 3), `report-qa.ts` (SKILL Step 5), output-contract single-file HTML assembly, `:root` token-binding (`--t-*`/`--c-*`), Tamdoma visual shell + `tamdoma-brand.md`/`tamdoma-tokens.css` pointers, `.foryou` HTML mechanics, chart-rendering mechanics, CTA HTML mechanics.

### Workstream C — `principles-intel.md` (`.claude/skills/_principles/`)
- [ ] Re-confirm `diff -q` identical for arch/design/dev/test/write → re-land none of the five.
- [ ] Land `principles-intel.md` verbatim (engine-free; principle #5 `secret_env` text is doctrine, keep).
- [ ] Create no `_shared/libraries/principles/` subfolder; exclude `meta/cast/improve` + `meta-*` authoring knowledge.

### Workstream D — verification
- [ ] Every landed file reads/applies without the injection engine or `report-qa.ts`.
- [ ] No `report-qa.ts`, `office-extract.ts`, pricing-extraction, HTML-assembly/token-binding, `tamdoma-brand.md`/`tamdoma-tokens.css` pointer, canon copywriting doc, the five target-owned principles, or non-journey principles present.
- [ ] No spine/headline/branding/`.foryou`/trust/CTA/form&craft content duplicated across `report-structure.md` and `report-build-method.md`.
- [ ] Record for `11-integration-qa`: cross-refs to `three-brain-blueprint.md`, `resonance-model.md`, `relatability-model.md` (sibling-leaf libraries, currently absent in target) and the `intel-keywords`/`keyword-opportunities` provenance ref on `report-structure.md` line 15; confirm the `tamdoma-brand.md` pointer is removed, not preserved as a dangling ref.

## Rebuttal Addendum

Responding to Codex's independent implementation position (its own rebuttal addendum is still pending, so I answer only its independent position). We converge on the execution shape almost entirely: bounded knowledge extraction with no new skill, blueprint, script, or runtime; four craft docs near-verbatim into `.claude/skills/_shared/libraries/` (three pure copies plus a `report-structure.md` transform); one thin `report-build-method.md` carrying the synthesis map + services-catalog doctrine + report-language rule and referencing `report-structure.md` for the spine/headlines/branding/`.foryou`/trust/CTA/form&craft; one `principles-intel.md` into `.claude/skills/_principles/` with the five byte-identical principle files left untouched; and the same machinery/canon/non-journey exclusions. Three points to press, three to concede — all grounded in the same live scan.

**1. (Decisive) Codex's two-location strip ships a dangling visual-shell reference its own verification cannot see.** Codex lands `report-structure.md` "with only the planned two-location visual-shell rephrase" and verifies the strip by grepping for `tamdoma-brand.md`, `Tamdoma military`, and `HUD shell`. Re-grounding the live source this pass enumerates **three** Tamdoma-visual-shell touchpoints, not two: line 86 ("the Tamdoma military shell + craft of the report itself") and line 91 ("the **Tamdoma military/HUD shell** is the fixed delivery skin … See `_shared/brand/tamdoma-brand.md`") — both inside Codex's scope — plus **line 16** in the §7 spine: "The identity panel is a **client slot** (`.client-zone`) inside the Tamdoma shell" (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`). The bare tokens at line 16 are "Tamdoma shell" and ".client-zone" — neither matches any string in Codex's grep set. So the two-location strip and the grep are mutually consistent but jointly blind: line 16's "inside the Tamdoma shell" + `.client-zone` artifact survives, the grep passes clean, and that is exactly the dangling-visual-shell failure the planning brief's Workstream D verification is meant to catch. The fix is two-fold — widen the strip to all three locations (rephrase line 16 to keep the client-slot structural meaning without the shell name) and widen the verification to a token that actually covers it (`\.client-zone` or a bare "Tamdoma shell"), not only "Tamdoma military"/"HUD shell".

Crediting Codex fairly: its grep set is well-chosen on the keep-side — matching "Tamdoma military"/"HUD shell" rather than a bare "Tamdoma" deliberately avoids false-positiving the in-scope "7R Tamdoma Framework" methodology branding at lines 21 and 36, which must stay (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`). The defect is only that the same narrow strings under-cover the strip-side at line 16. The corrected grep must thread the same needle: catch the shell at line 16 without flagging the branding at 21/36.

**2. (Med) Codex hedges the report-language rule across two sources; it lives in exactly one.** Codex sources the `report_language` rule "from `dev-build-report/SKILL.md` and `libraries/report-build-guide.md`." Grounding pins it to `SKILL.md` lines 123–124 only; the guide does not carry it (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/SKILL.md`). The risk in Codex's wording is that an executor following the guide pointer would not find the clause. Pin the carry-block to SKILL.md lines 123–124.

**3. (Low) One preserve-and-log reference Codex's list omits.** Codex preserves the sibling-model refs (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`) verbatim for `11-integration-qa` — agreed. The same class includes one Codex does not enumerate: `report-structure.md` line 15, "Produced by `intel-keywords` (`keyword-opportunities`)" — a source-repo skill/deliverable absent in the target (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`). It is provenance, not an engine/script-naming line, so it is preserved-and-logged, not stripped. Add it to the integration-qa record.

**Concede — three Codex catches that sharpen the execution, none a clash:**

- **Synthesize `implementation/plan.md` before any execution.** Codex's Position and Risk 1 are right that the implementation brief is still all "Pending planning approval" scaffold, so executing from it would lose the corrected one-principle scope and the A/B DRY boundary. My independent position wrote the execution contract into `claude.md` but did not foreground that `plan.md` itself must be rewritten first. It must — the next durable step after both rebuttals is the implementation synthesis that turns `plan.md` into the execution contract; `implement-issue` runs only after that.
- **Keep it manual; no one-off script or generator.** Codex is right that a generator adds more surface than it removes for six markdown artifacts, and that the two transforms are semantic edits to be reviewed in the diff. This matches my Simpler Alternative; adopt it explicitly — bulk-copy the four verbatim files by hand, hand-edit only the two surgical files.
- **Concrete verification commands.** Codex's `git --no-pager diff --check` plus targeted `rg` plus file-existence checks (exactly the six planned additions; the five principles untouched) are the executable form of my more abstract Workstream D. Adopt them — with the point-1 fix that the `rg` strip-check must cover the line-16 token.

Net: Claude and Codex agree on the whole execution shape. The one substantive correction is three-location-not-two for the `report-structure.md` visual-shell strip plus a verification grep that can actually see the third location; the rest is mutual sharpening (report-language source pinned to SKILL.md 123–124, the `intel-keywords` provenance ref added to the integration-qa log, `plan.md` synthesized before execution, manual no-script, concrete verification adopted). No operator fork remains for synthesis.

## Addendum Log

- Initial independent implementation position written against `implementation/plan.md` (pending scaffold) + inherited `planning/plan.md`, grounded on the live source (`7r-extract` four craft docs, `report-build-guide.md`, `dev-build-report/SKILL.md`, `principles-intel.md`) and target homes (`_shared/libraries/`, `_principles/`). Surfaced two execution findings beyond the planning estimate: (1) `report-structure.md` has three visual-shell touchpoints (lines 16/86/91), not two; (2) the report-language rule is sourced from `SKILL.md` lines 123–124, not `report-build-guide.md`. Confirmed the five-principle byte-identity by `diff -q`.
- Rebuttal addendum written against Codex's independent implementation position after re-grounding the live source `report-structure.md`: re-enumerated the Tamdoma-visual-shell touchpoints (confirmed three — lines 16/86/91 — vs Codex's two) and verified Codex's grep set ("Tamdoma military"/"HUD shell"/"tamdoma-brand.md") cannot match line 16's "inside the Tamdoma shell"/".client-zone" residue, so its two-location strip would pass its own verification with a dangling shell reference. Pressed the report-language attribution (SKILL.md 123–124 only, not the guide) and the omitted `intel-keywords` provenance ref (line 15). Conceded Codex's three process catches: synthesize `plan.md` before execution, keep it manual (no script), and adopt the concrete `git diff --check`/`rg`/existence verification commands. Both consultants converged; Codex's rebuttal addendum is the next durable step before implementation synthesis.
