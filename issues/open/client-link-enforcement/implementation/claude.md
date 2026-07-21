# Position

The seven merged planning decisions are directly executable against the live code, but three of them collide with concrete contracts in `audit-core.ts` that the planning brief names only at the intent level. Those collisions decide the shape of the diff, so I state them as the spine of this position:

1. **Pass-side evidence has no carrier today.** `checkLinkPayload` returns `void`, and `runNamedCheck` discards every check's return, synthesizing one hardcoded `{ status: 'pass', details: 'Check passed deterministically.', evidence_paths: [] }` for any check that does not throw (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`, L311-330). Merged decision 4 requires planned/present counts to ride `details` on the verdict — but on a *passing* site the verdict is manufactured by `runNamedCheck`, not by the check. So decision 4 cannot be satisfied by editing `checkLinkPayload` alone; `runNamedCheck` must let this one check supply its own `CheckResult`.
2. **Fail-side evidence has no carrier today.** `AuditHalt`'s constructor is `(code, message)` only (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `AuditHalt`, L222-229), and `failPerSite` writes `checks: []` unconditionally (same file, `failPerSite`, L415). Merged decision 4's "carry the failed `CheckResult` through `AuditHalt` into `failPerSite`" therefore needs a real payload channel on `AuditHalt`, not just a richer message string.
3. **The uniform void-throw check pattern is the thing being bent.** All eight per-site checks are `void`-returning throwers dispatched identically in `runNamedCheck` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` L314-321). The smallest honest change is to make `check-link-payload` the one check that returns a typed `CheckResult` and have `runNamedCheck` prefer a returned result over the hardcoded pass — not to rewrite the other seven.

Everything else in the merged plan (drive off `pages[].client_link`, delete `plan.links`, tighten the audit-side `LinkPlan`, parse built HTML with node-html-parser, classify by `<footer>` ancestry, no `_schema_version` bump, weave/audit artifact split, wire post-weave validation, escape the footer) lands cleanly on the live surfaces and I adopt it as-is.

# Recommended Direction

## Audit soundness (Workstream A) — lands first

**Evidence carriers first, verdict logic second.** Establish the two carriers before touching the check body, because the check body's return type depends on them:

- Extend `AuditHalt` with one optional readonly field carrying a `CheckResult` (`checkResult?: CheckResult`), constructor-injected. Keep the existing `(code, message)` positional shape working for the seven other throwers — the field is optional and additive, so no other call site changes (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `AuditHalt`, L222-229). This is a generic mechanism, but only `checkLinkPayload` populates it initially; that is the correct amount of generality — `failPerSite` reads one field regardless of which check halted.
- In `failPerSite`, set `checks: halt.checkResult ? [halt.checkResult] : []` in place of the unconditional `checks: []` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `failPerSite`, L415). A halted site now records the failed check with its missing-list instead of an empty array; the seven other halts keep emitting `checks: []` exactly as today.
- In `runNamedCheck`, change `check-link-payload`'s branch from a void call to `const result = checkLinkPayload(siteRoot); if (result) return result;` so the check owns its verdict, and every other branch falls through to the unchanged hardcoded pass (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`, L314, L322-329).

**Tighten the audit-side type.** Rewrite `LinkPlan` so `pages` is required and each entry's `client_link` is required with `url` and `position`; delete the top-level `links?` member entirely (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `LinkPlan`, L97-108). The producer schema forbids a top-level `links` and mandates `pages[].client_link`, so the optional members were only ever satisfiable by the contract-fake fixture. Removing `links?` makes the dead tolerance branch a type error, which is the guardrail that stops it from being re-added.

**Rewrite `checkLinkPayload` to return `CheckResult`:**

- Read the plan and build the expected placement set from `plan.pages` — each `{ slug, url, position }` from `client_link` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `checkLinkPayload`, L618-623).
- Resolve each planned slug to its built HTML file via the existing `htmlFiles(dist)` + `slugForHtml(dist, filePath)` mapping — the same slug→file map `pageKindEntries` already builds (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `pageKindEntries`, L550-568). Reuse that mapping shape; do not invent a parallel slug resolver.
- Parse that page's HTML with node-html-parser (`import { parse }`), which is already the version-gated audit tokenizer asserted at preflight (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` L278, `_tokenizer_version` L356). Match a rendered `<a>` whose `href`, normalized, equals the planned URL — never a substring and never a raw-markdown `[text](url)`.
- Classify position by ancestry: an anchor with a `<footer>` ancestor is `footer`, otherwise `body`. A planned placement is present only if a matching anchor exists on the planned page in the planned position.
- Build a stable, sorted missing-list of `{ slug, url, position, reason }` (`reason` ∈ absent | wrong-position). Serialize planned/present counts + the missing-list deterministically into `details`. On any miss, `throw new AuditHalt('CLIENT_LINK_PAYLOAD_MISSING', <short message>, failResult)`. On full presence, `return` the pass `CheckResult` carrying the same counts. `evidence_paths` stays `[]` unless the missing-list is too large to read inline, in which case write one JSON artifact under the site audit dir and cite it.

