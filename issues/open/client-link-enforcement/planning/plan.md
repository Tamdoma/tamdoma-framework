# Planning Brief

Imported from seed: `issues/open/client-link-enforcement.md`

## User Intent Snapshot

- **Requested change:** Make the per-site client-link audit sound (it must halt on any missing planned client link and can never certify an all-absent site as deploy-ready), and make the content weave faithfully realize the link plan (every planned `client_link` shipped as a rendered HTML anchor, none dropped, none left as raw markdown).
- **Outcome sought:** A satellite site that is missing planned money-site ("client") links fails the deploy gate instead of passing it; a site that passes actually carries its planned client links as real anchors.
- **Why this matters now:** The money-site linking is the entire point of the network. A live site shipped with 0 of 15 planned client links and the critical `check-link-payload` check still recorded `pass` ("Check passed deterministically."). The gate currently green-lights link-less satellites, silently defeating the deliverable.
- **Constraints and exclusions:** Do not change the link-plan strategy (deliberate footer-vs-body position and anchor-type variation is anti-footprint design and must be preserved). The one-off `dist` remediation of the affected site is out of scope. Do not weaken the audit's other critical checks.
- **Decision trigger:** Approve this planning synthesis to move into implementation planning.

## Scope

- **Audit soundness (`test-audit-satellite-network`).** Fix `checkLinkPayload` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` so it verifies the plan's real per-page client-link placements against built HTML and halts (`CLIENT_LINK_PAYLOAD_MISSING`, critical) when any is absent. Record built-vs-planned evidence in `deploy-readiness.json`.
- **Weave realization (`write-satellite-content`).** Ensure `finalize/link-plan-injection` emits every planned `client_link` as a rendered HTML anchor in the planned position, never dropped and never as raw markdown; assert per-page after weave.
- **Regression fixture.** Extend/repair the existing `CLIENT_LINK_PAYLOAD_MISSING` audit fixture and add a weave-side fixture so both the missing-placement false-pass and the raw-markdown output are reproduced before the fix and gone after.

## Non-Goals

- No change to `write-network-link-plan` position/anchor allocation strategy.
- No retention of the manual `dist` anchor patch as the systemic fix.
- No weakening of sibling critical checks (dilutor liveness, generator metadata, EXIF, lighthouse, schema validity, sitemap/robots).

## Deliverables

- Sound `checkLinkPayload` that iterates real per-page placements (`link-plan.json` `pages[].client_link`).
- Built-vs-planned client-link evidence persisted in the deploy-readiness record.
- Weave-side guarantee + post-weave assertion that planned client links render as HTML anchors.
- Regression fixtures covering both defects.

## Inputs Reviewed

- Seed report `issues/open/client-link-enforcement.md`.
- Live audit engine `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkLinkPayload`, `runNamedCheck`, `Readiness`/`CheckResult` shapes, `LinkPlan` interface).
- Audit subroutine doc `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`.
- Existing fixture `.claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts`.
- Weave skill `.claude/skills/write-satellite-content/SKILL.md` (`finalize/link-plan-injection`, `[[BODY_LINK_HOST]]` sentinel contract).
- Link planner `.claude/skills/write-network-link-plan/SKILL.md` (output contract: per-page `client_link` with `position`).
- Satellite runbook `.claude/workspaces/seo/satellite-network/runbook.md`.

## Findings

- **Confirmed root cause of the false-pass.** `checkLinkPayload` (audit-core.ts ~L618) reads `plan.links` — an *optional top-level* array — and passes when it is empty: `(plan.links || []).filter(...)`. But the real client-link placements live in `plan.pages[].client_link` (per the `LinkPlan` interface at ~L97 and the planner's output contract). The link planner emits per-page `client_link`, not a top-level `links` array, so `plan.links` is effectively always empty and the check is vacuously satisfied — it never inspects a single planned placement. A 0-of-15 site therefore passes.
- **Weak presence test.** Even where it matches, the check uses `allHtml(siteRoot).includes(link.url)` — a substring match over concatenated HTML. This cannot distinguish a rendered `<a href>` from a raw-markdown `[text](url)` string, so it cannot enforce the "anchor not markdown" contract and would false-pass on the raw-markdown symptom.
- **Generic verdict string matches the artifact.** `runNamedCheck` returns a hardcoded `status: 'pass'`, `details: 'Check passed deterministically.'` for any check that does not throw — exactly the string seen in the live deploy-readiness record.
- **Fixture may mask the gap.** The `CLIENT_LINK_PAYLOAD_MISSING` fixture removes the link from HTML "while keeping it in the link plan." If it relies on a populated top-level `links` array, it exercises a code path the real planner never produces and would not catch the `pages[].client_link` blind spot.
- **Weave placement is sentinel-based.** `write-satellite-content` places body links only through `[[BODY_LINK_HOST]]` and footer links in `finalize/link-plan-injection`; "no prose is patched in after generation." The raw-markdown symptom most likely originates in sentinel replacement / markdown→HTML rendering within that finalizer.

## Decision Framing

Forks resolved during the planning grill (operator-answered):

1. **Issue scope — settled: both fixes in one issue, audit lands first.** This issue carries audit soundness + weave realization + regression fixtures. The audit-soundness fix is sequenced first (independently valuable, fully root-caused); the weave realization is root-caused from code inspection, since no live reproducing site exists in-repo.
2. **Audit strictness — settled: rendered anchor in the planned position.** The sound check verifies each planned `client_link` renders as an `<a href>` anchor on the planned page in the planned position (footer vs body). It does NOT assert anchor-type (branded/partial/naked/exact) — anchor-type correctness stays a weave/plan concern, not an audit concern, to avoid coupling the gate to anchor-text semantics.
3. **Rollout posture — settled: hard critical fail immediately.** The sound check halts `CLIENT_LINK_PAYLOAD_MISSING` (critical) the first time it runs; any off-plan site is blocked from deploy until re-woven. No warn/stage period — a temporary non-blocking mode would re-open the exact gap this issue closes.
4. **Evidence — settled by seed:** the deploy-readiness record stores built-vs-planned client-link counts (and the per-slug missing list) as evidence for the verdict.

No open decision fork remains for planning.

## Judge Synthesis

Both consultants independently root-caused the same defect and, after one standard rebuttal round plus an operator-requested deeper round, converged on every decision — no fork survives to arbitrate. The merged decisions:

1. **Audit verifies built `dist` HTML, never the weave manifest.** The manifest is the weaver's self-report and the weaver is the failing component; trusting it reproduces the false assurance. `checkLinkPayload` parses each planned page's built HTML with `node-html-parser` (already a version-gated audit dependency) and matches an `<a href>` by normalized full URL.
2. **Position is classified by `<footer>` ancestry, not anchor text.** Footer = matching anchor with a `<footer>` ancestor; body = matching anchor outside `<footer>`. The audit never asserts anchor-type (branded/partial/naked/exact) or anchor text — that stays a weave/plan concern.
3. **Drive the check off `pages[].client_link`; delete the legacy top-level `plan.links` path.** The producer schema makes `pages` and each `client_link` mandatory and forbids a top-level `links` member, so the tolerance branch is dead code that only served the contract-fake fixture. Tighten the audit-side `LinkPlan` so `pages`/`client_link` are required.
4. **Evidence rides existing readiness fields — no `_schema_version` bump.** The check-item shape already exposes `details` and `evidence_paths`; a deterministic, stable-sorted serialization of planned/present counts + per-slug missing list fits `details`, with `evidence_paths` carrying a JSON artifact only if the list is too large to read inline. `checkLinkPayload` returns a typed check outcome, and — critically — the failed `CheckResult` is carried through `AuditHalt` into `failPerSite` so a halted site stops emitting `checks: []` and instead records the failed check with its missing-list. `_schema_version` stays `1.0.0`.
5. **Weave and audit own different artifacts.** The weave emits `04-content/pages/<slug>.md` (Markdown) at phase 10; build (11), DOM-anonymize (12), and audit (13) follow. So the weave asserts exact source injection + plan/manifest parity and fixes the renderer-unsafe footer *source* form; only the post-build audit asserts the shipped `<a href>`. The concrete raw-markdown root cause is the footer source `<footer>[anchor](url)</footer>` — a Markdown link inside a raw-HTML block CommonMark leaves unconverted. Pin the render outcome with a regression before changing the footer form.
6. **Wire post-weave validation into the dispatch success path.** `runPerSiteDispatch` currently only confirms the phase contract names `validation/post-weave`; it never runs the placement validator. The source/manifest assertion must actually execute there and compose with the existing `assertNoSilentlyDroppedClientLinks` guard.
7. **Escaping is a named deliverable.** If the renderer-safe footer becomes a real `<a>`, the URL and visible text must be escaped and covered by a hostile-character fixture, since `injectClientLink` interpolates both unescaped today.

## Decision

Land the fix in one issue, audit-soundness first, per the settled scope and the seven merged decisions above. No decision fork remains; the phase is ready for approval to begin implementation planning.

## Detailed Checklist

### Workstream A — Audit soundness (independently valuable, lands first)

- [ ] Build the expected placement set from `plan.pages[].client_link` (url + position); delete the legacy top-level `plan.links` read entirely.
- [ ] Tighten the audit-side `LinkPlan` type so `pages` and each `client_link` are required, matching the producer schema.
- [ ] For each planned placement, parse that slug's built `dist` HTML with `node-html-parser` (already a version-gated audit dependency) and require a rendered `<a href>` whose normalized full URL matches — never a substring or raw-markdown `[text](url)`.
- [ ] Classify position by `<footer>` ancestry (footer = anchor inside a `<footer>` ancestor; body = matching anchor outside it). Do NOT assert anchor-type or anchor text.
- [ ] Halt `CLIENT_LINK_PAYLOAD_MISSING` (critical) on any absent or mis-positioned placement; an all-absent site can never pass. Hard-fail critical on first run — no warn/stage period.
- [ ] `checkLinkPayload` returns a typed check outcome carrying planned/present counts + per-slug missing list (slug/url/position/reason).
- [ ] Serialize that evidence through the existing `details` (deterministic, stable-sorted) and optionally `evidence_paths` (JSON artifact only when the missing list is too large to read inline). Do NOT add a readiness field or bump `_schema_version`.
- [ ] Carry the failed `CheckResult` through `AuditHalt` into `failPerSite` so a halted site records the failed check + evidence instead of `checks: []`.
- [ ] Preserve behavior of every sibling critical check; keep their strict records unchanged.

### Workstream B — Weave realization (source-artifact ownership)

- [ ] Add a renderer-backed regression pinning the current footer source form `<footer>[anchor](url)</footer>` render outcome before changing it.
- [ ] Replace the footer with the smallest renderer-safe representation; leave body `[[BODY_LINK_HOST]]` sentinel replacement and anchor-type allocation unchanged.
- [ ] Escape the URL and visible text in any real `<a>` footer form; cover with a hostile-character fixture.
- [ ] Assert each non-refused planned `client_link` is present in the emitted `pages/<slug>.md` source and matches its manifest row (source/manifest parity) — not rendered HTML, which does not exist at weave time.
- [ ] Wire that post-weave placement validation into `runPerSiteDispatch`'s success path; compose with the existing `assertNoSilentlyDroppedClientLinks` guard rather than duplicating it.
- [ ] Preserve explicit refusal semantics and the configured halt/replan protocol (a refusal is not a silent drop).

### Workstream C — Regression fixtures

- [ ] Convert the audit fixture from top-level `links` to schema-real `pages[].client_link`; scope the change so unrelated `makeSite` fixtures do not shift.
- [ ] Cover all-present, one-missing, all-missing, wrong-page, and wrong-position built outputs; each non-present case must halt.
- [ ] Assert both pass and fail `deploy-readiness.json` records carry planned/present counts and the missing list (fail record no longer has `checks: []`).
- [ ] Add weave fixtures: body Markdown placement, footer render safety (raw markdown fails), source/manifest parity, hostile-character escaping, and explicit refusal behavior.
- [ ] Run the targeted audit + weave fixture suites, then `bun run hooks:typecheck` and `bun run hooks:verify`.

## Acceptance Criteria

- [ ] The client-link audit halts with `CLIENT_LINK_PAYLOAD_MISSING` (critical) whenever any planned placement is absent from the built site; a site missing all planned client links never receives `pass`.
- [ ] The deploy-readiness record stores built-vs-planned client-link counts as evidence for the check's verdict.
- [ ] The content-weave step emits every planned `client_link` as a rendered HTML anchor in the planned position/anchor; no planned link is dropped and none ships as raw markdown.
- [ ] A regression fixture reproduces both the missing-placement pass and the raw-markdown output before the fix and passes after.

## Constraints And Exclusions

- Preserve the link-plan's deliberate footer-vs-body and anchor-type variation (branded/partial/naked/exact); the defect is enforcement/realization, not the plan.
- The `dist` anchor patch on the remediated site is a one-off and out of scope.
- The weave root-cause is part of the work, not a precondition; the audit-soundness fix is independently valid and lands first.
- Do not weaken the audit's other critical checks; add/repair the client-link assertion alongside them.
- The sound check hard-fails critical immediately network-wide — no warn/stage period. Off-plan sites are expected to block on first run until re-woven.
- Anchor-type (branded/partial/naked/exact) correctness is enforced by the weave/plan, not by the audit; the audit asserts anchor presence, rendered form, and planned position only.

## Done Means

A satellite build that dropped any planned client link fails the deploy gate with a critical halt and auditable built-vs-planned evidence, and a passing build actually carries every planned client link as a rendered HTML anchor.

## Grounding Anchors

- `issues/config.yaml` - configured grounding entry points for the repair pass.
- `issues/.scripts/lifecycle.ts` - control-root lifecycle authority used to confirm the issue remains in `C-fix` while review repairs are applied.
- `.claude/docs/reference-index.md` - issue-relevant index rows for the audit, link planner, content weaver, editorial protocol, runbook, and lifecycle surfaces.
- `.claude/docs/llm-context.md` - canonical satellite-network and issue-lifecycle vocabulary.
- `.claude/docs/framework-overview.md` - framework verification and managed-worktree artifact vocabulary.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - current page-local `pages[].client_link` DOM evaluation, full-URL matching, position classification, and deterministic pass/fail evidence.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` - documented built-site placement and readiness-evidence contract now honored by the audit implementation.
- `.claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts` - fixture intent for preserving the plan while removing its rendered client link.
- `.claude/skills/write-network-link-plan/link-plan.schema.json` - canonical required per-page `client_link` shape and closed root schema.
- `.claude/skills/write-network-link-plan/SKILL.md` - producer contract: every page receives exactly one footer-or-body client link.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` - renderer-safe footer source, body sentinel/refusal behavior, no-silent-drop guard, and exact source-parity guard.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` - live success path that invokes both post-weave client-link guards after serialized page reads.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` - documented post-weave procedure matching the executable source/manifest/refusal checks.
- `.claude/skills/write-satellite-content/SKILL.md` - canonical weave sentinel, refusal, output, and post-weave contracts.
- `.claude/workspaces/seo/satellite-network/runbook.md` - content-weave, build, anonymize, and audit phase ordering plus link-plan mismatch recovery.

## Doc/Code Tensions

- **Vocabulary drift — resolved:** the imported seed used legacy `pbn` names. Live and configured vocabulary uses `test-audit-satellite-network` and `write-satellite-content`; the latter retains `write-pbn-content` only as an alias. This issue consistently uses `satellite` terminology.
- **Seed anchor drift — resolved:** the seed's `test-audit-pbn-network/...` and `write-pbn-content/...` paths did not resolve. The planning brief now points to their live satellite-network equivalents.
- **Audit contract inversion — resolved:** `checkLinkPayload` now follows `check-link-payload.md` and the producer schema by evaluating every required `pages[].client_link` against its planned built page, requiring a matching rendered anchor and planned footer/body position, and halting with deterministic evidence when any placement is missing.
- **Audit backing location — confirmed:** the markdown subroutine remains a concise contract descriptor; executable verdict logic remains in `audit-core.ts` and the CLI wrapper delegates to it.
- **Artifact boundary — resolved:** `write-satellite-content` proves exact serialized Markdown source/manifest/refusal parity and emits a renderer-safe explicit footer anchor; the later audit proves final per-page DOM URL and position in `dist/**/*.html`.
- **Evidence carrier — resolved:** the audit uses the existing closed `CheckResult.details` and `evidence_paths` fields, returns rich pass evidence, and preserves the failed `check-link-payload` result through `LinkPayloadHalt` without a readiness schema-version bump.
- **Post-weave execution — resolved:** `runPerSiteDispatch` invokes `assertNoSilentlyDroppedClientLinks` and `assertClientLinkSourceParity` after reading serialized page bytes and before successful return; `post-weave.md` documents the same procedure.
- **Reference-index coverage — confirmed:** the issue-relevant rows still accurately describe the audit, planner, and content-weaver responsibilities; no indexed file was added, renamed, or removed by this repair.
- **Issue-artifact ownership divergence:** `.claude/docs/framework-overview.md` describes managed-worktree `issues/open/**` copies as inert snapshots reconciled during merge, while the active implementation/check workflow requires review checklist and repair updates in the worktree plan. This repair follows the active workflow and records the discrepancy rather than treating the worktree state file as authoritative.

## Addendum Log

- Imported from portable seed `issues/open/client-link-enforcement.md` during create/import flow; resolved `pbn`→`satellite` vocabulary and re-grounded drifted anchors against live code.
- Planning grill round 1: operator settled scope (both fixes, audit first), audit strictness (rendered anchor in planned position; no anchor-type assertion), and rollout (hard critical fail immediately).
- Codex planning grounding: resolved weave-source versus built-HTML ownership before the independent position.
- Codex rebuttal grounding: narrowed readiness evidence to the existing strict check-result fields and confirmed that post-weave validation is documented but not executed.
- Planning synthesis: both consultants converged across two rebuttal rounds; folded the seven merged decisions into `## Judge Synthesis`/`## Decision` and sharpened the checklist (delete legacy `plan.links`, no `_schema_version` bump, carry failed check through `failPerSite`, weave/audit artifact ownership split, wire post-weave validation into `runPerSiteDispatch`, escaping fixture). No open fork; phase awaiting approval.
- 2026-07-21 review repair: refreshed planning grounding against the implemented page-local audit and executable post-weave guards; reclassified the audit, evidence-carrier, artifact-boundary, and post-weave divergences as resolved while retaining the live issue-artifact ownership tension.
