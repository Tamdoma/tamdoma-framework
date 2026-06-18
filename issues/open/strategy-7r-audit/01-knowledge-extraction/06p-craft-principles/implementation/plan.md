# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/`

## Inherited Intent Snapshot

Requested change: Land the four 7R-dependent craft docs the target lacks, one thin `report-build-method.md` carrying only the non-overlapping report-build method, and the one missing per-domain principle (`principles-intel`), all engine-free.
Execution outcome sought: The craft rules, deliverable→section synthesis map, 17-section spine + trust-placement table + `.foryou` footer, services-catalog doctrine, report-language rule, headline formula, and `principles-intel` are readable and applicable without the injection engine or the report-QA script.
Why this implementation matters now: The 7R deliverables depend on craft this target lacks (the four docs + `principles-intel`); the report-build guide braids genuine method with build machinery, so the lift must be surgical.
Constraints and exclusions: Knowledge only — no skill, blueprint, script, or runtime integration. Exclude `report-qa.ts`, `office-extract.ts`/pricing-extraction code, single-file HTML assembly + token-binding, the canon `copywriting/joanna-wiebe-methodology.md` (target-owned), the five byte-identical principles (`arch/design/dev/test/write`), `principles-meta/-cast/-improve` + `meta-*` authoring knowledge, and the Tamdoma brand visual shell (military/HUD skin, `_shared/brand/tamdoma-brand.md`). Membership rule: target-ownership + journey-dependency, not canon-origin.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Operator approval to move this leaf from `I-synth` to `I-ready` and run `implement-issue`.

## Implementation Scope

A bounded, manual knowledge-copy producing exactly six target files. Four near-verbatim lands, one authored distillation, one transform:

- **Four craft docs** under `.claude/skills/_shared/libraries/`: `conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md` copied near-verbatim; `report-structure.md` copied with a three-location visual-shell rephrase.
- **One `report-build-method.md`** under `.claude/skills/_shared/libraries/`: authored from three carry-blocks only (synthesis map + services-catalog doctrine + report-language rule), referencing `report-structure.md` for everything that file already owns.
- **One principle** under `.claude/skills/_principles/`: `principles-intel.md` copied near-verbatim.

Source root is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; target root is this repo. No script or generator is introduced — the two surgical files are hand edits reviewed in the diff.

## Non-Goals

- `report-qa.ts` (SKILL Step 5) and any `office-extract.ts` / pricing-extraction code (SKILL Step 3).
- Single-file HTML assembly, `:root` token-binding (`--t-*` / `--c-*`), and the output-contract delivery skin.
- The canon `copywriting/joanna-wiebe-methodology.md` (target-owned); keep only the 7R digest already inside `conversion-copy.md`.
- The five byte-identical target-owned principles `principles-{arch,design,dev,test,write}`; re-landing them would fork files that must stay in lockstep.
- `principles-meta`, `principles-cast`, `principles-improve`, and `meta-*` authoring knowledge (non-journey).
- The Tamdoma brand visual shell (military/HUD skin, green-on-black telemetry, `_shared/brand/tamdoma-brand.md`, `tamdoma-tokens.css`).
- Craft libs the target already owns (humanizer-*, digital-pr-angles, motion-vocabulary, impeccable-design-contract, html-artifact-fidelity, markdown-leak-walker, meta-slice).
- Any skill/blueprint that consumes these docs — that is phase 03.

## Deliverables

1. `.claude/skills/_shared/libraries/conversion-copy.md` — near-verbatim.
2. `.claude/skills/_shared/libraries/seo-conversion-manual.md` — near-verbatim.
3. `.claude/skills/_shared/libraries/report-structure.md` — copied with the three-location visual-shell rephrase.
4. `.claude/skills/_shared/libraries/usability-readability.md` — near-verbatim.
5. `.claude/skills/_shared/libraries/report-build-method.md` — authored from three carry-blocks; references `report-structure.md`.
6. `.claude/skills/_principles/principles-intel.md` — near-verbatim.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Three of the six outputs are literal copies; effort concentrates on `report-structure.md` (three-location rephrase) and `report-build-method.md` (distill). No automation for six markdown artifacts.

## Risks