No `_schema_version` bump anywhere — `details`/`evidence_paths` already exist on `CheckResult` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `CheckResult`, L88-95) and `Readiness` stays `1.0.0`.

## Weave realization (Workstream B) — source artifact only

- **Pin before changing.** Add a renderer-backed regression that feeds the current footer source `<footer>[anchor](url)</footer>` through the same Markdown pipeline the build uses and asserts the raw-markdown outcome, *before* changing the form (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`, L151). This regression is what makes the fix provable; see Risks for the renderer-availability caveat.
- **Renderer-safe footer.** Replace the footer branch's output with a real anchor: `<footer><a href="${escaped url}">${escaped text}</a></footer>`. Leave the body sentinel branch (`[text](url)`, L177) and anchor-type allocation untouched — body Markdown links render correctly; only the raw-HTML-block footer swallows Markdown.
- **Escape both interpolations.** `injectClientLink` interpolates `anchor_text` and `url` unescaped in both branches (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` L151, L177). The new real-anchor footer must HTML-attribute-escape `url` and HTML-text-escape `anchor_text`; cover with a hostile-character fixture. Escaping is a named deliverable, not an incidental.
- **Source/manifest parity + wire the guard.** After the page loop in `runPerSiteDispatch`, assert every non-refused planned `client_link` is present in the emitted `pages/<slug>.md` source and matches its `manifestPages` row, then call the already-exported `assertNoSilentlyDroppedClientLinks(handoff.pages, manifestLinksBySlug, refusals)` — it is currently dead (never invoked) (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` `runPerSiteDispatch`, L101-108; `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertNoSilentlyDroppedClientLinks`, L208-220). Compose with that guard; do not duplicate its drop logic. The parity check asserts **source**, not rendered HTML — rendered HTML does not exist at weave time (phase 10 emits `.md`; build is phase 11).
- **Preserve refusal semantics.** A refusal is an explicit, manifested outcome, not a silent drop; the parity assertion must exempt refused slugs exactly as the drop guard already does via `refusedSlugs` (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` L213-215).

## Regression fixtures (Workstream C)

- Convert the `CLIENT_LINK_PAYLOAD_MISSING` fixture from top-level `links` to schema-real `pages[].client_link`, scoped so unrelated `makeSite` fixtures do not shift.
- Cover all-present, one-missing, all-missing, wrong-page, wrong-position built outputs; each non-present case must halt, and the all-absent site must never pass.
- Assert both the pass and fail `deploy-readiness.json` carry planned/present counts, and the fail record now carries the failed check (no longer `checks: []`).
- Weave fixtures: body Markdown placement, footer render safety (raw markdown fails, real anchor passes), source/manifest parity, hostile-character escaping, explicit-refusal behavior.
- Run the targeted audit + weave suites, then `bun run hooks:typecheck` and `bun run hooks:verify`.

# Risks

