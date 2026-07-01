# Position

The planning decision is settled (A1 single-source, B1 first-class `frame_src`, C1 required High-severity audit gate) and I do not reopen it. The implementation question is *how* to execute those three decisions without quietly reintroducing the defect they exist to remove. The single load-bearing execution constraint is the shape of the audit gate: the completeness check must compare the emitted CSP against the generator's own `security.csp_hints` output, **not** against a freshly hardcoded provider→origin list. `security-hints.md` already gates every origin on the enabled providers at generation time, so `security.csp_hints` is already the enabled-provider-scoped expected set. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`. If the gate re-encodes the provider map, it becomes a fifth divergent copy and recreates the exact DRY defect the issue is chartered to kill — the audit would then have to be kept in sync with the generator forever, which is the failure this work removes.

That reframing also collapses complexity in the audit's favour, which is the elegant-framework-fit the operator asked for: the gate needs only two inputs — the `security.csp_hints` object and the located CSP — and never re-reads `analytics.ga4.enabled` / `analytics.clarity.enabled` to re-derive origins. The check is set-containment: for each directive, every origin the generator emitted must appear in the corresponding directive of the emitted CSP.

The rest of the work is mechanical directive-map surgery across four surfaces, but two live-surface facts the planning brief did not carry change the *ordering*, not the decisions:

1. The config template injects CSP via placeholders (`{script_src_yaml}`, `{connect_src_yaml}`, `{img_src_yaml}`), not literal YAML. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`. So adding `frame_src` means adding both a `frame_src:` key **and** a `{frame_src_yaml}` placeholder, and the generator's Step 7 output block must emit `frame_src:` in the same change — otherwise the template ships an unfilled placeholder or the generator emits a key nothing templates.
2. `csp-security-guide.md` contains several *generic, non-analytics* CSP examples (Strict, Astro-native, middleware, platform-specific) in addition to the one analytics-derived block ("Relaxed for Third-Party Services"). `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`. Only that one block is a derived copy of the provider map; the reconciliation must be scoped to it so unrelated allowances (`data:`, `https:`, fonts) are not narrowed.

# Recommended Direction

Execute in dependency order so each surface consumes an already-correct upstream, and stage the highest-risk piece (the gate) last.

**Step 1 — Correct and single-source the generator (the authoritative set).** `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`.
- Step 2: add `https://www.googletagmanager.com` to `img_src` and `connect_src`, not `script_src` alone (it serves `/td`, `/a`, `/g/collect` beacons at runtime).
- Step 3: add `https://region1.google-analytics.com` to `img_src` and `connect_src`; retain `www.google-analytics.com` and `analytics.google.com`; drop the "may load images for debugging" framing that under-scopes `img_src`.
- Step 4: add `https://www.clarity.ms` and the Clarity wildcard to `img_src` in addition to `script_src`/`connect_src`.
- Add `frame_src` initialization (Step 1 block) seeded with `self`, and push `https://www.googletagmanager.com` (the `/ns.html` noscript host, confirmed live at `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` lines 149-159) when `container.type == "gtm"`.
- Update the Domain Reference tables (lines ~146-185), the Step 7 output block (add the `frame_src` emission loop), and the Validation checklist (assert directive-level completeness per provider, not "domain added").
- Preserve the Step 5 Tamdoma first-party entries (Lens, `*.pages.dev`, `*.workers.dev`) byte-for-byte.

