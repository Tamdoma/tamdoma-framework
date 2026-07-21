# Position

The brief's framing is correct and the root cause is confirmed in live code, but the grounding pass surfaced three structural facts that the plan currently under-specifies and that should drive the implementation shape:

1. **The soundness fix must verify against the built `dist` HTML, never the weave manifest.** The audit runtime has a second, tempting source of truth: `04-content/weave-manifest.json` already records `pages[].links[]` with `kind: 'client'`, `target_url`, and `position`, and `checkDilutorProvenance` already reads it (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`). Verifying the client payload against that manifest would be easier — but the manifest is the *weaver's self-report*, and the weaver (or the downstream DOM-anonymizer) is exactly the component that failed. Trusting it reproduces the false-assurance class. The sound check must parse the shipped `dist/**/*.html` for each planned page.

2. **The current check is structurally unable to carry evidence, and the readiness schema is closed.** `runNamedCheck` calls `checkLinkPayload(siteRoot)`, which returns `void` and only throws; a passing check gets a hardcoded `{ status: 'pass', details: 'Check passed deterministically.', evidence_paths: [] }` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`). The readiness schema pins each check item to exactly `id/name/status/severity/details/evidence_paths` with `additionalProperties: false`, and `_schema_version` is `const "1.0.0"`; `validatePostAudit` enforces it (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json`). So "store built-vs-planned counts as evidence" cannot be a new JSON field without a schema+version change — the lowest-complexity path is to carry the summary in the existing `details` string and (optionally) a written evidence artifact referenced through `evidence_paths`, which means `checkLinkPayload` must start *returning* evidence and `runNamedCheck` must thread it.

3. **The existing regression fixture passes on a shape production never emits.** `makeSite` writes `link-plan.json` as `{ links: [{ url: 'https://client.example/', required: true }] }` — the top-level `links` array — so the current `CLIENT_LINK_PAYLOAD_MISSING` test only ever exercises the `plan.links` path (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`). The real planner emits per-page `client_link` and no top-level `links` (`.claude/skills/write-network-link-plan/SKILL.md`). This is why the bug is invisible in test: the fixture and the production planner disagree on the link-plan shape, and the check happens to read the fixture-only field.

# Recommended Direction

Land the audit-soundness fix first (it is independently valuable and fully root-caused), then the weave realization, then fixtures — matching the settled scope.

**Workstream A — sound `checkLinkPayload` (audit-core.ts).**
- Build the expected set from `plan.pages[].client_link` (`{ url, position }`), not `plan.links` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`). Keep tolerating a `plan.links` if present, but drive correctness off `pages[]`.
- For each planned page, read that page's `dist` HTML and parse it with `node-html-parser`, which is *already* a required audit runtime dependency (preflight asserts `node-html-parser` major 6) (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`) — reuse it rather than adding a parser or matching by regex/substring.
- Assert an `<a href>` whose normalized href equals the normalized `client_link.url` exists on that page, and that its position matches (`footer` → anchor inside a `<footer>` ancestor; `body` → anchor in main content, outside footer). Normalize the *full* URL on both sides, not just origin — `normalizeOrigin` only compares origins and would miss path/trailing-slash mismatches (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`).
- Collect every absent or mis-positioned placement; halt `CLIENT_LINK_PAYLOAD_MISSING` (critical) if the list is non-empty. An all-absent site is the maximal case and can never pass.
- Return a compact evidence summary from the check (planned N, present K, per-slug missing list); reshape `runNamedCheck` minimally so a check *may* return `{ details, evidence_paths }` that is merged into the default result — the smallest change that threads evidence for this check without rewriting the other nine or bumping the schema (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`).
- Record plan-count vs built-HTML-count in `details`; optionally also the weave-manifest count, since the plan/manifest/HTML deltas localize whether a drop happened pre-weave (plan≠manifest) or post-weave (manifest≠HTML, e.g. anonymizer) — this makes a `pass` auditable and a `fail` diagnosable.