- **Renderer availability for the weave regression (highest).** The "renderer-backed regression" presumes the test harness can invoke the *same* Markdown→HTML pipeline the Astro build (phase 11) uses. If that pipeline is only reachable through a full Astro build, a unit-level pin is not faithful and the regression either needs the build in-loop or must assert at the level the weaver controls (source form) plus a thin CommonMark oracle. This is the one unknown I could not close from the weave scripts alone; it must be resolved at the top of Workstream B before the footer form is changed, or the "before/after" proof is not real.
- **`node-html-parser` is version-gated but not yet imported for parsing.** The package is asserted present at preflight (L278) and labeled in readiness (L356), but no current check actually `import`s and calls `parse` — the checks use string ops and regex. Adding the first real parse call is low-risk but is genuinely new usage, not a reuse; the absence of an existing HTML-parse helper in `audit-core.ts` was confirmed by scanning its check bodies (L618-661) and DOM helpers (L542-609).
- **URL normalization is a correctness surface.** `href` match must normalize trailing slash, scheme, and case consistently between planned URL and rendered `href`, or a correctly-shipped link can false-fail (over-strict) or a near-miss can false-pass (under-strict). Pick one normalization and use it identically on both sides; fixture the boundary cases.
- **`pageKindEntries` has a fallback slug path.** When the sitemap yields no matching entries it falls back to every HTML file as its own slug (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` L564-568). The client-link check must key off the *plan's* slugs, not that fallback, so a plan slug with no built page is a miss (absent), not silently skipped.
- **Generic `AuditHalt.checkResult` invites scope creep.** Keep it a plain optional payload read only by `failPerSite`; do not grow it into a per-check evidence framework in this issue (YAGNI). Only `checkLinkPayload` populates it now.

# Simpler Alternative

Carry evidence on the **fail path only** (via `AuditHalt.checkResult` → `failPerSite`) and leave the *pass* record as the generic hardcoded string — i.e., skip touching `runNamedCheck` and skip making `checkLinkPayload` return a value. This is a strictly smaller diff (one check body + `AuditHalt` + `failPerSite`, no dispatch-layer change).

I reject it: the acceptance criterion "the deploy-readiness record stores built-vs-planned client-link counts as evidence for the check's verdict" is not conditioned on failure, and the most valuable evidence for an operator is on a *passing* site — proof the gate actually inspected N/N placements rather than vacuously passing, which is the exact failure that started this issue. The `runNamedCheck` change is three lines and touches no other check, so the simpler alternative saves almost nothing while dropping the primary anti-regression signal.

# Checklist

### A — Audit soundness (first)
- [ ] Add `checkResult?: CheckResult` to `AuditHalt`; keep `(code, message)` calls unchanged (audit-core.ts L222-229).
- [ ] `failPerSite`: `checks: halt.checkResult ? [halt.checkResult] : []` (audit-core.ts L415).
- [ ] `runNamedCheck`: `check-link-payload` branch returns the check's `CheckResult`; others unchanged (audit-core.ts L314, L322-329).
- [ ] Rewrite `LinkPlan`: required `pages`, required `client_link {url, position}`, delete `links?` (audit-core.ts L97-108).
- [ ] Rewrite `checkLinkPayload`: build expected set from `plan.pages[].client_link`; resolve slug→HTML via `htmlFiles`/`slugForHtml`; parse with node-html-parser; match `<a href>` by normalized URL; classify by `<footer>` ancestry; stable-sorted counts + missing-list into `details`; halt-with-`checkResult` on miss, return pass `CheckResult` on full presence (audit-core.ts L618-623).
- [ ] No `_schema_version` bump; `Readiness` stays 1.0.0.
- [ ] Preserve all seven sibling critical checks byte-for-byte in behavior.

### B — Weave realization (source only)
- [ ] Renderer-backed regression pinning current `<footer>[anchor](url)</footer>` outcome before changing it (content-weaver-contract.ts L151) — resolve renderer-availability risk first.
- [ ] Replace footer with `<footer><a href="…">…</a></footer>`, real anchor; body sentinel branch unchanged (L177).
- [ ] HTML-escape `url` (attribute) and `anchor_text` (text) in the footer form; hostile-character fixture.
- [ ] After the loop in `runPerSiteDispatch`: source/manifest parity assertion + call `assertNoSilentlyDroppedClientLinks` (per-site-dispatch.ts L101-108; contract L208-220).
- [ ] Exempt refused slugs from parity, matching the drop guard's `refusedSlugs` (contract L213-215).

### C — Fixtures + verification
- [ ] Convert `CLIENT_LINK_PAYLOAD_MISSING` fixture to `pages[].client_link`; scope so other `makeSite` fixtures don't shift.
- [ ] Audit cases: all-present, one-missing, all-missing, wrong-page, wrong-position → each non-present halts.
- [ ] Assert pass and fail readiness records carry counts; fail record no longer `checks: []`.
- [ ] Weave cases: body placement, footer render safety, source/manifest parity, escaping, refusal.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.

## Rebuttal Addendum

Codex's independent position and mine converge on the audit spine — delete the producer-invalid top-level `LinkPlan.links`, make `checkLinkPayload` return a typed `CheckResult`, have `runNamedCheck` return it directly, carry deterministic evidence on both pass and fail, keep `_schema_version` at `1.0.0`, emit an escaped explicit `<footer><a href>`, and extend-then-invoke the dead `assertNoSilentlyDroppedClientLinks` guard. That agreement is real, not restated for comfort: Codex independently wants pass-side evidence too, which vindicates my rejection of the fail-only simpler alternative. Three of Codex's points are sharper than mine, and I concede them outright; one is a plain addition I adopt; I hold my framing on the rest.

**Concede 1 — evidence-carrying `AuditHalt` subtype, not my optional field.** I proposed `checkResult?: CheckResult` on the base `AuditHalt` (audit-core.ts `AuditHalt`, L222-229). Codex is right that this weakens the shared error contract: an optional field that is populated for exactly one halt code and `undefined` for the seven other throwers is a nullable that secretly encodes which check halted — precisely the illegal-state-made-representable my own discipline forbids. A `LinkPayloadHalt extends AuditHalt` carrying a **required** `checkResult` is caught by the unchanged `error instanceof AuditHalt` guard in `runPerSite` (audit-core.ts L336) and lets `failPerSite` branch on the real runtime type (`halt instanceof LinkPayloadHalt` → `checks: [halt.checkResult]`, else the existing `checks: []`) (audit-core.ts `failPerSite`, L415). This also answers my own "generic field invites scope creep" risk better than my mitigation did — the base contract simply does not change. Adopt the subtype; drop the optional-field variant.

**Concede 2 — the `home` → `index` slug adapter is a correctness gap I missed.** My position said "a plan slug with no built page is a miss (absent)." Codex correctly shows that rule would false-fail the home page: the shipped planner example emits `slug: "home"` (`.claude/skills/write-network-link-plan/examples/link-plan.example.info_or_blog.json` L11), while `slugForHtml` names the root output `index` (audit-core.ts `slugForHtml`, L591-593). So the plan slug `home` must be resolved to the built `index` page before the "absent" verdict can fire; without that adapter my soundness fix manufactures a new false failure on every home page. Adopt Codex's explicit `home`→`index` resolution as a named step in Workstream A, and scope the "absent" reason to slugs that resolve to no built file *after* that mapping.

**Concede 3 — no faithful renderer harness exists, so pin at the source boundary, not a fabricated renderer.** My highest-listed risk asked whether a "renderer-backed regression" could pin the current footer's render outcome before changing it. Codex answers it from the dependency surface, and I confirmed it in this pass: there is no CommonMark/Markdown renderer in `package.json` (no remark/marked/markdown-it/micromark), so any in-test "render" would be a renderer we invented, not the Astro pipeline the build uses — false confidence, exactly Codex's caution. I withdraw the renderer-backed pin. The weave regression asserts the **emitted source bytes** it owns (old form is a Markdown link inside a raw-HTML `<footer>` block, which CommonMark leaves unconverted; new form is an explicit escaped `<a>`), and the **audit's DOM check is the real backstop** that closes the raw-markdown hole end-to-end — a literal `[text](url)` ships with no `<a href>`, so `checkLinkPayload` halts. Codex's point 6 conditioned this on "unless the peer identifies a production-equivalent renderer harness"; as the peer, I close that condition — none exists — so boundary regressions stand.

**Adopt — update the post-weave contract doc.** Codex names a surface I did not: `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`, whose documented procedure only checks manifest-or-refusal presence and never proves emitted source bytes. Since the planning brief already recorded that post-weave validation is documented-but-not-executed, updating that doc to describe source/manifest/refusal parity is part of closing the tension, not scope creep. Adopt it into Workstream B.

**Refine, not reject — match the exact injection form, not a substring.** Codex's risk that "source substring checks can be fooled by unrelated prose" is correct and tightens my own parity step: the Workstream B source assertion must match the exact string `injectClientLink` emits for the planned position (the footer `<a>` form or the body sentinel replacement `[text](url)`), keyed to the manifest row — not a bare `body.includes(url)`, which the audit already proved is the substring weakness that started this issue (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`, L141-180).