**Step 2 — Plumb the `frame_src` key through the contract, as one atomic change.** These four surfaces must move together:
- Template: add `frame_src:` + `{frame_src_yaml}` under `security.csp_hints`. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`.
- Schema: add `frame_src` to the `csp_hints` definition (lines 159-178, `default: [self]`) **and** to the embedded `example` block (lines 237-258). `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`.
- Contracts doc: add `frame_src` to the CSP Hints section and fix the Clarity mapping there to include `img_src` + the wildcard (lines 347-355 currently map Clarity to `script_src`/`connect_src` only). `.claude/skills/arch-create-analytics-config/kit/contracts.md`.
- Config Schema Reference echo in the apply subroutine: add the `frame_src` key so the shape is complete (lines 154-196). `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`.

**Step 3 — Reconcile the two derived copies, scoped and labelled.**
- `csp-security-guide.md`: edit **only** the "Relaxed for Third-Party Services" block (lines 149-159) — add `frame-src https://www.googletagmanager.com`; add `https://www.googletagmanager.com` and `https://region1.google-analytics.com` to `img-src`; add `https://region1.google-analytics.com` to `connect-src`; add Clarity origins. Preserve the fonts (`fonts.googleapis.com`, `fonts.gstatic.com`), Lens, `*.pages.dev`, `*.workers.dev`, `data:` allowances. Do not touch the generic Strict/Astro-native/middleware/platform examples. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`.
- `gtm.md` header comment (lines 30-38): add `region1.google-analytics.com` and the Clarity origins; it already carries `frame-src` and `img-src` for googletagmanager. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`.
- Add a one-line "derived from the analytics phase's `security.csp_hints`; edit that, not this" back-pointer to both, labelled explicitly derived, satisfying AC#2's authoritativeness test.

**Step 4 — Add the completeness gate as a required, blocking High finding.** `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`.
- Extend codebase mode (the existing "Check middleware/headers code / meta tags for CSP" bullets, lines 45-48) to locate the emitted CSP transport-agnostically and to read `security.csp_hints` from `analytics-config.yaml`.
- Add a new finding, distinct from the existing "CSP header exists = Medium" row (line 37): for each directive, if any origin present in `csp_hints` is absent from the located CSP's matching directive, emit a **required, blocking High-severity** finding naming the missing origin(s) and directive(s).
- Wire it into the parent's Validation Mode (Step V6 dispatch) so a miss blocks the deploy/review lane. No separate build-time HALT (C1, per the settled decision).

# Risks

- **High — gate becomes a fifth map copy.** If the audit hardcodes provider origins instead of reading `csp_hints`, it reintroduces the DRY defect and must be hand-synced forever. Mitigation: `csp_hints` is the oracle; the gate compares the CSP against it and never re-derives. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`.
- **High — expected-set co-location.** In codebase mode the gate must actually find `analytics-config.yaml` in the audited project to obtain `csp_hints`. `security-audit.md` today only inspects headers/middleware/meta and never opens the analytics config. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`. Evidence item: confirm where `analytics-config.yaml` lives relative to the built site the audit runs against, and make the config-locating step explicit — if the config is not present, the gate has no oracle and that state must be a named finding, not a silent pass.
- **Medium — partially-supported `frame_src` key.** Generator Step 7, template placeholder, schema (definition + example), contracts doc, and apply-config echo must land together; any subset ships a half-wired directive. Mitigation: Step 2 is one atomic change with a template-renders check.
- **Medium — Clarity wildcard ambiguity.** The schema `example` block comments already suggest `https://c.clarity.ms` (lines 242, 249), while the planning brief proposes `*.clarity.ms`. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`. Shipping two different Clarity wildcards across surfaces would recreate divergence. Verify the correct Clarity ingest host(s) against provider docs or a reproducible network capture before landing, and use one form everywhere.
- **Medium — over-reaching doc reconciliation.** `csp-security-guide.md`'s generic examples legitimately carry `data:`/`https:`/fonts allowances; narrowing them while fixing the analytics block would regress unrelated CSP guidance. Mitigation: scope the edit to the "Relaxed for Third-Party Services" block only.
- **Low — Clarity `img_src` evidence.** Both the generator and contracts omit Clarity from `img_src`; adding it must be backed by the actual Clarity ingest/beacon endpoints, not inferred.

# Simpler Alternative

The genuinely smaller change is Steps 1-3 only — correct the generator, plumb `frame_src`, reconcile the two derived copies — and skip the gate. It is rejected because it satisfies AC#1/AC#2 but not AC#3: with no verification step, the next provider addition or CSP hand-edit silently re-drifts, which is the recurrence the issue exists to stop. What is safe is *staging*, not *dropping*: land Steps 1-3 as the map-correctness unit and Step 4 as the immediately-following gate unit, since Step 4 is the highest-risk piece and depends on the finalized `csp_hints` shape. This keeps each change's blast radius small without reopening the acceptance-coupled single-issue scope the planning brief settled.

# Checklist

