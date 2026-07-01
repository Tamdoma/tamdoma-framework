# Implementation Brief

Issue root: `issues/open/csp-hints-stylesrc/`
Inherited planning brief: `issues/open/csp-hints-stylesrc/planning/plan.md`

This brief is the execution contract for the `style_src` delta. It supersedes the seed-import scaffold. Execute against the live execution root after re-deriving the sibling's phase at Step 0 (see `## Ordered Execution Structure`).

## Inherited Intent Snapshot

- Requested change: Add a `style_src` directive class to the analytics CSP-hint generator so a GTM-enabled build's emitted CSP permits GTM's own stylesheet origin — a minimal delta only.
- Execution outcome sought: A GTM build's generated `csp_hints` emits a `style_src` class carrying `https://www.googletagmanager.com`, plumbed through the template, schema, and derived build-guidance copies, so an assembled GTM CSP no longer raises a `style-src` violation for GTM's debug badge stylesheet under GTM Preview / Tag Assistant.
- Why this implementation matters now: The generator cannot express a stylesheet origin, so every GTM build blocks GTM's debug badge stylesheet in GTM Preview by construction.
- Constraints and exclusions: Minimal-change scope (only `style_src` + GTM origin); do not modify sibling-owned directives (`script`/`connect`/`img`/`frame`); do not fold into or reopen `analytics-csp-allowlist`; ship the GTM origin in production `style_src`; GA4/Clarity external-stylesheet investigation required (add only if proven); audit-gate coverage conditional on the sibling's gate.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning approved (synthesis complete). Awaiting operator `I-ready` approval to execute.

## Implementation Scope

Add exactly one new `csp_hints` key — `style_src` — and carry it through the surfaces the generator's contract already spans. Two surface tiers, established by the implementation grounding pass:

- **Load-bearing** (skip any and GTM's badge stylesheet stays blocked): the generator, the config template, the config schema, and the two analytics-derived build-guidance copies the build reads to assemble the header.
- **Consistency echoes** (skip and the key ships half-advertised but functional): the three documentation copies of the `csp_hints` key set — `apply-config.md`, `quickref.md`, `SKILL.md:115`.

Every surface in scope is also a surface the sibling `analytics-csp-allowlist` edits for `frame_src`, so all of them are shared merge surfaces to be coordinated, never raced (`issues/open/analytics-csp-allowlist/implementation/plan.md`).

Surfaces:

1. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` — generator (load-bearing).
2. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` — template (load-bearing).
3. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — schema definition + example (load-bearing).
4. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — the "Relaxed for Third-Party Services" `style-src` example (build-guidance, mandatory).
5. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — the GTM component CSP-Requirements comment (build-guidance, mandatory).
6. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — sample generated config (echo).
7. `.claude/skills/arch-create-analytics-config/kit/quickref.md` — CSP-hints quick reference (echo).
8. `.claude/skills/arch-create-analytics-config/SKILL.md` line 115 — security-hints output advertisement (echo).
9. `.claude/skills/arch-create-analytics-config/kit/contracts.md` — **conditional only** (see `## Ordered Execution Structure` Step 6).
10. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — **conditional only** (see Step 8).

## Non-Goals

- No correction of `script_src`/`connect_src`/`img_src` placement — sibling-owned.
- No `frame_src` work — sibling-owned.
- No fold-in or reopening of `analytics-csp-allowlist`.
- No new parallel audit gate; no build-time HALT.
- No `style_src_elem` key. External `<link rel=stylesheet>` uses `style-src-elem` with `style-src` fallback; the framework emits base directives only, so base `style-src` covers the badge today. Awareness only.
- No broadening of `style-src` beyond the single GTM origin; preserve existing `'unsafe-inline'` + font-host allowances exactly.
- No invented base CSP-hints section in `contracts.md` (see Step 6).
- No nonce/hash migration; no revisiting the `unsafe-inline` inline-script decision; no re-remediation of the one-off local `_headers` edit.

## Deliverables

- A generator-emitted `style_src` class carrying `https://www.googletagmanager.com` for GTM containers and `[self]` otherwise.
- The `style_src` key plumbed through the template and schema (definition + example) with no unfilled placeholder.
- The two build-guidance copies reconciled for the GTM `style-src` origin, kept explicitly derived with a back-pointer.
- The three echo surfaces (`apply-config.md`, `quickref.md`, `SKILL.md:115`) carrying `style_src`, landed in the sibling-coordinated pass.
- A documented, evidence-backed GA4/Clarity external-stylesheet finding; origins added only if positively proven.
- A Domain Reference entry for the GTM `style_src` origin and its purpose.
- (Conditional) `contracts.md` and audit-gate coverage per Steps 6 and 8.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Add exactly one key; do not restructure the `csp_hints` contract beyond that key's slot.

## Risks

- **Shared merge surface with the sibling (High).** Eight surfaces are co-edited by `analytics-csp-allowlist` for `frame_src`. Mitigation: prefer sibling-first (sibling is ahead), keep contract plumbing one atomic commit, agree a canonical `csp_hints` key order so `style_src` and `frame_src` occupy fixed non-adjacent slots. This raises coordination weight but does **not** justify a hard gate — the badge fix stays independently landable.
- **Directive-ordering collision (Medium).** The sibling appends `frame_src` near `img_src`; if `style_src` appends into the same line region, both edits conflict. Mitigation: fixed slot per the agreed key order.
- **Executing from a stale root (High).** As of synthesis the sibling is `D-merge` (unmerged), so the live root still models three classes; if it merges before execution the root will carry `frame_src`. Mitigation: Step 0 re-derives the sibling phase and inspects the actual `csp_hints` shape; add `style_src` beside whatever keys are physically present, never assuming `frame_src` is there.
- **Half-wired key if echoes are skipped (Medium).** Dropping `apply-config.md`/`quickref.md`/`SKILL.md:115` ships `style_src` documented inconsistently — the exact defect the sibling guards against for `frame_src`. Mitigation: include them in the sibling-coordinated pass.
- **`contracts.md` over-edit (Medium).** The live `contracts.md` has no base/GTM CSP-hints table — only a Clarity-scoped subsection — and GTM's existing `script_src` origin is undocumented there. Adding a base `style_src` row would invent a section and collide with the sibling's own `contracts.md` reshaping. Mitigation: keep it conditional (Step 6).
- **Production widening for a debug-only resource (Low).** Bounded single first-party origin, operator-accepted. Mitigation: document intent so a later reviewer does not "tighten" it back into the bug.
- **Hooks scope (Low).** Touched files are `.md`/`.yaml`/`.j2`; `config-schema.yaml` is data, not TypeScript. `bun run hooks:typecheck`/`hooks:verify` apply only if an actual `.ts` is touched — N/A for this issue's expected surfaces.

## Ordered Execution Structure

### Step 0 — Reconcile against the sibling at execution time

- Re-derive the sibling phase: `bun issues/.scripts/lifecycle.ts phase issue analytics-csp-allowlist`. (Synthesis-time value: `D-merge`, unmerged.)
- Inspect the actual execution root's `csp_hints` shape in the generator, template, and schema. Treat `style_src` as additive beside whatever final keys are physically present. If the sibling has merged, `frame_src` will be there and `style_src` slots beside it; if not, the root still shows three classes and `style_src` is the fourth. Never assume `frame_src` is present.
- If the sibling has merged, branch from the post-merge tree; if not, proceed but expect to merge-coordinate the shared blocks. Do not hard-block on the sibling merge.
- Confirm the build's consumption path for `csp-security-guide.md` / `gtm.md`: whether the build agent mechanically consumes `csp_hints.style_src` or follows the "Relaxed for Third-Party Services" prose example. Both edits are mandatory either way; this only fixes which reason the brief states. Record the finding.

### Step 1 — Generator, GTM-only (load-bearing)

In `security-hints.md`, leaving `script_src`/`connect_src`/`img_src` byte-for-byte unchanged:

- Step 1 init block: add `style_src: [self]`.
- GTM step (`container.type == "gtm"`): push `https://www.googletagmanager.com` to `style_src` with a log line.
- Step 7 output block: add the `style_src` count line and emission loop.
- Domain Reference "GTM Container": add row `https://www.googletagmanager.com | style_src | GTM preview/debug badge stylesheet`.
- Output table: add the `csp_hints.style_src` row.
- Validation checklist: add "`style_src` includes the GTM origin for GTM containers."

### Step 2 — Contract plumbing as one atomic change (load-bearing + schema)

- Template `analytics-config.yaml.j2`: add `style_src:` + `{style_src_yaml}` under `security.csp_hints`, in the agreed fixed key slot.
- Schema `config-schema.yaml`: add `style_src` to the `csp_hints` definition (`default: [self]`, description) **and** the embedded `example` block.
- Verify the template renders with a real value — no leftover `{style_src_yaml}` placeholder.

### Step 3 — Build-side guidance (mandatory)

- `csp-security-guide.md`: append `https://www.googletagmanager.com` to the single "Relaxed for Third-Party Services" `style-src` line, preserving `'unsafe-inline'` + `https://fonts.googleapis.com`. Do not touch the Strict example, the directive table, or the middleware examples.
- `gtm.md`: add a `style-src: https://www.googletagmanager.com (GTM preview/debug badge stylesheet)` line to the component CSP-Requirements comment.
- Keep/add the "derived from `security.csp_hints`" back-pointer on both.

### Step 4 — Consistency echoes (sibling-coordinated)

- `apply-config.md`: add `style_src` to the sample generated `csp_hints` block.
- `quickref.md`: add `style_src` to the CSP-hints quick reference.
- `SKILL.md` line 115: correct the security-hints advertisement to include `style_src`.
- Land these in the sibling-coordinated pass, not as a parallel edit — the sibling restructures all three for `frame_src`.

### Step 5 — GA4/Clarity investigation (required, documented)

- Evidence bar: docs/source-grounded read (not network capture) — this is a framework contract change, not a concrete app-debug session, and the repo has no running site to capture against. Record which bar was used.
- Baseline: the Clarity contract (`script_src`/`connect_src` only) and the GA4/GTM component notes (inline scripts, no external stylesheet).
- Add GA4/Clarity `style_src` origins only if positively proven. Likely documented finding: "no external stylesheet — nothing added."

### Step 6 — `contracts.md` (conditional)

- Do **not** add a base GTM `style_src` row into the live Clarity-scoped `### CSP Hints` subsection, and do not invent a base CSP-hints section.
- Touch `contracts.md` only if either: (a) Step 5 proves a Clarity stylesheet that needs a row in the existing Clarity-scoped block, or (b) Step 0 finds the sibling has reshaped `contracts.md` into a base `csp_hints` contract table with a natural home for the GTM `style_src` row.
- If neither holds, document in the implementation notes that this surface has no base GTM slot and was intentionally left unchanged.

### Step 7 — Directive-order coordination

- Agree one canonical `csp_hints` key order across the generator init/emission, template, schema, and echoes, placing `style_src` in a fixed slot that does not share a line region with the sibling's `frame_src`.

### Step 8 — Audit gate (conditional)

- Build no parallel gate. The live `security-audit.md` checks header/CSP presence only — no provider-origin completeness gate exists to extend.
- If the sibling's completeness gate is present in the execution root, extend it to compare `style_src`. If absent, record the dependency and leave gate coverage to land with/after the sibling.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-01
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: QA found no contract-blocking issues. The implementation keeps the delta scoped to `style_src` plus the GTM origin, with sibling-owned directives unchanged.

#### Fix Checklist
- [x] No required fixes from this review.
  - [x] Verified GTM-only `style_src` generation, non-GTM self-only behavior, template/schema plumbing, echo surfaces, and audit-gate extension against the sibling completeness gate.
  - [x] Verified GA4/Clarity did not gain `style_src` origins without proof.

## Regression Checklist

- [x] A GTM build's `csp_hints` emits `style_src` with `https://www.googletagmanager.com`.
- [x] A non-GTM build (`ga4-direct`) emits `style_src: [self]` with no origin — no regression to non-GTM builds.
- [x] Existing `style-src` allowances (`'unsafe-inline'`, font hosts) are unchanged.
- [x] All non-`style` directives (`script`/`connect`/`img`/`frame`) are unchanged.
- [x] Template renders with no leftover `{style_src_yaml}` placeholder and no key-with-nothing serialization.
- [x] The three echo surfaces advertise `style_src` consistently (no half-wired key).
- [x] `bun run hooks:typecheck` / `bun run hooks:verify` — run only if an actual `.ts` is touched; N/A for the expected `.md`/`.yaml`/`.j2` surface set.

## Rollout Notes

- Prefer sibling-first: `analytics-csp-allowlist` is ahead (`D-merge` at synthesis). Coordinate the shared `csp_hints`/Domain-Reference blocks whichever order they land; the badge fix stays independently landable, so a sibling stall must never block this issue.
- Keep the contract plumbing (Step 2) as one atomic commit so the schema and template never diverge mid-merge.
- Document the production `style-src` widening intent inline so a later reviewer does not revert it into the bug.

## Done Means

A GTM-enabled build's generated `csp_hints` carries a `style_src` class with the GTM stylesheet origin, plumbed through template and schema, reflected in the derived build-guidance copies and the three echo surfaces, with a recorded GA4/Clarity finding — GTM Preview QA no longer reports a `style-src` violation for the debug badge — all as a minimal delta that neither duplicates nor collides with the sibling `analytics-csp-allowlist` work.

## Grounding Anchors

- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md
- .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2
- .claude/skills/arch-create-analytics-config/kit/config-schema.yaml
- .claude/skills/arch-create-analytics-config/kit/contracts.md
- .claude/skills/arch-create-analytics-config/kit/quickref.md
- .claude/skills/arch-create-analytics-config/SKILL.md
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/dev-build-astro/subroutines/analytics/apply-config.md
- .claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md
- .claude/skills/dev-build-astro/subroutines/phases/font-setup.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md
- issues/open/analytics-csp-allowlist/implementation/plan.md
- issues/open/analytics-csp-allowlist/state.yaml

## Doc/Code Tensions

- Planning's 7-surface scope under-counted the `csp_hints` echo copies: `apply-config.md`, `quickref.md`, and `SKILL.md:115` also carry the key set (all three already under-advertise `img_src`). Both implementation consultants agree they belong; folded into Step 4. (diverged → resolved)
- `contracts.md` has no base or GTM CSP-hints contract table — only a Clarity-scoped `### CSP Hints` subsection listing `script_src`/`connect_src`; GTM's existing `script_src` origin is undocumented there. Planning Workstream 2's flat "add `style_src` to contracts" bullet is corrected to conditional (Step 6). (diverged → resolved)
- Sibling live phase diverged across the consultant files (Claude: `C-ready`; Codex rebuttal: `D-merge`). Re-derived at synthesis: `D-merge`, unmerged — the live root still models three classes. Step 0 re-derives it at execution. (diverged → resolved)
- `style_src` maps to the base `style-src`; external stylesheet loads use `style-src-elem` with `style-src` fallback. The framework emits base directives only, so base `style-src` covers the badge today; no `style_src_elem` key. (noted)
- No live evidence GA4/Clarity load external stylesheets (`gtm.md`, `ga4-direct.md` note inline scripts only); Step 5's required investigation may confirm "nothing to add." (noted)
- Build-guidance copies (`csp-security-guide.md`, `gtm.md`): functional-vs-documentary label unresolved but immaterial — mandatory either way. Step 0 confirms the build's consumption path so the brief states the right reason. (noted)

- Execution discovered `output/write-deliverables.md` as the template variable table for `analytics-config.yaml.j2`; it now includes `{style_src_yaml}` so the new template placeholder has an assembly contract. The pre-existing `{frame_src_yaml}` omission is sibling-owned and was intentionally left unchanged. (diverged -> resolved)
- GA4/Clarity stylesheet investigation used official docs plus live framework notes: Google's Tag Platform CSP guide lists Preview Mode `style-src` for GTM, its GA4 section lists script/img/connect/frame without `style-src`, and Microsoft's Clarity CSP guidance names Clarity hosts via `default-src`/allowed sites without a separate stylesheet directive. No GA4 or Clarity `style_src` origins were added. (confirmed)

## Addendum Log

- 2026-07-01 — Implementation scaffold created during seed import. Awaiting planning approval before implementation planning.
- 2026-07-01 — Implementation synthesis: merged both independent implementation positions plus both rebuttal addendums into this execution-grade brief. Folded Claude's three echo surfaces into Step 4 (Codex's rebuttal accepted them); made `contracts.md` conditional (Step 6, both converged); adopted Codex's inspect-the-real-root Step 0; recorded the docs-grounded GA4/Clarity evidence bar (Step 5); re-derived the sibling to `D-merge` (unmerged) and reconciled the `C-ready`/`D-merge` divergence; added a canonical key-order coordination step (Step 7) and the build-consumption-path confirmation (Step 0). No unresolved fork; awaiting operator `I-ready` approval.
- 2026-07-01 — Review - Codex / GPT-5 Codex: checked the implemented worktree diff against the execution brief and regression checklist. No required fixes found; targeted verification covered generator scope, template placeholder rendering, schema parse/default/example, echo surfaces, audit-gate extension, and GA4/Clarity non-addition. Marked merge-ready pending operator approval.