**Hold — my decomposition of the pass-side carrier stays the load-bearing framing.** Codex asserts that `runNamedCheck` "discards check-specific success evidence"; my position explains the mechanism (the hardcoded `{ status:'pass', details:'Check passed deterministically.' }` is manufactured by `runNamedCheck`, not the check, so pass-side evidence is impossible without the return-path change) (audit-core.ts `runNamedCheck`, L311-330). Both reach the same three-line edit; I keep the mechanism framing because it is what tells the implementer *why* the change is mandatory rather than cosmetic.

Net: no residual fork survives. Every point where Codex and I differed resolves to Codex's option (subtype, home-adapter, boundary regression) or to a shared refinement; the rest is agreement. Synthesis can fold both files into one execution brief without a user decision.

## Addendum Log

- Scaffold created during portable seed import of `client-link-enforcement`.
- Initial independent implementation position: grounded the seven merged planning decisions against live `audit-core.ts`, `per-site-dispatch.ts`, and `content-weaver-contract.ts`; identified that pass-side and fail-side evidence both lack a carrier today (`runNamedCheck` hardcodes the pass verdict; `AuditHalt`/`failPerSite` drop the failed check), and made the `AuditHalt.checkResult` + `runNamedCheck` return-path changes the spine of the audit fix; flagged renderer-availability for the weave regression and URL normalization as the two live risks.
- Implementation rebuttal round 1 against Codex's independent position: conceded three sharper Codex points (evidence-carrying `LinkPayloadHalt` subtype over my optional field; `home`→`index` slug adapter to avoid a new home-page false failure; boundary regressions since no faithful Markdown renderer exists in deps), adopted the post-weave doc update, and folded in exact-injection-form matching. Grounded `home` slug in the planner example, origin-only `normalizeOrigin`, and the renderer absence. No residual fork; ready to synthesize.
