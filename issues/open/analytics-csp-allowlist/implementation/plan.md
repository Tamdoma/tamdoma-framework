# Implementation Brief

Issue root: `issues/open/analytics-csp-allowlist/`
Inherited planning brief: `issues/open/analytics-csp-allowlist/planning/plan.md`

## Inherited Intent Snapshot

- Requested change: Complete and single-source the analytics provider→origin CSP map, and add a step that verifies the emitted CSP permits the enabled providers.
- Execution outcome sought: Enabling GTM + GA4 (+ optional Clarity) under an allowlist CSP yields headers that permit every provider runtime origin across every directive it uses (script, image/beacon, fetch/beacon, and the GTM `<noscript>` frame) with no hand-edit; the map is authoritative in exactly one place; and a required, blocking audit gate catches a future omission before deploy.
- Why this implementation matters now: A framework-built site shipped with GA4 beacons silently blocked; the defect recurs across every allowlist-CSP site by construction.
- Constraints and exclusions: Transport-agnostic (no opinion on `_headers` vs middleware vs Astro-native); excludes nonce/hash and `unsafe-inline` decisions; excludes the already-patched affected site; excludes non-analytics origins (fonts, Lens, Workers, Pages) beyond keeping their existing entries intact.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The gate reuses the generator's own output as its oracle — it never re-encodes the provider map.
- Execution trigger: Planning approved (A1/B1/C1 settled) and implementation synthesis approved by the operator. Execution-ready (`I-ready`).

## Implementation Scope

Framework surfaces, in dependency order so each consumes an already-correct upstream:

1. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` — the **generator**; the single authoritative producer of `security.csp_hints`.
2. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` — the config **template** (placeholder injection).
3. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — the config **schema** (definition + embedded example).
4. `.claude/skills/arch-create-analytics-config/kit/contracts.md` — the **contract doc** for `csp_hints`.
5. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — the build-side **schema-reference echo**.
6. `.claude/skills/arch-create-analytics-config/kit/quickref.md`, `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`, and `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — the scoped **derived copies** of the map.
7. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — the **completeness gate** (Fork C1).

The load-bearing execution constraint: the audit gate compares the located CSP against the generator's own `security.csp_hints` output and never re-encodes the provider→origin matrix. `security.csp_hints` is already enabled-provider-scoped at generation time, so it is the expected set; re-hardcoding the map inside the audit would create a fifth divergent copy and recreate the exact DRY defect this issue removes.

## Non-Goals

- No change to the CSP transport mechanism; the origin-completeness contract holds regardless of transport.
- No nonce/hash migration; no revisiting the `unsafe-inline` inline-script decision.
- No re-remediation of the already-patched affected site.
- No expansion into non-analytics third-party origins beyond preserving their existing entries.
- No re-litigation of already-confirmed origins (`www.google-analytics.com`, `analytics.google.com`); the evidence step is scoped to genuinely-unsettled origins only.
- No second authoritative map artifact (A2 rejected in planning); no build-time HALT owner (C2 rejected in planning).

## Deliverables

- Corrected, single-sourced provider→origin map in `security-hints.md`, each origin assigned to every directive the provider actually contacts at runtime, with `frame_src` as a first-class directive.
- `frame_src` plumbed end to end through the `csp_hints` contract: generator output, template placeholder, schema (definition + example), contract doc, and the build-side schema echo — landed as one atomic unit.
- The derived doc copies reconciled to the authoritative map, scoped to their analytics-derived blocks, explicitly labelled derived with a back-pointer to `security.csp_hints`.
- A required, blocking High-severity completeness finding in `security-audit.md` codebase mode: for each directive, any `csp_hints` origin absent from the located CSP is a miss; comparison is `default-src`-fallback-aware; a missing oracle in an analytics-scoped audit is itself an explicit named finding.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The gate is a two-input set-containment comparison (`csp_hints` object + located CSP), not a new map owner.

## Risks

- **High — gate becomes a fifth map copy.** If the audit hardcodes provider origins instead of reading `csp_hints`, it reintroduces the DRY defect and must be hand-synced forever. Mitigation: `csp_hints` is the oracle; the gate compares the located CSP against it and never re-derives from `analytics.ga4.enabled` / `analytics.clarity.enabled`. (`security-hints.md`, `security-audit.md`.)
- **High — no oracle to compare against.** `security-audit.md` today inspects only server config, middleware/headers, and meta CSP; it never opens the analytics config (confirmed: no `analytics-config`/`csp_hints` reference in the file). The gate must actively locate the oracle: use the handed-in `analytics_config_path` when the audit is invoked in the deploy/review lane (blueprints pass it — `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`), else locate `analytics-config.yaml` in codebase mode. When analytics is in scope but the oracle cannot be found, that is an explicit named finding, not a silent pass.
- **Medium — partially-supported `frame_src` key.** Generator Step 7 output, template placeholder, schema (definition + example), contract doc, and apply-config echo must land together; any subset ships a half-wired directive. Mitigation: Step 2 is one atomic change with a template-renders check.
- **Medium — Clarity host-form divergence.** The schema example already hints `https://c.clarity.ms` (lines ~242/249) while planning proposed `*.clarity.ms`. Shipping two forms across surfaces recreates the divergence this issue removes. Mitigation: pick exactly one Clarity host form after provider docs or a reproducible network capture, then use that same form on every surface.
- **Medium — over-reaching doc reconciliation.** `csp-security-guide.md` carries generic Strict/Astro-native/middleware/platform examples alongside the one analytics-derived block; narrowing the generic examples' `data:`/`https:`/fonts allowances would regress unrelated CSP guidance. Mitigation: edit only the "Relaxed for Third-Party Services" block (lines ~149-159).
- **Low — Clarity `img_src` evidence.** Both generator and contract omit Clarity from `img_src`; adding it must be backed by the actual Clarity ingest/beacon endpoints, not inferred.

