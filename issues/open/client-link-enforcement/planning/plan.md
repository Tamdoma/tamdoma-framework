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

## Detailed Checklist

### Workstream A — Audit soundness (independently valuable, can land first)

- [ ] Rewrite `checkLinkPayload` to build the expected set from `plan.pages[].client_link` (url + position), not `plan.links`.
- [ ] Resolve each planned placement against the built page's HTML for that slug; require it to appear as a rendered `<a ... href="<url>">` anchor in the planned position (footer vs body) — never a bare substring or raw-markdown `[text](url)`.
- [ ] Do NOT assert anchor-type (branded/partial/naked/exact) in the audit; that stays a weave/plan concern (avoids coupling the gate to anchor-text semantics).
- [ ] Halt `CLIENT_LINK_PAYLOAD_MISSING` (critical) when any planned placement is absent or mis-positioned; guarantee an all-absent site can never pass. The check hard-fails critical on first run with no warn/stage period.
- [ ] Persist built-vs-planned counts (and per-slug missing list) as evidence on the check result / deploy-readiness record.
- [ ] Confirm `audit-report.schema.json` accepts any new evidence fields (post-audit validates readiness against it).
- [ ] Preserve behavior of every sibling critical check.

### Workstream B — Weave realization

- [ ] Trace `finalize/link-plan-injection` for the footer + `[[BODY_LINK_HOST]]` replacement and the markdown→HTML step.
- [ ] Ensure every planned `client_link` is emitted once per planned page in the planned position as a valid HTML anchor.
- [ ] Add a post-weave per-page assertion that the planned anchor exists and is valid HTML (never raw markdown).
- [ ] Root-cause the drop/over-emission by diffing plan against built output (from code inspection; no live reproducing site is in-repo).

### Workstream C — Regression fixtures

- [ ] Repair/extend `CLIENT_LINK_PAYLOAD_MISSING` so it exercises real `pages[].client_link` placements and fails before the audit fix.
- [ ] Add a fixture asserting removing any one planned placement makes the audit halt.
- [ ] Add a weave fixture asserting every planned client link renders as an HTML anchor (raw markdown fails).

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

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - live `checkLinkPayload` behavior; confirmed the `plan.links` vs `pages[].client_link` false-pass and the `includes(url)` substring weakness.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` - thin wrapper delegating to `runCli('check-link-payload')`.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` - documented contract ("halt when any configured placement is absent") the code violates.
- `.claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts` - existing fixture that may mask the per-page gap.
- `.claude/skills/write-satellite-content/SKILL.md` - weave sentinel/injection contract (`finalize/link-plan-injection`, `[[BODY_LINK_HOST]]`).
- `.claude/skills/write-network-link-plan/SKILL.md` - link-plan output contract: per-page `client_link` with `position`.
- `.claude/workspaces/seo/satellite-network/runbook.md` - pipeline step ordering and known "link-plan mismatch" weave failure mode.

## Doc/Code Tensions

- **Vocabulary drift (seed vs live).** The seed names `test-audit-pbn-network`, `write-pbn-content`, and `check-link-payload.md` under a `pbn` path. Live surfaces are `test-audit-satellite-network` and `write-satellite-content` (which carries `aliases: [write-pbn-content]`); the check doc exists at the satellite path. Resolved term across this issue is the `satellite` vocabulary; `pbn` is a legacy alias.
- **Anchor-index drift.** Two of the seed's `## Grounding Anchors` paths (`test-audit-pbn-network/...check-link-payload.md`, `write-pbn-content/SKILL.md`) do not resolve; the live equivalents were located and re-grounded (diverged → corrected).
- **Doc vs code contract inversion (confirmed).** `check-link-payload.md` says the check confirms configured placements are present and halts when any is absent. Live `checkLinkPayload` inspects the optional top-level `plan.links` (effectively always empty because the planner emits `pages[].client_link`), so it halts on nothing — the implemented verdict is the inverse of the documented halt contract. This is the confirmed false-pass mechanism, not merely an off-by-one.
- **Doc understates code backing.** The seed frames the check as a markdown subroutine; the real verdict logic is in `audit-core.ts`. The subroutine `.md` is a thin descriptor over the compiled check.
- **Artifact-boundary tension (resolved for synthesis).** The brief asks the weave to assert rendered HTML, but `write-satellite-content` owns `pages/<slug>.md` and deliberately injects Markdown links; rendered HTML is not available until the later build. The weave should prove source-page/manifest parity and emit a renderer-safe footer representation, while `test-audit-satellite-network` should prove the final per-page `<a href>` and footer-vs-body placement in `dist/**/*.html`. The current footer injection, `<footer>[anchor](url)</footer>`, is the concrete source form that needs a renderer-backed regression because Markdown inside a raw HTML block can survive unrendered.
- **Evidence-carrier tension (resolved for synthesis).** `check-link-payload.md` promises check evidence in `deploy-readiness.json`, but the closed readiness schema exposes only `details` and `evidence_paths` per check, while `runNamedCheck` hardcodes both and `failPerSite` writes `checks: []`. Use those existing fields and preserve the failed check result rather than introducing a new readiness field or schema-version bump solely for this repair.
- **Post-weave execution tension (confirmed).** `write-satellite-content/SKILL.md` says `validation/post-weave` runs before successful completion, but `runPerSiteDispatch` only confirms that the phase-contract markdown names that subroutine; it never invokes the available placement validator. Implementation must wire source/manifest validation into the dispatch success path.

## Addendum Log

- Imported from portable seed `issues/open/client-link-enforcement.md` during create/import flow; resolved `pbn`→`satellite` vocabulary and re-grounded drifted anchors against live code.
- Planning grill round 1: operator settled scope (both fixes, audit first), audit strictness (rendered anchor in planned position; no anchor-type assertion), and rollout (hard critical fail immediately).
- Codex planning grounding: resolved weave-source versus built-HTML ownership before the independent position.
- Codex rebuttal grounding: narrowed readiness evidence to the existing strict check-result fields and confirmed that post-weave validation is documented but not executed.