1. **Third visual-shell location (line 16) — highest value.** The planning estimate named two strip locations; live grounding finds three. `report-structure.md` line 16 (§7 spine) reads "The identity panel is a **client slot** (`.client-zone`) inside the Tamdoma shell." Its bare tokens — "Tamdoma shell" and `.client-zone` — match none of the narrow strip strings ("Tamdoma military" / "HUD shell" / "tamdoma-brand.md"). Following the literal two-location wording leaves a live shell reference that the keep-side grep passes clean — exactly the dangling-shell failure Workstream D exists to catch. Mitigation: strip all three locations and widen the strip-side verification to a token that covers line 16 (`\.client-zone`, bare "Tamdoma shell") without flagging the in-scope "7R Tamdoma Framework" branding at lines 21/36.
2. **report-language rule misattribution.** The rule is in `dev-build-report/SKILL.md` lines 123–124 only, **not** in `report-build-guide.md`. An executor following the guide pointer would miss it. Pin the carry to SKILL.md 123–124.
3. **Over-/under-stripping the services catalog.** Guide steps 2–4 (catalog doctrine: named service lines, no-organic-SMM, Discover/Capture/Convert/Trust funnel, gap→offer ranked by impact×effort, ROI framing) are braided with the step-1 `office-extract.ts` command. Carry the doctrine; drop only the extraction command. Under-stripping re-imports machinery; over-stripping drops the catalog.
4. **`.foryou` / charts / CTA double-capture (A↔B DRY).** These live in both the guide and `report-structure.md`. `report-build-method.md` must reference, not restate, or Workstream D's no-duplicate check fails.
5. **Dangling sibling-model refs in target.** `report-structure.md` references `three-brain-blueprint.md`; `conversion-copy.md` / `usability-readability.md` reference `resonance-model.md` and `relatability-model.md`. None exist yet in target `.claude/skills/_shared/libraries/` — they land via sibling leaves. Per the planning Decision these are **preserved verbatim** and reconciled by `11-integration-qa`. Record, do not fix here.
6. **Dangling cross-skill provenance ref (line 15).** `report-structure.md` §6 says "Produced by `intel-keywords` (`keyword-opportunities`)" — a source-repo skill/deliverable absent in target. Same class as the sibling-model refs: it is provenance, not an engine/script-naming line — preserve-and-log for `11-integration-qa`, do not strip.
7. **Copying the wrong principles.** The target already owns the five `arch/design/dev/test/write` principles byte-identical; add only `principles-intel.md` and create no `_shared/libraries/principles/` subfolder.

## Ordered Execution Structure

Execute lowest-net-complexity first, ordered so dependencies land before referrers. `report-structure.md` must exist before `report-build-method.md` (B references A).

### Workstream A — four craft docs (`.claude/skills/_shared/libraries/`)

1. Re-confirm none of the four exist in target before writing (idempotency).
2. Land `conversion-copy.md` near-verbatim — preserve Rule of One, VOC two mirrors, awareness→report-depth calibration (G4), Seven Sweeps, Discipline; preserve `resonance-model.md` / `relatability-model.md` refs. Do **not** re-copy the target-owned canon `copywriting/joanna-wiebe-methodology.md`; this digest already excludes it (no edit needed, just a non-copy of the canon file).
3. Land `seo-conversion-manual.md` near-verbatim — preserve core philosophy, the 12 principles, the master formula (G6), and the 7-point paragraph check with thresholds (G5: 7/7 keep · 6/7 minor polish · 5/7 rewrite recommended · ≤4/7 rewrite required; checks 1–2 non-negotiable); preserve `usability-readability.md` ref.
4. Land `usability-readability.md` near-verbatim — preserve readability hard limits, NN/g scannability, Krug, the Nielsen 10-heuristic 0–4 rubric (G10); preserve `relatability-model.md` / `resonance-model.md` refs.
5. Land `report-structure.md` with the **three-location** visual-shell rephrase:
   - **Line 16 (§7 spine):** keep the client-branded identity-panel structural meaning and the `Solve (emotional)` intent; drop "inside the Tamdoma shell" and the `.client-zone` token (e.g. "The identity panel is a client-branded slot (vs the house-shell sections)").
   - **Line 86 (§Trust-signal placement row):** drop "the Tamdoma military shell + "; keep "the craft of the report itself (the medium proves the rigor)".
   - **Line 91 (§Form & craft):** remove the visual-shell sentence ("the **Tamdoma military/HUD shell** is the fixed delivery skin (green-on-black telemetry, mono labels)…") and the `See _shared/brand/tamdoma-brand.md` pointer; keep line 90 (G9: "the report itself is the strongest trust signal… medium is the message") and line 92 (charts).
   - **Preserve unchanged:** lines 21 and 36 ("7R Tamdoma Framework" methodology branding — in-scope named IP, not the visual shell); line 15 provenance ref; `three-brain-blueprint.md` ref; every sweep law (G7 two-layer kicker+headline §28–36, G8 gap→offer CTA table §67–78, `.foryou` §40–50, 7R×channel §52–65).

