# Planning Brief

Issue root: `issues/open/csp-hints-stylesrc/`
Imported seed: `issues/open/csp-hints-stylesrc.md`

## User Intent Snapshot

- Requested change: Add a `style_src` directive class to the analytics CSP-hint generator so a GTM-enabled build's emitted CSP permits GTM's own stylesheet origin — a **minimal delta only**, not a re-do of the sibling `analytics-csp-allowlist` directive corrections.
- Outcome sought: A GTM build's assembled CSP allows `https://www.googletagmanager.com` under `style-src`, so analytics QA through GTM Preview / Tag Assistant raises no `style-src` violation for the debug badge stylesheet (`/debug/badge.css`).
- Why this matters now: QAing analytics through GTM Preview hits a CSP console error on the debug badge stylesheet; the generator structurally cannot express a stylesheet origin (it models only `script_src`, `connect_src`, `img_src`), so every GTM build inherits the gap by construction.
- Constraints and exclusions: Minimal-change scope — only the `style_src` class + GTM origin. Do **not** modify the sibling-owned directives (`script_src`/`connect_src`/`img_src` corrections, `frame_src` plumbing). Do **not** fold into or reopen `analytics-csp-allowlist`. Ship the GTM origin in the **production** `style_src` (operator-locked). The GA4/Clarity external-stylesheet investigation is required, but origins are added only if positively proven. Audit-gate coverage rides on the sibling's completeness gate — no parallel gate, no build-time HALT.
- Decision trigger: Approve a minimal planning direction that (a) adds `style_src` end-to-end through the existing `csp_hints` contract for GTM only, (b) requires a documented GA4/Clarity stylesheet investigation, and (c) extends the sibling's completeness gate to cover `style_src` when that gate exists.

## Scope

The single durable gap: the analytics CSP-hint generator models three directive classes and cannot represent a stylesheet origin. This issue adds exactly one new class, `style_src`, populated with the GTM origin for GTM containers, and plumbs that one key through the same contract surfaces the generator already uses. It is deliberately the **minimal delta** over the open `analytics-csp-allowlist` issue, which independently corrects the existing three classes and adds `frame_src`.

Surfaces this issue touches:

1. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` — the **generator**. Add `style_src` init, the GTM origin push, the Step 7 output emission, a Domain Reference row, and a Validation item.
2. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` — add the `style_src` key (+ its placeholder) under `security.csp_hints`.
3. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — add `style_src` to the `csp_hints` definition and the embedded example block.
4. `.claude/skills/arch-create-analytics-config/kit/contracts.md` — add `style_src` to the CSP Hints contract.
5. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — reconcile only the analytics-derived "Relaxed for Third-Party Services" `style-src` example.
6. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — add a `style-src` note to the component header comment.
7. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — **conditional**: extend the sibling's completeness gate to cover `style_src`, only when that gate exists.

`style-src` already exists in the assembled CSP carrying `'unsafe-inline'` and font hosts (`.claude/skills/dev-build-astro/libraries/csp-security-guide.md` line 155; `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` line 130). The new `style_src` hint class simply feeds the GTM origin into that directive the build already merges — no new transport.

## Non-Goals

