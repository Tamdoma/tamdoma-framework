# Slot B review · open-event-items

Base `54fddd087bae396f725591f5dd5ffdc8f04bb4d2`, head `2f785910c336e00b0ae49c761c82e1fbf9858d75`.

Verdict: fix

## Fixes

- **F1 · GA4 Direct hides an unbound booking click (C2, C3).** Analytics planning maps a booking CTA from `conversion.md` to a `cta_click` goal and generates `tracking.custom_events: []` when a GA4 Direct handoff has no events overlay. The component emits from matching rows only. Its `cta_click` comparison adds parameters to a matching row. The new constant exempts the goal anyway, so the tracking guide claims a framework sender and the plan omits the open item. The agreement test accepts that comparison as proof of a sender, and the GA4 fixture expects no item despite having no `cta_click` binding. Keep the exemption only for events with a sender independent of the click bindings, and make the agreement proof distinguish emission from a name reference. [Goal and events inputs](/home/ivan/.akrogon/worktrees/framework/open-event-items/.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md:120) · [Direct click handler](/home/ivan/.akrogon/worktrees/framework/open-event-items/.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md:203) · [CLI trace](implementation/check-review-b-ga4-config-1795278392356-985921.log)
- **F2 · The tracking guide drops separately configured GA4 Direct events (D4 and the binding events-section interface).** A supported `analytics_requirements.events` overlay passes a `brochure_click` click binding through to `tracking.custom_events`. The Direct component binds it even when conversion goals only cover booking and newsletter signups. The script uses the binding list only to look up goal names, so the guide omits the configured event and its selector despite the template's coverage claim. Render that config row while keeping the open-set calculation goal-based. [Overlay and config production](/home/ivan/.akrogon/worktrees/framework/open-event-items/.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md:148) · [CLI trace](implementation/check-review-b-ga4-config-1795278392356-985921.log)
- **F3 · The leaf suite misses two required outcomes and lacks the planned deliberate-break proof (C1–C4).** The GTM signup test searches all of each file, so moving the log item from Handoff Notes to an unrelated heading still passes. The Direct fixture always binds `sign_up`, so suppressing it when unbound still passes. Both independent breaks kept all five tests green in scratch copies. Check section placement and add an unbound Direct signup case with the existing CLI fixture runner. Record the deliberate breaks that fail for C1–C4. The implementation report holds green runs only. The planned red run failed at import because the script was absent. [Coverage trace](implementation/check-review-b-coverage-1795278433804-993196.log)

## Test-Change audit

- `b9a3fdac5c` · `.claude/hooks/tests/handoff-resolver.test.ts` · Adds the C5 draft handoff case. The planned case was red with an absent input on the base, and the unchanged C5 value assertion passes through the real resolver on head.
- `b1c29fdbdb` · `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` · The cited Direct contract is correct that the thank-you seed calls `gtag('event', 'generate_lead', …)` outside the component. Accepting any quoted mention weakens the proof, as the `cta_click` condition demonstrates in F1. [Thank-you seed](/home/ivan/.akrogon/worktrees/framework/open-event-items/.claude/skills/dev-build-astro/kit/thank-you.astro:35)
- `3b4fe0353a` · `.claude/hooks/tests/handoff-resolver.test.ts` · Dropping the provenance assertion is supported. The resolver merges the blueprint phase input into the draft handoff and tracks resolved provenance for required fields. The optional `ecommerce_platform` value assertion still proves C5. The focused and full logs both include the case after the last test change.

## Verification

Read the kept head logs for the five leaf cases, the focused and full resolver runs, `contracts:verify`, the five analytics contract tests, the removal command, the three CSP stage-1 cases and the configured cheap check. Each exited 0 after the relevant commits landed. The focused resolver command runs the planned C5 case, and the full resolver run also ran all 139 cases. No test-runner configuration or CSP recording changed. The offer-import section is byte-identical in the guide diff. The plan route calls the script after writing the log and passes the three required paths. Reviewed the analytics tracking docs and template pointers. F2 is the remaining coverage mismatch. The diff contains no `AREA.md`.

Readiness grants are empty. The leaf timing and check records show local checks only, with no covered launch. The review probes used temporary copies and removed them. The committed worktree is unchanged.

## check.repair · 2026-11-21

Repaired on base `54fddd087bae396f725591f5dd5ffdc8f04bb4d2`. Handoff head `97b9dbf32975fc23fcbd34a95224242fdffe1e7e`.