### Workstream B — `report-build-method.md` (`.claude/skills/_shared/libraries/`)

1. Author **after** `report-structure.md` exists.
2. Carry the **synthesis map** from `report-build-guide.md` — deliverable→section table + "SEO is one slice" + "render honestly / never fabricate".
3. Carry the **services-catalog doctrine** from `report-build-guide.md` steps 2–4 — named service lines (Google Ads · Meta Ads · Authority & PR · Agentic Automation · Web/Jamstack · Ecommerce/Headless · Growth Factory); no-organic-SMM rule; funnel coverage Discover/Capture/Convert/Trust; gap→offer ranked by impact×effort; ROI framing; "never expose internal module IDs". Method only — no extraction command.
4. Carry the **report-language rule** from `dev-build-report/SKILL.md` lines 123–124 only — write all report copy in `report_language`; keep VOC quotes in their original tongue but translate the framing.
5. **Reference `report-structure.md`** for the 17-section spine, headlines/formula, "7R Tamdoma Framework" branding, `.foryou`, trust-placement, CTA table, and form&craft — restate none.
6. **Strip:** `office-extract.ts` (SKILL Step 3), `report-qa.ts` (SKILL Step 5), output-contract single-file HTML assembly, `:root` token-binding (`--t-*` / `--c-*`), Tamdoma visual shell + `tamdoma-brand.md` / `tamdoma-tokens.css` pointers, `.foryou` HTML mechanics, chart-render mechanics, CTA HTML mechanics, pricing extraction code.

### Workstream C — `principles-intel.md` (`.claude/skills/_principles/`)

1. Re-confirm `diff -q` identical for `arch/design/dev/test/write` against `.claude/skills/_principles/` → re-land none of the five.
2. Land `principles-intel.md` near-verbatim (engine-free: capability-registry-first, graceful degradation, provenance+timestamp, direct-vs-indirect indicators, secrets-at-dispatch, hypothesis-with-label, reason-from-parsed-brief). Principle #5's `{ secret_env: "NAME" }` / `process.env` text is **doctrine**, not executable machinery — keep verbatim, no strip.
3. Create no `_shared/libraries/principles/` subfolder; exclude `principles-meta/-cast/-improve` and `meta-*` authoring knowledge.

### Workstream D — verification (after A–C land)

1. `git --no-pager diff --check -- .claude/skills/_shared/libraries .claude/skills/_principles`.
2. Strip-side scope grep over the six new files — expect zero hits: `report-qa\.ts`, `office-extract\.ts`, `tamdoma-brand\.md`, `tamdoma-tokens\.css`, `Tamdoma military`, `HUD shell`, `\.client-zone`, bare `Tamdoma shell`, `:root`, `--t-`, `--c-`.
3. Keep-side guard — confirm the strip did not remove in-scope IP: "7R Tamdoma Framework" branding still present at `report-structure.md` lines 21/36; the line-16/86/91 G9 method clauses survive. The strip grep must catch the shell at line 16 without flagging the branding at 21/36.
4. No duplicate spine/headline/branding/`.foryou`/trust/CTA/form&craft content across `report-structure.md` and `report-build-method.md`.
5. File-existence: exactly the six planned files added; the five byte-identical principles untouched; no `_shared/libraries/principles/` directory exists.
6. Record for `11-integration-qa`: cross-refs `three-brain-blueprint.md`, `resonance-model.md`, `relatability-model.md` (sibling-leaf libraries, currently absent in target) and the `intel-keywords` / `keyword-opportunities` provenance ref on `report-structure.md` line 15; confirm the `tamdoma-brand.md` pointer is removed, not preserved as a dangling ref.
7. Inspect the final diff manually for scope creep before marking the leaf ready for checking.

