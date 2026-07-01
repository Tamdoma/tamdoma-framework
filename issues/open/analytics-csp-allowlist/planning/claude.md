# Position

The defect is not "the CSP is too strict." It is that the framework encodes the *same provider→origin knowledge in three places*, each with a different subset of the truth, and never checks the result against what the providers actually do at runtime. Fixing individual missing origins without collapsing the copies would just re-seed the divergence on the next edit. So the planning target must be structural: one authoritative map, corrected, with the other surfaces demoted to derived, plus one verification step that can catch a future omission.

The authoritative source already exists and is already the machine-consumed artifact: `security-hints.md` emits `security.csp_hints` with `script_src` / `connect_src` / `img_src` keys, and the build authors the header from those hints (`.claude/workspaces/website/blueprints/local-business-website.md:804` — "CSP headers from analytics-config.yaml security.csp_hints"). Because `csp_hints` already carries directive placement, the bug is precisely a *directive-assignment* bug in the generator, not a missing-transport bug. That makes the generator the natural single source, and the two docs (`csp-security-guide.md` "Relaxed" example, `gtm.md` component comment) the copies that must stop encoding origins independently (`.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`).

Applying the six planning lenses:

- **Intent / root-cause:** The operator's mental model is "the framework generated the CSP from the analytics plan, so the analytics it planned is allowed to run." The root cause is that the generator's per-directive assignment is wrong (script-only for a host that also serves beacons), and nothing verifies the union. Patching the reference example alone treats the symptom.
- **Systems:** Three surfaces, three answers. `gtm.md` is actually the *most* complete (it already carries `img-src` for googletagmanager.com and a `frame-src`, lines 30-38) yet omits `region1.google-analytics.com` and Clarity; `security-hints.md` and `csp-security-guide.md` share the narrower `img-src` gap. Whichever a site copies from decides which beacons it blocks — a classic duplicated-contract failure (`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`).
- **Security:** Adding these origins is not "loosening" — they are the providers' real runtime endpoints, so permitting them restores intended function without widening attack surface beyond what enabling the provider already implies. The only genuine breadth is Clarity's `*.clarity.ms` wildcard, which is provider-appropriate for its rotating ingestion subdomains and should be called out, not avoided.
- **Scale:** The fix is a shared contract, so one correct map fixes every current and future allowlist-CSP site by construction — the same lever that caused the recurrence now cures it.
- **QA:** The missing piece is a check. `apply-config.md` step 6 only prints hints for a human; `security-hints.md`'s validation only asserts "domain added," never "set complete." The existing audit surface `test-audit-technical-seo/subroutines/validation/security-audit.md` already checks that a CSP header exists in codebase mode but never cross-references it against the enabled providers — that is the natural, reuse-first home for the completeness gate.
- **DRY:** The whole issue *is* a DRY violation. The correct resolution is to eliminate the duplication (one source, derived copies), not to carefully keep three copies in sync forever.

# Recommended Direction

1. **Single-source the map in the generator (Fork A → A1).** Keep `security-hints.md` authoritative and correct its directive assignment:
   - `www.googletagmanager.com` → `script_src` **and** `img_src` **and** `connect_src` (it serves the container script, the `/td` and `/a` image-beacons, and `/g/collect` uploads).
   - `region1.google-analytics.com` → `img_src` and `connect_src` (regional GA4 collection).
   - Keep `www.google-analytics.com` and `analytics.google.com`; ensure `www.google-analytics.com` is in `img_src` and `connect_src`.
   - Clarity (when enabled): `www.clarity.ms` **and** `*.clarity.ms` → `script_src`, `img_src`, `connect_src`.
   - Update the Domain Reference tables and Step 7 output block to match, and rewrite the Validation checklist to assert directive-level completeness.
2. **Introduce `frame_src` on the contract (Fork B → B1).** The GTM `<noscript>` iframe host (`www.googletagmanager.com/ns.html`) is load-bearing and should be machine-emitted like every other directive. Add `frame_src` to `security-hints.md`, `kit/templates/analytics-config.yaml.j2`, and the config schema/contracts so it flows end to end. This is the one workstream with real blast radius and must be verified through `bun run hooks:typecheck` / `hooks:verify` if schema files are typed.
3. **Demote the two doc copies to derived.** Correct `csp-security-guide.md`'s "Relaxed" example and `gtm.md`'s component comment to the fixed map, and add a one-line pointer in each that the authoritative source is the analytics phase's `csp_hints`, so a future edit to one doesn't silently re-diverge.
4. **Reuse the existing audit surface for the gate (Fork C → lean C1).** Extend `security-audit.md` codebase mode to read the enabled providers from `analytics-config.yaml` and assert each provider's required origins appear in the located CSP, raising a High-severity finding on a miss. I lean C1 because the build skill does not author the final CSP header (transport is downstream and explicitly out of scope), so a hard build-time HALT (C2) often has no CSP to inspect at build time, whereas the audit already knows how to locate a CSP in codebase mode. If the operator insists on a true "fail the build/deploy," that is Fork C's open call.

# Risks