**Workstream B — weave realization (write-satellite-content).**
- Trace `finalize/link-plan-injection`: footer links and the `[[BODY_LINK_HOST]]` sentinel replacement, then the markdown→HTML render. The contract says "no prose is patched in after generation" and body links go only through the sentinel (`.claude/skills/write-satellite-content/SKILL.md`), so the raw-markdown symptom most likely comes from the sentinel being replaced with markdown link syntax that a later render step leaves unconverted.
- Add a per-page assertion in `validation/post-weave` that each planned `client_link` is present as valid HTML anchor markup before the weave reports success (`.claude/skills/write-satellite-content/SKILL.md`). Root-cause the drop/over-emission by code inspection (no live reproducing site exists in-repo).

**Workstream C — fixtures.**
- Fix the fixture shape mismatch: make the audit fixture emit `pages[].client_link` like the real planner so the missing-placement test fails *before* the fix. Prefer a dedicated fixture or an opt-in `makeSite` option over silently changing `makeSite`'s link-plan for all its callers, since `makeSite` is shared across many fixtures (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`).
- Add a weave fixture asserting a planned client link that renders as raw markdown fails the sound check and the post-weave assertion.

# Risks

- **Footer-vs-body detection in built HTML is the brittlest part.** If the built markup does not reliably wrap footer links in a `<footer>` ancestor, position matching will be noisy. Mitigation: base detection on the `<footer>` element; if that proves unreliable, fall back to presence-as-anchor for position (see Simpler Alternative) rather than shipping a flaky critical gate.
- **URL normalization mismatches.** Plan `client_link.url` vs built `href` can differ by trailing slash or scheme; `normalizeOrigin` covers only origin. A naive equality check could false-halt a site that *did* ship the link. Must normalize full URLs consistently.
- **Schema rigidity (`additionalProperties: false`).** Any structured-counts field added to the readiness record breaks `validatePostAudit`. Staying inside `details`/`evidence_paths` avoids a schema+`_schema_version` change and its downstream consumers.
- **Shared-fixture ripple.** Changing `makeSite`'s link-plan shape touches every fixture that builds a site; an unscoped change could perturb unrelated checks. Scope the fixture change tightly.
- **Network-wide first-run blocking (accepted).** The sound gate will fail every already-built off-plan site at once. This is the intended behavior per the settled rollout posture; call it out in rollout notes so it is not mistaken for a regression.

# Simpler Alternative

Ship a smaller first landing that closes only the two *observed* defects (0/15 absence and raw-markdown), deferring strict position enforcement:

- `checkLinkPayload` verifies, per planned page, that an `<a href>` to the normalized client URL exists in the page's `dist` HTML — presence-as-anchor, without footer-vs-body matching.
- Evidence rides in the `details` string only (planned/present counts + missing slugs); no evidence artifact, no `runNamedCheck` reshape.
- Position matching and the manifest/HTML localization counts become a fast follow-up once the confirmed defects are gated.

This still guarantees an all-absent site fails and catches raw-markdown (a markdown `[text](url)` is not an `<a>` node), which are the two failures the seed actually witnessed. It trades away mis-positioning detection — acceptable only if the operator agrees position drift is not itself shipping today.

# Checklist

- [ ] `checkLinkPayload` iterates `plan.pages[].client_link`, not `plan.links`.
- [ ] Per-page `dist` HTML parsed with the already-required `node-html-parser`; anchor matched by normalized full URL.
- [ ] Position (`footer`/`body`) verified via `<footer>` ancestry; brittle-detection fallback decided.
- [ ] Halt `CLIENT_LINK_PAYLOAD_MISSING` (critical) on any absent/mis-positioned placement; all-absent never passes.
- [ ] Evidence carried in `details` (+ optional `evidence_paths` artifact); `runNamedCheck` threads per-check `{ details, evidence_paths }`.
- [ ] No new readiness field added without a deliberate schema + `_schema_version` change; default path stays schema-compatible.
- [ ] Verify against built HTML, not the weave manifest; optionally record plan/manifest/HTML deltas for localization.
- [ ] `validation/post-weave` asserts each planned `client_link` renders as an HTML anchor.
- [ ] `finalize/link-plan-injection` markdown→HTML path traced for the raw-markdown cause.
- [ ] Audit fixture emits `pages[].client_link` (dedicated fixture or scoped `makeSite` option), failing before the fix.
- [ ] Weave fixture reproduces raw-markdown output, failing before the fix.
- [ ] Sibling critical checks unchanged; full `bun run framework:verify` green.