- No correction of `script_src`/`connect_src`/`img_src` directive placement — the sibling `analytics-csp-allowlist` owns that.
- No `frame_src` work — the sibling owns that key. (The seed's "do not modify frame-src" constraint holds, but because the sibling owns it, not because it is untouchable.)
- No fold-in or reopening of `analytics-csp-allowlist`.
- No new parallel audit gate; no build-time HALT.
- No broadening of `style-src` beyond the single GTM origin — no wildcard, no unrelated origins; preserve the existing `'unsafe-inline'` and font-host allowances exactly.
- No re-remediation of the one-off local `_headers` edit already applied to the exposing site.
- No nonce/hash migration and no revisiting the `unsafe-inline` inline-script decision.

## Deliverables

- A `style_src` class emitted by the generator, carrying `https://www.googletagmanager.com` for GTM containers.
- The `style_src` key plumbed through the template, schema, and contracts (no unfilled placeholder, no key nothing templates).
- The two derived copies reconciled for the GTM `style-src` origin, kept explicitly derived with a back-pointer, consistent with the sibling's single-source direction.
- A required, documented GA4/Clarity external-stylesheet investigation with an evidence-backed finding; origins added only if proven.
- (Conditional) `style_src` coverage added to the sibling's completeness audit gate when that gate exists.
- A Domain Reference documentation entry for the GTM `style_src` origin and its purpose.

## Inputs Reviewed

- Imported seed report: `issues/open/csp-hints-stylesrc.md`.
- Operator grill answers (this invocation): minimal `style_src` delta scope; ship the GTM origin in production `style_src`; GA4/Clarity investigation required; contract-level acceptance + conditional gate extension.
- Live surfaces: the generator, config template, config schema, contracts CSP Hints section, the two derived CSP copies, font-setup CSP note, and the technical-SEO security audit (see `## Grounding Anchors`).
- Overlapping sibling issue for coordination: `issues/open/analytics-csp-allowlist.md`, its `planning/plan.md`, and its `state.yaml` (phase `C-ready` — its `frame_src` implementation is complete, checking next, not yet merged).

## Findings

- **The generator models three classes only.** `security-hints.md` Steps 1–5 initialize and populate `script_src`, `connect_src`, `img_src`; Step 2 adds GTM to `script_src` alone. There is no `style_src`, so a stylesheet origin is structurally unrepresentable in the sanctioned hint output.
- **The contract surfaces mirror the three classes.** The template emits exactly `script_src`/`connect_src`/`img_src` (`analytics-config.yaml.j2` lines 44–51); the schema defines those three keys (`config-schema.yaml` lines 158–176) plus an example block. Adding `style_src` = one key added in each surface.
- **`style-src` already exists in the assembled header.** It carries `'unsafe-inline'` + font hosts today (`csp-security-guide.md:155`; `font-setup.md:130`). The new class contributes the GTM origin into that existing directive — the generator gains a channel it currently lacks.
- **This is a QA-tooling fix, distinct from the sibling.** The blocked resource is GTM's debug badge stylesheet, loaded only under GTM Preview / Tag Assistant — not on normal production visits. That differs from `analytics-csp-allowlist`, which fixes production measurement beacons silently blocked. The operator elected to ship the origin in production `style_src` anyway (a bounded, single first-party Google origin).
- **Heavy overlap with the sibling.** `analytics-csp-allowlist` (now `C-ready` — its `frame_src` implementation is complete and unmerged, checking next) touches the same generator, template, schema, contracts, derived copies, and audit gate, and adds a *different* new `csp_hints` key (`frame_src`) through the identical plumbing. Because the sibling is ahead, sibling-first is now the practical reality rather than a hope; this issue layers `style_src` onto the sibling's final `frame_src` shape. Fully-parallel execution would still collide on the shared `csp_hints` YAML blocks and the Domain Reference, so merge coordination remains required.
- **No repo evidence GA4/Clarity load external stylesheets.** The GTM and GA4 components note only inline scripts (`gtm.md:35`, `ga4-direct.md:37`); no external-stylesheet reference exists. The required investigation is an implementation-time evidence task likely to land "nothing to add."
- **`style_src` maps to the base `style-src` directive** (consistent with `script_src` → `script-src`). External `<link rel=stylesheet>` loads are governed by `style-src-elem` with `style-src` fallback, so a base `style-src` origin covers the badge unless a site later defines `style-src-elem` explicitly. The framework emits only base directives today, so this is consistent now (flagged in Doc/Code Tensions).

## Decision Framing

The planning-grill pass resolved the material forks. The following are **operator-locked** and are not reopened by the consultants; they are inherited as settled context.

- **Fork 1 — relationship to the sibling → LOCKED: minimal, separate, delta-only.** Add only `style_src` + the GTM origin. Do not fold into, reopen, or duplicate the sibling's directive corrections.
- **Fork 2 — production vs debug scope → LOCKED: ship the GTM origin in production `style_src`.** Accepted as a bounded, single first-party-origin widening for clean QA.
- **Fork 3 — GA4/Clarity → LOCKED: investigation is required work with a documented finding; add origins only if proven.** `frame_src` stays out of scope (the sibling owns it).
- **Fork 4 — verification → LOCKED: contract-level acceptance.** Extend the sibling's completeness gate to cover `style_src` only when it exists; a live GTM Preview check is a manual verification note, not a hard gate.
- **Coordination default — CONFIRMED at synthesis: coordinate the shared `csp_hints` merge surfaces; prefer sibling-first; do not hard-gate this issue on the sibling.** Both consultants converged here (Claude moved off a hard "sequence after" recommendation toward Codex's merge-coordination framing). Because the sibling is already at `C-ready`, sibling-first is the practical reality — this issue layers `style_src` onto the sibling's final `frame_src` shape — but the badge fix stays independently landable, so a sibling stall must never block it. Fully-parallel edits on the same template/schema/contracts/Domain-Reference blocks would conflict, so those blocks are handled as coordinated merge surfaces whichever order they land.

## Judge Synthesis

Both consultants ran an independent position, a rebuttal, and — at the operator's request — a deeper rebuttal-of-rebuttal round. Judged on host-codebase fit and the six planning lenses (authorship set aside), the two positions converge on the entire substance: add `style_src` as a first-class analytics hint carrying `https://www.googletagmanager.com` for GTM containers, plumb the one key through the generator → template → schema → contracts, reconcile only the analytics-derived derived copies, keep GA4/Clarity as a required documented investigation, and ride the sibling's completeness gate rather than spawn a parallel one. On all four operator-locked forks there is zero daylight. The debate resolved four wording-level items and surfaced one implementation-time residual — none of them a planning fork requiring the operator's call.

- **Sequencing → coordinate merge surfaces, prefer sibling-first, no hard-gate (merged toward Codex).** Claude's independent position recommended hard-sequencing after the sibling; Codex framed the overlap as merge-coordination. Claude moved to Codex's framing on the reasoning that a hard "sequence after" turns a merge-mechanics problem into a cross-issue scheduling dependency that would strand this independently-shippable badge fix if the sibling stalled. The live fact settles it further: the sibling is at `C-ready`, so its `frame_src` shape already exists to layer onto — sibling-first is the reality, not a blocker.
- **Audit gate → "no parallel gate / record the dependency" (merged toward Codex's sharper wording).** Claude's looser "do not build an audit gate" could be misread as "drop coverage." Codex's precise reading wins: the technical-SEO audit checks only header/CSP *presence* today — there is no provider-origin completeness gate to extend — so "record the dependency" is the live branch now, and "extend the sibling's gate" is conditional on the sibling actually landing one.
- **GA4/Clarity → required documented evidence-backed finding; evidence-*bar* is an implementation note.** Both hold the finding must be documented and never pre-decided; repo grounding (GA4 component + Clarity contract list only script/connect/img, no stylesheet) makes "nothing to add" the likely result, with the Clarity contract as the documented baseline. The one genuine residual is depth: does a contract/docs read satisfy "required investigation," or does the lock demand a reproducible network capture? The operator locked *that* it happens, not its depth — so this is an implementation-time evidence-bar decision, recorded as an open note, not a planning fork.
- **`style-src` vs `style-src-elem` → awareness only, no new key.** Both flag that external `<link rel=stylesheet>` loads use `style-src-elem` with `style-src` fallback; the framework emits base directives only, so a base `style-src` origin covers the badge today. No `style_src_elem` key is added.
- **Simpler-alternative floor.** Codex's doc-only note is rejected (it preserves the exact generator drift the issue removes); Claude's reduced-scope variant is the meaningful floor and is also rejected because the operator locked the required investigation and the conditional gate extension, which sit just above it. The Recommended Direction stands.

No unresolved fork remains; the decision below is ready to approve.

## Decision

Approve the minimal `style_src` delta as the planning direction:

1. **Generator (`security-hints.md`), GTM-only:** init `style_src: [self]`, push `https://www.googletagmanager.com` in the GTM step, emit it in Step 7, add one Domain Reference row and one Validation line. Leave `script_src`/`connect_src`/`img_src` untouched (sibling-owned).
2. **Contract plumbing as one coordinated change:** add the `style_src` key to the template, schema (definition + example), and contracts, merge-coordinated with the sibling's `frame_src` addition on the shared `csp_hints` blocks.
3. **Reconcile only the analytics-derived derived copies:** the `csp-security-guide.md` "Relaxed for Third-Party Services" `style-src` example and the `gtm.md` component comment, preserving existing `'unsafe-inline'`/font allowances and keeping both explicitly derived with a back-pointer.
4. **GA4/Clarity investigation is required** with a documented, evidence-backed finding (Clarity contract as baseline); add origins only if positively proven; the evidence-bar depth is an implementation-time open note.
5. **No parallel audit gate:** record the dependency now; extend the sibling's completeness gate to cover `style_src` only if/when that gate exists.

Coordination posture: prefer sibling-first (already the reality at `C-ready`), coordinate the shared merge surfaces either way, and do not hard-gate this issue on the sibling merging.

## Detailed Checklist

### Workstream 1 — Generator: add the `style_src` class (`security-hints.md`)

- [ ] Step 1: add `style_src: [self]` to the `csp_hints` init block.
- [ ] GTM step: push `https://www.googletagmanager.com` to `style_src` when `container.type == "gtm"`.
- [ ] Step 7 output block: add the `style_src` emission loop and count line.
- [ ] Domain Reference "GTM Container": add a row `https://www.googletagmanager.com | style_src | GTM preview/debug badge stylesheet`.
- [ ] Output table: add a `csp_hints.style_src` row.
- [ ] Validation checklist: add "`style_src` includes the GTM origin for GTM containers."
- [ ] Do **not** alter `script_src`/`connect_src`/`img_src` assignments (sibling-owned).

### Workstream 2 — Contract plumbing (one coordinated change)

- [ ] Template `analytics-config.yaml.j2`: add `style_src:` + `{style_src_yaml}` under `security.csp_hints`.
- [ ] Schema `config-schema.yaml`: add `style_src` to the `csp_hints` definition (`default: [self]`, description) **and** to the embedded example block.
- [ ] Contracts `contracts.md` CSP Hints section: add `style_src`.
- [ ] Coordinate with the sibling's `frame_src` key addition so the two edits do not conflict on the same `csp_hints` blocks.

### Workstream 3 — Reconcile derived copies (scoped)

- [ ] `csp-security-guide.md` "Relaxed for Third-Party Services" (~line 155): add `https://www.googletagmanager.com` to the `style-src` example; preserve `'unsafe-inline'` + font hosts. Do not touch the generic Strict/Astro-native/middleware examples.
- [ ] `gtm.md` component comment (lines 30–38): add a `style-src` note for the GTM badge stylesheet origin.
- [ ] Keep/add the "derived from the analytics phase's `security.csp_hints`" back-pointer, labelled explicitly derived; do not create a divergent authoritative table.

### Workstream 4 — GA4/Clarity external-stylesheet investigation (required)

- [ ] Investigate via the analytics skill's docs lane and/or reproducible network capture whether GA4 and Clarity load external stylesheets. Use the Clarity contract (`script_src`/`connect_src` only, no stylesheet directive) and the GA4 component (script/connect/img only) as the documented baseline.
- [ ] Open implementation-time note (from synthesis): the operator locked *that* the investigation happens, not its depth. Decide at implementation whether a contract/docs read satisfies "required investigation" or a reproducible network capture is warranted; record which bar was used.
- [ ] Record the evidence-backed finding in the implementation notes.
- [ ] Add GA4/Clarity origins to `style_src` only if positively proven; otherwise document "no external stylesheet — nothing added."

### Workstream 5 — Audit gate coverage (conditional on the sibling)

- [ ] If `analytics-csp-allowlist`'s completeness gate exists in `security-audit.md`, extend its per-directive check to include `style_src`.
- [ ] If the gate does not yet exist, do **not** build a parallel gate — record the dependency and leave gate coverage to land with/after the sibling.

### Verification and regression

- [ ] A GTM build's `csp_hints` emits `style_src` with the GTM origin; a non-GTM build emits `style_src: [self]` only.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass if any schema/`.ts` is touched.
- [ ] Existing `style-src` allowances (`'unsafe-inline'`, fonts) and all non-`style` directives are unchanged.
- [ ] Manual verification note: GTM Preview against a GTM build shows no `style-src` violation for `badge.css`.

## Acceptance Criteria

- The CSP-hint generator emits a `style_src` class in its output contract.
- For GTM containers, generated hints include `https://www.googletagmanager.com` under `style_src`, shipped in production.
- The `style_src` key is plumbed through template, schema, and contracts with no unfilled placeholder and no key nothing templates.
- A documented GA4/Clarity external-stylesheet investigation exists with an evidence-backed finding; any added origins are proven.
- The Domain Reference documents the GTM `style_src` entry and its purpose.
- Contract-level acceptance: no live GTM Preview run is a hard gate; a GTM Preview manual check showing no `style-src` violation is recorded as verification. If the sibling's audit gate exists, it covers `style_src`.
- No change to sibling-owned directives (`script`/`connect`/`img`/`frame`) or to existing `style-src` allowances beyond adding the GTM origin.

## Done Means

A GTM-enabled build's generated `csp_hints` carries a `style_src` class with the GTM stylesheet origin, plumbed through the contract, documented in the Domain Reference, with a recorded GA4/Clarity stylesheet finding — and GTM Preview QA no longer reports a `style-src` violation for the debug badge — all as a minimal delta that neither duplicates nor collides with the sibling `analytics-csp-allowlist` work.

## Grounding Anchors

- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2
- .claude/skills/arch-create-analytics-config/kit/config-schema.yaml
- .claude/skills/arch-create-analytics-config/kit/contracts.md
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md
- .claude/skills/dev-build-astro/subroutines/phases/font-setup.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md
- issues/open/analytics-csp-allowlist.md
- issues/open/analytics-csp-allowlist/planning/plan.md
- issues/open/analytics-csp-allowlist/state.yaml
- .claude/docs/framework-overview.md
- issues/config.yaml

## Doc/Code Tensions

- Seed grounding anchor `website/public/_headers` does not exist in the repo — the cited "exposing surface" resolves to nothing. Incidental (the seed labelled it non-scope), but recorded. (diverged)
- Seed constraint "do not modify frame-src" conflicts with the live sibling issue `analytics-csp-allowlist`, which adds `frame_src` through the same plumbing. Resolved: `frame_src` stays out of this issue's scope because the sibling owns it, not because it is untouchable. (diverged → resolved)
- The generator/template/schema promise provider-domain coverage but model only three directive classes; the GTM stylesheet origin is unrepresentable. Confirmed against `security-hints.md`, `analytics-config.yaml.j2`, and `config-schema.yaml`. (diverged)
- `style_src` maps to the base `style-src`; external stylesheet loads use `style-src-elem` with `style-src` fallback. If a site later defines `style-src-elem` explicitly, the base `style-src` origin would not cover the badge. The framework emits only base directives today, so this is consistent now; flagged for implementation awareness. (noted)
- No live evidence GA4/Clarity load external stylesheets (`gtm.md`, `ga4-direct.md` note inline scripts only); the operator-required investigation may confirm "nothing to add." (noted)

## Addendum Log

- 2026-07-01 — Imported from seed `issues/open/csp-hints-stylesrc.md`; planning brief authored; Claude independent planning position written; Codex position pending. Grounding pass surfaced heavy overlap with the open `analytics-csp-allowlist` issue (shared generator/template/schema/contracts/derived-copies/audit-gate; sibling adds `frame_src`, at `I-draft`).
- 2026-07-01 — Planning grill pass (operator-invoked): locked scope to the minimal `style_src` delta; ship the GTM origin in production `style_src`; GA4/Clarity external-stylesheet investigation required; contract-level acceptance with conditional extension of the sibling's audit gate; `frame_src` out of scope (sibling-owned).
- 2026-07-01 — Planning synthesis: merged both independent positions plus both rebuttal addendums and both operator-requested deeper rounds into `## Judge Synthesis` and `## Decision`. Confirmed the coordination default (coordinate merge surfaces, prefer sibling-first, no hard-gate); adopted Codex's "no parallel gate / record the dependency" audit wording; recorded the GA4/Clarity evidence-bar depth as an implementation-time open note; refreshed the sibling's live phase to `C-ready` (implementation complete, unmerged). No unresolved fork; planning ready for approval.