## Ordered Execution Structure

Execute in dependency order; stage the highest-risk piece (the gate) last. Steps 0–3 are the map-correctness unit; Step 4 is the immediately-following gate unit (it depends on the finalized `csp_hints` shape). The gate is not optional — dropping it fails AC#3.

### Step 0 — Evidence note (scoped)

Record provider-origin evidence, backed by provider docs or a reproducible network trace, **only for the genuinely-unsettled origins** before encoding them:

- The Clarity host form (`*.clarity.ms` vs the schema example's `c.clarity.ms`) and Clarity's `img_src` ingest host.
- `region1.google-analytics.com` as a GA4 image/beacon + connect origin.
- The `www.googletagmanager.com` beacon paths (`/td`, `/a`, `/g/collect`) that justify it in `img_src`/`connect_src`.

Do not re-open `www.google-analytics.com` / `analytics.google.com`; they are settled. Choose one Clarity host form here and carry it everywhere downstream.

### Step 1 — Correct and single-source the generator

`.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`.

- Step 2: add `https://www.googletagmanager.com` to `img_src` **and** `connect_src` (not `script_src` alone).
- Step 3: add `https://region1.google-analytics.com` to `img_src` and `connect_src`; retain `www.google-analytics.com` and `analytics.google.com`; drop the under-scoping "may load images for debugging" framing.
- Step 4: add `https://www.clarity.ms` and the chosen Clarity wildcard to `img_src` in addition to `script_src`/`connect_src`.
- Add `frame_src` initialization (Step 1 block) seeded with `self`; push `https://www.googletagmanager.com` (the `/ns.html` noscript host) when `container.type == "gtm"`.
- Update the Domain Reference tables (lines ~146-185), the Step 7 output block (add the `frame_src` emission loop), and the Validation checklist (assert directive-level completeness per provider, not "domain added").
- Preserve the Step 5 Tamdoma first-party entries (Lens, `*.pages.dev`, `*.workers.dev`) byte-for-byte.

### Step 2 — Plumb the `frame_src` key through the contract (one atomic change)

These five surfaces move together, or the directive ships half-wired:

- Template: add `frame_src:` + `{frame_src_yaml}` under `security.csp_hints`. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`.
- Schema: add `frame_src` to the `csp_hints` definition (lines ~159-178, `default: [self]`) **and** to the embedded `example` block (lines ~237-258). `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`.
- Contract doc: add `frame_src` to the CSP Hints section and fix the Clarity mapping there to include `img_src` + the chosen wildcard (lines ~347-355 currently map Clarity to `script_src`/`connect_src` only). `.claude/skills/arch-create-analytics-config/kit/contracts.md`.
- Apply-config echo: add the `frame_src` key so the shape is complete (lines ~154-196). `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`.
- Verify the template renders with a real `frame_src` value (no leftover `{frame_src_yaml}`).

### Step 3 — Reconcile the derived copies (scoped + labelled)

- `quickref.md`: update only the CSP Hints quick reference block; add `frame_src`, GTM/GA4/Clarity directive coverage, and a derived-source back-pointer. `.claude/skills/arch-create-analytics-config/kit/quickref.md`.
- `csp-security-guide.md`: edit **only** the "Relaxed for Third-Party Services" block (lines ~149-159) — add `frame-src https://www.googletagmanager.com`; add `https://www.googletagmanager.com` and `https://region1.google-analytics.com` to `img-src`; add `https://region1.google-analytics.com` to `connect-src`; add the Clarity origins. Preserve the fonts (`fonts.googleapis.com`, `fonts.gstatic.com`), Lens, `*.pages.dev`, `*.workers.dev`, and `data:` allowances. Do not touch the generic Strict/Astro-native/middleware/platform examples. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`.
- `gtm.md` header comment (lines ~30-38): add `region1.google-analytics.com` and the Clarity origins; it already carries `frame-src`/`img-src` for googletagmanager. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`.
- Add a one-line "derived from the analytics phase's `security.csp_hints`; edit that, not this" back-pointer to each, labelled explicitly derived (satisfies AC#2's authoritativeness test).

### Step 4 — Add the completeness gate (Fork C1, required blocking High)

`.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`.

- Extend codebase mode (the existing middleware/headers/meta CSP bullets, lines ~45-48) to obtain the oracle: use the handed-in `analytics_config_path` when present (deploy/review lane), else locate `analytics-config.yaml` in the audited project; read `security.csp_hints`.
- Comparison: for each directive, treat an origin as present if it appears in the named directive **or**, when that directive is absent from the located CSP, in `default-src` (CSP fetch-directive fallback). A `csp_hints` origin that is present under neither is a miss.
- Emit a required, blocking **High-severity** finding naming the missing origin(s) and directive(s), distinct from the existing "CSP header exists = Medium" row (line ~37). Keep that existing check intact.
- Missing-oracle handling: when analytics is in scope (a config path was handed in, or an analytics-config is discoverable and analytics is enabled) but the oracle cannot be found or parsed, emit an explicit named finding — not a silent pass. Do **not** raise a finding for a genuinely no-analytics audit with no oracle expected; that is a legitimate no-op, so C1 stays quiet outside the provider-CSP contract.
- Wire it into the parent Validation Mode (Step V6 dispatch) so a miss blocks the deploy/review lane. No separate build-time HALT.

## Review Addendum

Synthesis of both implementation consultant positions and both rebuttal addendums. No decision fork remained: Claude and Codex independently reached the same load-bearing gate decision (oracle-reuse against `security.csp_hints`, never re-encode the map) and both endorse A1/B1/C1 and the four-surface plumbing set. Because neither read the other first, that convergence is evidence the host codebase forces the oracle-reuse shape.

Merged refinements carried into this brief:

- **Evidence-first ordering, scoped (from Codex; scoping from Claude).** Evidence-gathering is Step 0 of the ordered structure rather than a risk footnote, but scoped to the genuinely-unsettled origins so settled hosts are not re-litigated.
- **`default-src`-fallback-aware comparison (Claude adopted from Codex's directive-inheritance risk).** The oracle stays `csp_hints`; the *comparison semantics* count an origin as present if it appears in the named directive or, when that directive is absent, in `default-src`. This closes the false-positive gap in a naive per-directive literal check.
- **Missing-oracle finding, scoped (merge of Claude "explicit named finding, not silent pass" + Codex "scoped to analytics-in-scope audits").** Grounded in the blueprints' `analytics_config_path` handoff: the finding fires when analytics is in scope but the oracle is absent, and stays silent on genuinely no-analytics audits. This keeps the gate blocking without making C1 noisy outside its contract.
- **Template placeholder atomicity (Claude held).** The template injects CSP via `{..._yaml}` placeholders, so `frame_src` needs the key + `{frame_src_yaml}` placeholder + generator Step 7 emission in one change.
- **Single-block guide scope (Claude held; Codex's own "doc overreach" risk agrees).** Edit only the analytics-derived block; leave the generic examples intact.
- **One Clarity host form (Codex sharpened; Claude agreed).** Choose one Clarity host form after evidence and use it on every surface.

### Review - Claude

- Last review date: 2026-07-01
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Steps 0–3 map-correctness is clean and consistent across all seven touched surfaces (plus the hook test fixture — the `dev-build-astro` library-injection snapshot passes 17/17, byte-equivalent), and the gate spec is correct (`default-src`-fallback-aware comparison, scoped missing-oracle finding, three fixtures). One distinct High finding held, complementary to Codex's stale-copy findings: the completeness gate's oracle is never delivered in the deploy/review lane, so AC#3's block-before-deploy guarantee does not hold there.

#### Fix Checklist

- [x] Deliver the `security.csp_hints` oracle to the completeness gate in the deploy/review lane (Step 4 / AC#3 wiring gap; distinct from the stale-copy findings below).
  - [x] The new `analytics_config_path` input in `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` (Required: No) is unfed — the parent `.claude/skills/test-audit-technical-seo/SKILL.md` `validation/security-audit` registry row still lists inputs as "target_url or project path" and was not updated to forward it.
  - [x] Both blueprints route `analytics_config_path` only to the Analytics Apply phases (4e/6a), never to Phase 5d SEO Validation: `.claude/workspaces/website/blueprints/local-business-website.md` Phase 5d Input and `.claude/workspaces/website/blueprints/national-brand-website.md` Phase 5d Input + Phase 5c→5d "Context to pass" carry only the built site, meta mapping (+ cluster map). In the deploy lane the audit targets the built site (workers.dev URL / built output), where the `.spec` `analytics-config.yaml` is not co-located, so the subroutine's "locate analytics-config.yaml in the audited project" fallback cannot reach the oracle; the gate then emits a spurious missing-oracle High on every analytics deploy or silently no-ops. This makes the plan's Risk #2 mitigation and the `## Doc/Code Tensions` claim (line ~185, "both blueprints pass it into their SEO/validation phases") factually incorrect for the validation phase.
  - [x] Smallest safe fix: add `analytics_config_path` to Phase 5d Input (and the national-brand Phase 5c→5d "Context to pass") in both blueprints — it already exists from Phase 4e — and forward it through the parent `test-audit-technical-seo` validation dispatch to `security-audit` (update the SKILL.md registry input column); correct the line ~185 Doc/Code Tension. These three surfaces sit outside the plan's listed 7-surface scope, so either authorize the scope expansion or explicitly record that full-repo codebase-mode auditing (target = project root containing `.spec/`) is the only supported gate lane.
  - [x] Re-verify after the fix: a deploy-lane audit obtains `security.csp_hints`, and the missing-origin / missing-oracle findings fire on the intended inputs (live-URL and built-output targets included).

### Review - Codex

- Last review date: 2026-07-01
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (session system label)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The main generator, template, schema, contract, derived-copy, and audit surfaces are mostly aligned and verification passes. Merge readiness is blocked because stale provider-origin CSP guidance remains outside the authoritative `security.csp_hints` source.

#### Fix Checklist

- [x] Remove or reconcile stale provider-origin CSP guidance outside authoritative `security.csp_hints`.
  - [x] `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md:95` no longer emits partial `csp_additions` for only `https://www.clarity.ms`, or it labels a complete derived form with a back-pointer to `security.csp_hints`.
  - [x] `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md:120`, `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md:121`, and `.claude/skills/arch-create-analytics-config/kit/contracts.md:452` no longer narrow Clarity CSP to `clarity.ms` / `script-src` only; they point to `security.csp_hints` or list complete derived coverage.
  - [x] `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md:33` is reconciled with the GA4 CSP origin set, including `https://region1.google-analytics.com`, and labelled derived from `security.csp_hints` if retained.
  - [x] `.claude/skills/arch-create-analytics-config/SKILL.md:115` no longer advertises only `csp_hints.script_src` / `csp_hints.connect_src` when the output contract now includes `img_src` and `frame_src`.
- [x] Re-run the existing implementation verification after the stale-copy cleanup.
  - [x] `bun run hooks:typecheck`
  - [x] `bun run hooks:analytics-contracts`
  - [x] Template render check confirms no leftover `{frame_src_yaml}`.
  - [x] `bun run hooks:verify`

## Regression Checklist

- [x] Enabling GTM + GA4 (+ Clarity) yields `csp_hints` whose per-directive union permits every provider runtime origin, `frame_src` included.
- [x] The gate fails a fixture whose CSP omits one required origin, and passes when the CSP is complete.
- [x] The gate does **not** raise a false positive when a required origin is served via a permissive `default-src` and the named directive is absent (`default-src` fallback honored).
- [x] The gate raises an explicit finding when analytics is in scope but no `analytics-config.yaml` / `csp_hints` oracle is found; it stays silent on a genuinely no-analytics audit.
- [x] Template renders with a real `frame_src` value — no leftover `{frame_src_yaml}` placeholder.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` pass if any `.ts` or schema-consuming hook is touched.
- [x] No regression to non-analytics origins (fonts, Lens, `*.pages.dev`, `*.workers.dev`, `data:`).
- [x] Post-change, no *authoritative* provider-origin table exists outside `security.csp_hints`; every retained doc example is labelled derived and back-points to it.
- [x] One Clarity host form used consistently across generator, contract doc, schema example, and derived copies.

## Rollout Notes

Land Steps 0–3 as the map-correctness unit and Step 4 as the immediately-following gate unit; Step 4 depends on the finalized `csp_hints` shape and is the highest-risk piece. Staging is safe; dropping Step 4 is not — with no verification step the next provider addition or CSP hand-edit silently re-drifts, which is the recurrence this issue exists to stop. All surfaces are markdown/schema documents; the only build check is the template-renders verification and the hooks typecheck/verify if a `.ts`/schema-consuming surface is touched.

## Done Means

Enabling any supported analytics provider yields a CSP that already permits every origin that provider contacts at runtime (`frame_src` included), the map lives in exactly one authoritative place (`security.csp_hints`) with both doc copies labelled derived, and the technical-SEO security audit raises a required, blocking High-severity finding before a missing origin ships silently.

## Grounding Anchors

- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2
- .claude/skills/arch-create-analytics-config/kit/config-schema.yaml
- .claude/skills/arch-create-analytics-config/kit/contracts.md
- .claude/skills/arch-create-analytics-config/kit/quickref.md
- .claude/skills/dev-build-astro/subroutines/analytics/apply-config.md
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md

## Doc/Code Tensions

- `security-audit.md` codebase mode does not currently read the analytics config: it references neither `analytics-config` nor `csp_hints` nor a config path. The completeness gate is net-new work on this surface, and locating the oracle is a real step that can fail — hence the explicit missing-oracle finding. **Confirmed this implementation grounding pass.**
- `analytics_config_path` is a real handoff contract: both blueprints pass it into their SEO/validation phases with a concrete `.../analytics-config/[project]/analytics-config.yaml` path (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`). This grounds scoping the missing-oracle finding to analytics-in-scope audits. **Confirmed this pass.**
- Inherited planning tensions still binding: `security-hints.md` under-scopes GTM/GA4/Clarity by directive; Clarity is a full missing `img_src` directive (generator Step 4 + `contracts.md` lines ~347-355); `gtm.md`'s component comment is a more-complete third copy that still omits `region1.google-analytics.com` and Clarity; the schema example already hints `c.clarity.ms` against planning's `*.clarity.ms`. Carried forward from `planning/plan.md`; the exact host matrix is Step 0 evidence.