- **F1 product · Unbound booking clicks.** Reproduction `a4676981ba`, fix `97b9dbf329`. The GA4 Direct click handler emits `cta_click` through configured click bindings. Removing it from the unconditional Direct exemption makes the unbound goal an open item. The focused CLI regression went from `check repair-b-f1-red: 1` with the missing line to `check repair-b-f1-green: 0`. [Red](implementation/check-repair-b-f1-red-1795278658770-1146669.log) · [Green](implementation/check-repair-b-f1-green-1795278692234-1181667.log)
- **F2 · Standalone click rows.** Reproduction `8fb3e71515`, fix `b8a0804ed8`. The guide now includes a configured click event and its selector when no goal uses that event. The planned full leaf command went from `check repair-b-f2-red: 1` to `check repair-b-f2-green: 0` with six passes. The regression also passes on the handoff head. [Red](implementation/check-repair-b-f2-red-1795278612824-1101243.log) · [Green](implementation/check-repair-b-f2-green-1795278641321-1132379.log)

The planned C1–C4 command ran on the handoff head and returned `check repair-b-open-items: 1` with six passes and one failure. The existing Direct fixture expects to omit `cta_click`, which is the F1 assertion correction below. C5–C7 keep their prior green proof because their inputs, commands and tests are unchanged. No live or paid operations ran. [Handoff-head test log](implementation/check-repair-b-open-items-1795278692312-1181671.log)

### Handed to A

- **F1 proof (C2, C3).** Correct the existing GA4 fixture expectation and exclusion assertion for unbound `cta_click`. Tighten the builder agreement test to distinguish documented emissions from quoted references, following the Direct component and its referenced thank-you seed. Keep the GTM exemption proof. These are existing test expectation corrections.
- **F3 (C1–C4).** Use the existing `open-event-items.test.ts` CLI fixture runner to check C1 section placement, add C2's unbound `sign_up` case, and record current deliberate-break evidence for C1–C4. These are missing cases and evidence in the existing proof. Run the full planned leaf command after the corrections.

## check.review after check.fix · 2026-11-21

Verdict: ready

Base `6c41df5204dd4388ce05b8d054e482157a3a467c`, reviewed head `4bb8b182b8c23899241ad52fa44d87e31710a4af`. Ran `git range-diff` from the initial reviewed range to both the reported and actual rebased ranges. All five original patches match. Reviewed the five added repairs. The last commit was amended after the report was written to cite each fixture path. It retains the same parent and tree (`967d4259d2f90ec19c74b277e29b44adee9f3f03`) as the tested `d1e4e2eed5058af7637e8e49187ee81435a2b646`.

- **F1 closed.** The Direct fixture now expects unbound `cta_click`. The agreement test checks emission literals in `ga4-direct.md` and its named thank-you seed, with `gtag('config')` for page views. Adding `cta_click` back triggered the agreement failure. The GTM exemption case still passes. [C3 deliberate break](implementation/check-break-c3-constant-1795278851910-1304475.log)
- **F2 closed.** The rebased repair still renders a standalone `brochure_click` row with its configured selector, and the CLI regression passes on the final tree. [Full leaf suite](implementation/check-fix-open-items-1795278869066-1310578.log)
- **F3 closed.** C1 checks the three named sections and keeps the rerun assertion. C2 now covers signup with and without a binding. Each deliberate break failed the corresponding test. The full restored tree passed all eight cases. [C1 section](implementation/check-break-c1-section-1795278845986-1302929.log) · [C2 click filter](implementation/check-break-c2-on-filter-1795278849025-1303930.log) · [C4 absent platform](implementation/check-break-c4-default-1795278855033-1305881.log)

Test-Change audit uses `.claude/skills/arch-create-analytics-config/test/` as the path prefix below. The three initial citations remain patch-equivalent to the initial audit.

- `636d5314d7`: `open-event-items.test.ts` and `fixtures/open-event-items/ga4-direct/deliverables/analytics-config.yaml` cite the supported requirements overlay and the Direct handler. The new brochure binding has no goal and the handler can send it.
- `8fa74e7d56`: `open-event-items.test.ts` cites the Direct handler for the unbound booking regression. That handler only iterates configured click bindings.
- `4bb8b182b8`: `open-event-items.test.ts` and `fixtures/open-event-items/ga4-direct/expected.json` cite the Direct handler and thank-you seed for the corrected expectations. Under `fixtures/open-event-items/ga4-direct-unbound/`, the six citations cover `deliverables/analytics-config.yaml`, `deliverables/client-side-tracking.md`, `deliverables/notes.md`, `expected.json`, `handoff.json`, and `log.md`. These are new inputs and expectations for the unbound signup run in C2. Each cited path exists and the CLI runs the case.

Read back the full planned leaf run, resolver (139 passed), analytics contracts (5 passed), removed-text check, CSP stage-1 replay (3 passed), contracts verification and configured cheap check. Green leaf receipt `2e854b68-dddf-4f49-8f72-ef9895e84d8b` is for the identical tree and current check command. No runner configuration, recording, or AREA file changed in the repair range. No covered operations appear in the check or timing records. `git diff --check` passed. No new blocking finding.