## Review Addendum

The implementation pass was QA-reviewed against this contract (Deliverables, Workstreams A–D, Regression Checklist, Done Means) and the live source repo. Verdict: PASS — all seven contract areas independently verified, no open items.

- **Deliverables (1–6):** all six target files present at the prescribed paths; three near-verbatim copies (`conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md`) and `principles-intel.md` are byte-identical to source (`diff` empty). Changeset is exactly the 7 expected paths (6 added + `reference-index.md` modified); no `_shared/libraries/principles/` subfolder; the five byte-identical principles untouched.
- **`report-structure.md` three-location strip:** verified against source — exactly three edits. Line 16 `.client-zone`/"Tamdoma shell" removed, rephrased to "client-branded identity slot", `Solve (emotional)` preserved. Line 86 "the Tamdoma military shell + " removed, craft-of-report clause kept. Line 91 visual-shell bullet + `tamdoma-brand.md` pointer deleted; G9 (line 90) and charts survive. Nothing else changed; in-scope "7R Tamdoma Framework" branding at lines 21/36 identical to source.
- **Strip-side scan:** zero hits across all six files for `report-qa.ts`, `office-extract.ts`, `tamdoma-brand.md`, `tamdoma-tokens.css`, `Tamdoma military`, `HUD shell`, `.client-zone`, bare `Tamdoma shell`, `:root`, `--t-`, `--c-`. `git diff --check` clean.
- **`report-build-method.md` DRY + scope:** carries only the synthesis map, services-catalog doctrine (seven named service lines, no-organic-SMM, Discover/Capture/Convert/Trust funnel, ROI framing, recommend-ONE, never-expose-module-IDs), and the report-language rule (SKILL.md 123–124 content; HTML `<html lang>` mechanic correctly dropped). References `report-structure.md` for spine/headlines/branding/`.foryou`/trust/CTA/form&craft (line 3) rather than restating. No office-extract, report-qa, or HTML-assembly machinery.
- **`principles-intel.md` fidelity:** near-verbatim (identical to source), engine-free; Principle #5 `{ secret_env: "NAME" }` / `process.env` doctrine preserved verbatim (line 20).
- **`reference-index.md`:** 6 rows added — `principles-intel.md` under Principles in alphabetical position (between `-improve` and `-meta`); 5 library rows near `persuasion-doctrine`. No Related-Docs column points to absent `resonance-model.md` / `relatability-model.md` / `three-brain-blueprint.md`.
- **Cross-leaf dangling refs (preserve-and-log, not fixed here):** `three-brain-blueprint.md` and the line-15 `intel-keywords` / `keyword-opportunities` provenance ref survive verbatim in `report-structure.md`; the sibling-model refs survive in the copied craft docs. These resolve to nothing in target now and are reconciled by `11-integration-qa`.

No open items.

## Regression Checklist

- [x] Every landed file reads/applies without the injection engine or `report-qa.ts`.
- [x] No `report-qa.ts`, `office-extract.ts`, pricing-extraction code, HTML-assembly/token-binding mechanics, `tamdoma-brand.md` / `tamdoma-tokens.css` pointer, target-owned canon copywriting doc, the five target-owned principles, or non-journey principles present in the six new files.
- [x] `report-structure.md` visual shell removed at all three locations (16/86/91); the G9 method clause and the "7R Tamdoma Framework" branding (lines 21/36) preserved.
- [x] No spine/headline/branding/`.foryou`/trust/CTA/form&craft content duplicated across `report-structure.md` and `report-build-method.md`.
- [x] `report-build-method.md` carries only the synthesis map + services-catalog doctrine + report-language rule (sourced from SKILL.md 123–124).
- [x] `principles-intel.md` is the only principle added; the five byte-identical files are untouched; no `_shared/libraries/principles/` subfolder exists.
- [x] Sibling-model refs and the `intel-keywords` provenance ref are preserved verbatim and logged for `11-integration-qa`.

## Rollout Notes

Manual file-level extraction; no migration utility, no runtime change, no script. The two surgical files are semantic edits to be reviewed in the diff. The four craft docs will carry sibling-model + provenance references that resolve to nothing in the target until later series leaves land them — this is expected and reconciled by `11-integration-qa`, not patched here.