## Addendum Log

- 2026-07-01 — Implementation scaffold created during seed import. Awaiting planning approval before implementation planning.
- 2026-07-01 — Implementation synthesis: judged both independent implementation positions plus both rebuttal addendums. No decision fork remained — both converged on the oracle-reuse gate and A1/B1/C1. Merged Codex's evidence-first ordering and `default-src`-fallback-aware comparison into Claude's four-step structure; kept Claude's template atomicity and single-block guide scope; resolved the missing-oracle question by scoping the finding to analytics-in-scope audits, grounded in the blueprints' confirmed `analytics_config_path` handoff and the confirmed absence of any analytics-config awareness in `security-audit.md`. Execution brief written; phase advances `I-draft → I-synth` pending execution-ready approval.
- 2026-07-01 — Operator approved the implementation synthesis. Lifecycle advanced `I-synth → I-ready`; the execution brief is now the execution contract for implement-issue.
- 2026-07-01 — QA pass completed during implementation. Added the stale analytics quickref copy to the derived-copy scope and added explicit security-audit pass/fail/default-src fixture scenarios before marking the remaining regression items complete.
- 2026-07-01 - Review - Codex (GPT-5 Codex session system label): Contract review found stale CSP guidance outside the edited derived-copy set; lifecycle routes to C-fix. Verification run: `bun run hooks:typecheck`, `bun run hooks:analytics-contracts`, template render check, and `bun run hooks:verify` passed; `git --no-pager diff --check` passed with a line-ending warning only.
- 2026-07-01 — Review - Claude (claude-opus-4-8): Contract review verified Steps 0–3 map-correctness across all seven surfaces plus the hook fixture (library-injection snapshot 17/17, `dev-build-astro` byte-equivalent) and the gate spec. Held one distinct High finding: the completeness gate's oracle is unfed in the deploy/review lane (new `analytics_config_path` input not forwarded by the parent dispatch; both blueprints omit it from Phase 5d), so AC#3 does not hold at deploy. Composed target C-fix equals current phase — held without transition; Codex's open stale-copy items remain mandatory repair inputs.
- 2026-07-01 — Repair QA - Codex (GPT-5 Codex session system label): Verified the C-fix repair against both active review checklists. Marked Claude and Codex fix items complete; reran `bun run hooks:typecheck`, `bun run hooks:analytics-contracts`, `bun run skills:scan --json`, `bun run hooks:verify`, and `git --no-pager diff --check` (line-ending warnings only).