- **`frame_src` plumbing blast radius.** Adding a new `csp_hints` key touches the generator, the template, and the schema/contracts. If any surface is missed, the noscript-frame origin silently stays absent — the exact failure class we are fixing. Mitigate by tracing the key end to end and running hook verification.
- **Wildcard breadth.** `*.clarity.ms` is broader than a single host. It is provider-appropriate but should be documented as an intentional, scoped exception so a future reviewer doesn't "tighten" it back into the bug.
- **Gate false-negatives across transports.** Because the CSP can live in `_headers`, middleware, or a meta tag, a completeness check that only inspects one transport will miss real omissions. The gate must locate the CSP wherever authored (the same problem `security-audit.md` codebase mode already handles).
- **Fork C mismatch with acceptance criterion #3.** The seed asks a step to "fail the build/deploy," but grounding shows the build does not own the header. If the operator requires a hard build failure, we need to define *where* the CSP is located at build/deploy time before committing to C2.

# Simpler Alternative

Minimal-blast-radius variant: fix only the directive placement in `security-hints.md` and the two doc copies, **skip** the `frame_src` schema plumbing (document the noscript `frame-src` as a manual note in the CSP guide instead), and **skip** the automated gate (add a directive-completeness item to the generator's Validation checklist as a manual step). This satisfies the "beacons work" acceptance criterion for script/img/connect and keeps the change to prose/table edits with no schema churn. It deliberately trades away acceptance criterion #3 (automated fail) and leaves the noscript-frame origin outside the machine-emitted contract. Reasonable if the team wants the beacon fix shipped fast and is willing to track the frame + gate as follow-ups; not sufficient if "no manual edit, ever, verified" is firm.

# Checklist

- [ ] Correct directive assignment in `security-hints.md` Steps 2-4 (googletagmanager → img/connect; region1 → img/connect; Clarity → script/img/connect + `*.clarity.ms`).
- [ ] Update `security-hints.md` Domain Reference tables, Step 7 output block, and Validation checklist to directive-level completeness.
- [ ] Decide Fork B; if B1, add `frame_src` to `security-hints.md`, `kit/templates/analytics-config.yaml.j2`, `kit/config-schema.yaml`, and `kit/contracts.md`; confirm `apply-config.md` schema reference includes it.
- [ ] Correct `csp-security-guide.md` "Relaxed" example and add the "authoritative source is csp_hints" pointer.
- [ ] Reconcile `gtm.md` component comment (add region1 + Clarity) and add the same pointer.
- [ ] Decide Fork C; if C1, extend `security-audit.md` codebase mode with provider-origin completeness cross-check → High-severity finding.
- [ ] Verify the three surfaces agree post-change; no divergent hardcoded copy remains.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` if any `.ts`/schema file is touched.
- [ ] Confirm non-analytics origins (Lens, `*.pages.dev`, `*.workers.dev`, fonts) are preserved unchanged.

## Rebuttal Addendum

Measured against Codex's independent planning position, the two positions converge far more than they diverge, and the convergence is worth stating plainly because it was reached independently: both land on A1 (keep `security-hints.md` as the single `security.csp_hints` producer), B1 (`frame_src` becomes a first-class emitted directive), and C1 (the completeness check lives in the existing audit surface, not a new build-time owner). Since neither side read the other before writing, that agreement is evidence the host-codebase shape forces this path rather than a stylistic preference (`.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`).

Where I would sharpen Codex is Fork C. Codex treats C1-with-blocking-semantics as settled by the codebase and would have synthesis simply pick C1, wording any deploy failure as "make this audit required in the deployment/review lane" rather than an `apply-config` halt. I agree on the *mechanism*: `apply-config.md` step 6 only prints the hint domains and does not author or own the final CSP transport, so a hard halt there would be inspecting a file the build subroutine never produces (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`). What the two of us should not retire between ourselves is the *acceptance* question. The seed's acceptance criterion #3 asks for a step that "fails the build/deploy"; a required High-severity audit finding in the review/deploy lane is the right implementation of that intent, but whether it *counts as satisfying* AC#3 is an operator call about acceptance semantics, not a codebase fact either consultant can close. So this narrows my own earlier "operator may still want C2": the mechanism is C1, full stop — but synthesis should surface, not bury, that C1 reframes AC#3 from "hard build failure" to "required audit gate," and let the operator confirm that reframing (`.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`).

On Codex's evidence caveat — that the exact provider-origin matrix, and `*.clarity.ms` specifically, must be backed by provider docs or reproducible network captures rather than repo inference — I agree, and reinforce it with a grounding point that makes it cheap rather than burdensome: the analytics skill already carries a docs lane, so the in-framework evidence source for the Google/GA4/Clarity origins already exists and need not be invented for this issue (`.claude/skills/arch-create-analytics-config/SKILL.md`). My one caution is placement: this is an implementation-phase verification item and must not be read as softening the planning decision. Planning owns the structural fix and the directive-assignment correction; the evidence pass confirms exact hosts at implementation time. Treating "prove every origin" as a planning gate would stall a decision the grounding already justifies structurally — the three surfaces demonstrably disagree and under-model the contract.

Finally, Codex's risk that reconciliation must not narrow existing non-analytics allowances (Lens, Cloudflare Pages/Workers, fonts) matches a preservation constraint already in my checklist; I treat that as full agreement and flag it as a hard non-regression item for synthesis rather than a point of contention (`.claude/skills/dev-build-astro/libraries/csp-security-guide.md`).

Net: no fork between us on A1/B1/C1. The single item worth the operator's eyes at synthesis is whether C1's "required audit gate" is an acceptable reading of AC#3's "fail the build/deploy"; everything else is converged.

## Addendum Log

- 2026-07-01 — Independent planning position written from the imported seed and a live grounding pass over the three map surfaces, the build/audit surfaces, and the config template.
- 2026-07-01 — Claude rebuttal addendum written against Codex's independent planning position; Codex's rebuttal addendum not read or answered.