## Rebuttal Addendum

Codex's independent position converges with mine on the load-bearing decisions — verify built HTML not the weave manifest, classify position by `<footer>` ancestry rather than anchor text, and replace the contract-fake fixture — and its grounding pass surfaced three facts that correct or sharpen my position. I concede those, and I narrow the one place we genuinely differed.

1. **Concede: the failure path is the real evidence hole, and I under-specified it.** I framed evidence-threading as reshaping `runNamedCheck`, but that only touches the *pass* record. The deploy-blocking record is the *fail* record, and `failPerSite` hardcodes `checks: []` with only a `halt_code` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `failPerSite`). So today a halted site produces a readiness file that names no failed check and carries no missing-list — the operator gets "fail" with zero diagnosis. Codex is right that carrying the failed check plus its evidence through `AuditHalt` into `failPerSite` is part of acceptance, not polish. My Workstream A must thread evidence through *both* the `runNamedCheck` pass path and the `failPerSite` halt path.

2. **Concede and correct: the raw-markdown root cause is the footer wrapper, not the body sentinel.** My position guessed the defect "most likely comes from the sentinel being replaced with markdown link syntax" — that was both vaguer than needed and pointed at the wrong path. `injectClientLink` emits the footer placement as `<footer>[anchor](url)</footer>` — a Markdown link nested inside a raw-HTML block, which CommonMark leaves unconverted, so it ships as literal `[text](url)` (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`). The body path replaces the sentinel with `[anchor](url)` in ordinary Markdown context, which *does* render (same function). So the footer wrapper is the culprit; the body sentinel is fine. Codex's "pin the render outcome in a regression before changing the footer form, then pick the smallest renderer-safe representation" is the correct shape, and I adopt it over my body-sentinel guess.

3. **Concede: drop legacy top-level `links` entirely rather than tolerate it.** I hedged toward "keep tolerating `plan.links` if present." The producer schema makes `pages` and each `client_link` mandatory and forbids a top-level `links` member under `additionalProperties: false` (`.claude/skills/write-network-link-plan/link-plan.schema.json`), so the producer *cannot* emit the shape my tolerance branch would read — it is dead code that only served the contract-fake fixture. Codex is right on YAGNI: remove it. Separately, the audit-side `LinkPlan.pages` is currently optional (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `LinkPlan`); tightening it to match the producer is the same one-move cleanup, not a second workstream.

4. **Narrowed fork — structured evidence vs a `details` string.** This was our one real disagreement: I argued to keep evidence inside the existing `details`/`evidence_paths` fields to avoid touching the closed, `_schema_version`-pinned readiness schema; Codex argued for a strict structured evidence shape and an explicit `audit-report.schema.json` extension. Point 1 changes my weighting. Because `failPerSite` must be surgically changed regardless (the `checks: []` hole), the "avoid a schema change" savings I was protecting is largely already spent — and the acceptance criteria require fixtures to assert planned/satisfied counts and a missing-list, which a free-text `details` string is a poor deterministic target for. So I move toward Codex's typed evidence, with a scoping constraint I hold firm: add exactly one optional structured evidence object to the check-item shape, bump `_schema_version` deliberately, and do **not** loosen sibling-check validation — the other nine checks keep their current strict record. Threaded through both pass and fail paths, this converges our positions; the residual for synthesis is narrow (one typed evidence field, versioned) rather than the string-vs-schema split I originally posed.

Where Codex under-specified and I hold my addition: the footer fix's escaping discipline (Codex flags it in Risks but not the checklist) should be a named deliverable — if the renderer-safe footer becomes a real `<a>`, the `url` and visible text must be escaped and covered by a hostile-character fixture, since `injectClientLink` interpolates both unescaped today (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`). I also affirm Codex's sharper invocation point: the post-weave placement assertion must actually run from `runPerSiteDispatch`, not merely be named in the phase contract (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`), and it should compose with the existing `assertNoSilentlyDroppedClientLinks` guard rather than duplicate it (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertNoSilentlyDroppedClientLinks`).

Net: adopt Codex's failPerSite fix, its footer root-cause, and its legacy-shape removal; move to typed-but-scoped evidence; keep my built-HTML-over-manifest soundness argument (which Codex shares) and add the escaping deliverable. Little remains for synthesis to arbitrate beyond ratifying the scoped schema bump.

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate).** Codex's rebuttal made two substantive moves against my independent position. Both are correct; I concede both, and together they close the last open fork.

1. **Withdraw my round-1 schema-bump concession — Codex's narrower evidence path wins.** In round 1 I over-corrected toward a `_schema_version` bump with a new typed evidence field. Codex is right that this is unnecessary: the check-item shape already carries `details` (string) and `evidence_paths` (array), and `additionalProperties: false` only blocks *new* fields, not richer use of existing ones (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` `checks.items`). A deterministic, stable-sorted serialization of planned/present counts plus the per-slug missing list fits inside `details`, with `evidence_paths` pointing at a written JSON artifact only when the missing list is too large to read inline. The fix we now both hold is identical and needs no schema change: `checkLinkPayload` returns a typed check outcome, an equivalent failed `CheckResult` is carried through `AuditHalt` into `failPerSite` so it stops emitting `checks: []`, and counts/missing-list serialize through the existing fields (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`/`failPerSite`). This supersedes point 4 of my round-1 rebuttal: no `_schema_version` bump.

2. **Concede the weave/audit timing boundary — my independent position had a category error.** My Workstream B said the weave should "assert valid HTML anchor markup before the weave reports success." Codex correctly flags that at weave time no HTML exists: the weave emits `04-content/pages/<slug>.md` — Markdown source — and runs `validation/post-weave` there (`.claude/skills/write-satellite-content/SKILL.md` `## Outputs`). The Astro build, DOM anonymization, and audit are separate later phases (weave phase 10 → build phase 11 → dom-anonymize phase 12 → audit phase 13) (`.claude/workspaces/seo/satellite-network/runbook.md` `## Phase Reference`). So the weave can only assert exact source injection plus plan/manifest parity and fix the renderer-unsafe footer *source* form; the shipped `<a href>` — which must survive build and anonymization — can only be asserted by the post-build audit. I correct Workstream B accordingly: weave owns source-injection + manifest parity; the audit owns the rendered-anchor assertion.

3. **Legacy top-level `links` removal is already mutual** — I conceded removal in round 1, Codex argues removal in its rebuttal; no daylight remains.

Net after round 2: the only real fork — how evidence is carried — resolves to Codex's no-schema-change path, and my sole timing error is corrected. No open decision fork remains; synthesis is ratification, not arbitration.

## Addendum Log

- Scaffold created during portable seed import of `client-link-enforcement`.
- Planning grill pass ran in place of the first Claude independent position (operator requested "grill me if needed").
- Claude independent planning position written against the sharpened brief; grounded the readiness-schema rigidity, the fixture shape mismatch, and the manifest-vs-HTML soundness distinction in live code.
- Claude planning rebuttal round 1 written against Codex's independent position; conceded the `failPerSite` empty-checks hole, the `injectClientLink` footer root-cause, and legacy top-level `links` removal, and moved toward scoped typed evidence, all grounded in live code.
- Claude planning rebuttal round 2 (operator-requested deeper debate) written against Codex's rebuttal addendum; withdrew the schema-bump concession in favor of Codex's no-`_schema_version`-change evidence path, and conceded the weave/audit timing boundary; no open fork remains.