## Step 1 — Generator (authoritative set)
- [ ] `security-hints.md` Step 2: `www.googletagmanager.com` → `img_src` + `connect_src` (not `script_src` only).
- [ ] Step 3: add `region1.google-analytics.com` to `img_src` + `connect_src`; keep existing GA4 hosts; remove the under-scoping "debug images" framing.
- [ ] Step 4: add `www.clarity.ms` + Clarity wildcard to `img_src` (in addition to `script_src`/`connect_src`).
- [ ] Add `frame_src` init (`self`) + GTM `www.googletagmanager.com` noscript host gated on `container.type == "gtm"`.
- [ ] Update Domain Reference tables (~lines 146-185), Step 7 output block (emit `frame_src`), and Validation checklist (directive-level completeness).
- [ ] Preserve Step 5 Tamdoma entries (Lens, `*.pages.dev`, `*.workers.dev`) unchanged.

## Step 2 — `frame_src` contract plumbing (atomic)
- [ ] `analytics-config.yaml.j2`: add `frame_src:` + `{frame_src_yaml}` placeholder under `security.csp_hints`.
- [ ] `config-schema.yaml`: add `frame_src` to the `csp_hints` definition **and** the embedded `example` block.
- [ ] `contracts.md` CSP Hints: add `frame_src`; fix Clarity mapping to include `img_src` + wildcard.
- [ ] `apply-config.md` Config Schema Reference: add the `frame_src` key.
- [ ] Verify the template renders with a real `frame_src` value (no leftover `{frame_src_yaml}`).

## Step 3 — Reconcile derived copies (scoped + labelled)
- [ ] `csp-security-guide.md`: fix only the "Relaxed for Third-Party Services" block — add `frame-src`, correct `img-src`/`connect-src`, add Clarity; preserve fonts/Lens/Workers/Pages/`data:`.
- [ ] Do **not** modify the generic Strict/Astro-native/middleware/platform examples.
- [ ] `gtm.md` comment (lines 30-38): add `region1.google-analytics.com` + Clarity origins.
- [ ] Add explicit "derived — edit `security.csp_hints`, not this" back-pointer + derived label to both copies.

## Step 4 — Completeness gate (Fork C1)
- [ ] `security-audit.md` codebase mode: locate `analytics-config.yaml` and read `security.csp_hints` as the expected set.
- [ ] Locate the emitted CSP transport-agnostically (header file, middleware, meta).
- [ ] Per directive, emit a required, blocking **High** finding naming any `csp_hints` origin missing from the located CSP; keep the existing "CSP exists = Medium" check intact.
- [ ] Handle "no `analytics-config.yaml` found" as an explicit named finding, not a silent pass.
- [ ] Wire the gate into the parent Validation Mode (Step V6) so a miss blocks the deploy/review lane.

## Verification & regression
- [ ] Enabling GTM + GA4 (+ Clarity) yields `csp_hints` whose per-directive union permits every provider runtime origin, `frame_src` included.
- [ ] The gate fails a fixture whose CSP omits one required origin, and passes when the CSP is complete.
- [ ] `bun run hooks:typecheck` / `bun run hooks:verify` pass if any `.ts` or schema-consuming hook is touched.
- [ ] No regression to non-analytics origins (fonts, Lens, Workers, Pages, `data:`).
- [ ] Post-change, no *authoritative* provider-origin table exists outside `security.csp_hints`; every retained doc example is labelled derived and back-points to it.
- [ ] One Clarity wildcard form used consistently across generator, contracts, schema example, and derived copies.

## Rebuttal Addendum

Rebutting Codex's independent implementation position (`implementation/codex.md`).

**Convergence on the load-bearing decision.** Codex and I independently reached the same central constraint: the audit gate compares the located CSP against `analytics-config.yaml`'s `security.csp_hints` and never re-encodes the provider→origin matrix (Codex Position ¶2; my Position ¶1). Because neither read the other first, that agreement is evidence the host codebase forces the oracle-reuse shape, not a shared preference. No fork exists on the gate's core mechanism, on A1 single-source, on B1 `frame_src`, or on the four-surface plumbing set. The rebuttal is therefore about execution precision, not direction.

**Two refinements I adopt from Codex.**