## Done Means

The four craft docs (with `report-structure.md`'s three visual-shell locations rephrased to method-only) and one thin `report-build-method.md` exist under `.claude/skills/_shared/libraries/`, and `principles-intel.md` exists under `.claude/skills/_principles/`, all engine-free, machinery stripped, no DRY duplication against `report-structure.md`, and the cross-leaf dangling references recorded for `11-integration-qa` — ready for the checking phase.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/conversion-copy.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/seo-conversion-manual.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/usability-readability.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/SKILL.md` (Step 3 office-extract, Step 4 lines 123–124 language rule, Step 5 report-qa)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md` (synthesis map, services catalog; machinery interleaved)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/` (arch, design, dev, intel, test, write)
- `.claude/skills/_shared/libraries/` (target landing home; confirmed it LACKS the four craft docs)
- `.claude/skills/_principles/` (target principles home; owns the five byte-identical principles, LACKS `principles-intel.md`)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **`report-structure.md` visual-shell touchpoints — three, not two:** live grounding finds shell references at lines 16 (§7 spine, "client slot (`.client-zone`) inside the Tamdoma shell"), 86 (§Trust-signal row, "the Tamdoma military shell + …"), and 91 (§Form & craft, "Tamdoma military/HUD shell … See `_shared/brand/tamdoma-brand.md`"). The planning brief estimated two (86/91). Resolved: strip all three; preserve the G9 method clause and the in-scope "7R Tamdoma Framework" branding (lines 21/36). (diverged from the planning two-location estimate; confirmed against source `report-structure.md` lines 16/21/36/86/90/91)
- **report-language rule attribution:** the rule lives in `dev-build-report/SKILL.md` lines 123–124, **not** in `report-build-guide.md`. Resolved: carry it from SKILL.md only; the guide is not a valid pointer for it. (confirmed against source `SKILL.md` lines 123–124)
- **`intel-keywords` provenance ref (line 15):** "Produced by `intel-keywords` (`keyword-opportunities`)" is a source-repo skill/deliverable absent in target. Resolved: it is provenance, not machinery — preserve verbatim and log for `11-integration-qa`, do not strip. (confirmed against source `report-structure.md` line 15)
- **Principles six-vs-one:** `diff -q` of `principles-{arch,design,dev,test,write}.md` against `.claude/skills/_principles/` is identical (target-owned, byte-identical); `principles-intel.md` is absent in target, present in source. Resolved: land only `principles-intel.md`. (confirmed against `.claude/skills/_principles/`)
- **`report-build-guide` duality:** the guide braids genuine method with build machinery (report-QA script, office-extract/pricing-extraction, HTML assembly). Resolved: synthesis/services/language knowledge in scope; QA script + extraction + assembly mechanics excluded.
- **A↔B DRY:** `report-structure.md` already owns the spine, headlines/formula, "7R Tamdoma Framework" branding (line 36), `.foryou`, trust-placement, CTA table, and form&craft. Resolved: `report-build-method.md` references them, restates none.
- **Source-relative anchors:** seed anchors resolve under the source repo `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, not this target.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis: merged both independent implementation positions + both rebuttal addendums and rewrote this brief from the pending scaffold into the execution contract. Both consultants converged on the whole execution shape (bounded knowledge extraction; four craft docs near-verbatim; one thin `report-build-method.md` referencing `report-structure.md`; one `principles-intel.md`; same exclusions; manual, no script). The one substantive correction over the planning estimate — Claude's finding, ratified by Codex's rebuttal — is the **three-location** `report-structure.md` visual-shell strip (lines 16/86/91, not two) plus a verification grep widened to catch the line-16 token (`\.client-zone` / bare "Tamdoma shell") without flagging the in-scope "7R Tamdoma Framework" branding at lines 21/36. Carried the mutual sharpenings: report-language rule pinned to `SKILL.md` lines 123–124, the `intel-keywords` provenance ref (line 15) added to the integration-qa record, and the concrete `git --no-pager diff --check` / `rg` / file-existence verification adopted as Workstream D. No operator fork remained. Leaf moves `I-draft → I-synth`, awaiting operator approval to execute.