1. **Evidence-gathering as an explicit first execution step, scoped.** Codex elevates "record the provider-origin evidence before encoding it" to Step 1 of its plan (Codex Direction ¶1); I had it only as risk footnotes (my Risks: Clarity wildcard, Clarity `img_src`). Codex is right that it belongs in the ordered structure, not the margins. My one refinement: scope the evidence step to the origins that are actually unsettled — the Clarity wildcard spelling (`*.clarity.ms` vs the schema example's `c.clarity.ms`, lines 242/249 `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`), Clarity's `img_src` ingest host, `region1.google-analytics.com`, and the `www.googletagmanager.com` beacon paths. The already-confirmed hosts (`www.google-analytics.com`, `analytics.google.com`) do not need re-litigation; a blanket "evidence for the whole matrix" step reopens settled origins for no gain.

2. **The set-containment check must be `default-src`-fallback-aware.** Codex's "audit false positives from CSP syntax parsing … directive inheritance" risk (Codex Risks ¶5) exposes a real gap in my Position's framing. I described the gate as plain per-directive set-containment, but CSP fetch directives fall back to `default-src` when the named directive is absent — a CSP that omits `img-src` and relies on a permissive `default-src` legitimately permits image beacons, and a naive "origin must appear literally in `img-src`" check would raise a false High finding against it. The oracle comparison stays exactly as I framed it (`csp_hints` is the expected set); the *comparison semantics* must treat an origin as present in a directive if it appears there **or**, when that directive is absent from the located CSP, in `default-src`. I fold this into the central constraint. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`.

**Three points where my position is more complete and I hold.**

1. **The missing-oracle state.** Codex's Direction ¶5 says the gate "uses the provided analytics config path," which assumes the config is handed in and present; it does not say what happens when the audit runs against a built site where `analytics-config.yaml` is not co-located or not passed. `security-audit.md` today only inspects server config, middleware/headers, and meta CSP — it never opens the analytics config `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`. So "locate the config" is a real step that can fail, and a failure to find the oracle must be an explicit named finding, not a silent pass (my Risks: expected-set co-location). I hold this — it is the difference between a gate that blocks and a gate that quietly no-ops.

2. **Template placeholder atomicity.** Codex lists `analytics-config.yaml.j2` among the plumbing surfaces (Codex Direction ¶3) but treats it as flat "schema/template alignment." The template injects CSP through `{script_src_yaml}`-style placeholders, not literal YAML `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`, so `frame_src` requires a `frame_src:` key **and** a `{frame_src_yaml}` placeholder **and** the generator's Step 7 output loop emitting `frame_src` — all in one change, or the template ships an unfilled placeholder. This atomicity is an execution constraint Codex's framing omits; I hold it.

3. **Scope the guide edit to one block.** Codex names "doc example overreach" as a Medium risk (Codex Risks ¶4) yet its Direction ¶4 says to "keep only an illustrative example labelled as derived." That wording reads as reducing `csp-security-guide.md` to a single example — which would delete the generic Strict/Astro-native/middleware/platform CSP examples that are not analytics-derived `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`. My scoping (edit only the "Relaxed for Third-Party Services" block, lines 149-159; leave the generic examples untouched) resolves the tension Codex's own risk flags. I hold the narrower scope.

**Net.** No decision fork remains; both positions endorse A1/B1/C1 and the oracle-reuse gate. Synthesis should merge Codex's evidence-first ordering and the `default-src`-fallback-aware comparison into my four-step structure, and keep my explicit missing-oracle finding, template atomicity, and single-block guide scope. The execution plan is ready to synthesize.

## Addendum Log

- 2026-07-01 — Claude independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and a grounding pass over the eight live surfaces named in the planning brief; peer `implementation/codex.md` not read. Grounding surfaced two execution-level facts beyond the planning brief: the config template uses `{..._yaml}` placeholder injection (so `frame_src` must move atomically with the generator's Step 7 output), and `csp-security-guide.md` mixes generic non-analytics examples with the one analytics-derived block (so reconciliation must be scoped). Central execution constraint recorded: the audit gate must use `security.csp_hints` as its oracle rather than a re-hardcoded provider map.
- 2026-07-01 — Claude implementation rebuttal addendum written against Codex's independent implementation position (`implementation/codex.md`); Codex's rebuttal addendum not read (still pending). Convergence confirmed on the oracle-reuse gate and A1/B1/C1. Adopted two Codex refinements: evidence-gathering as an explicit (scoped) first execution step, and a `default-src`-fallback-aware set-containment check. Held three completeness points: explicit missing-oracle finding, template placeholder atomicity, and single-block scope for the `csp-security-guide.md` reconciliation.
