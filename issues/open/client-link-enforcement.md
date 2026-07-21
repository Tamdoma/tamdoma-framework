# Seeded Issue

## User Intent Snapshot

An operator generated a satellite (PBN) network through the framework's content pipeline, where each site's link plan assigns exactly one money-site ("client") link to every page, and a deterministic pre-deploy audit is supposed to guarantee those links actually shipped. The operator expected each built site to carry its planned client links and expected the audit's critical `pass` verdict to mean the money-site linking is present. Instead one site shipped with none of its planned client links, and the audit certified it as deploy-ready anyway.

## Observed Symptom

Across the network, the number of client links in the built pages did not match the per-site link plan, in both directions — some sites under-emitted and some over-emitted relative to their plan. In the extreme case, one site's plan specified a client link on all fifteen of its pages and the built output contained zero. That same site's deploy-readiness record showed the dedicated client-link check with `severity: critical`, `status: "pass"`, `details: "Check passed deterministically."`. Where client links did ship on other sites, their form was inconsistent — some rendered as proper HTML anchors woven into body copy, while at least one shipped as raw, unrendered markdown link syntax sitting inside a bare element, i.e. a visible `[text](url)` string rather than a clickable link.

## Expected Behavior

Two things must hold. First, the content-weave step must faithfully realize every `client_link` the link plan assigns — one per planned page, in the planned position (footer vs in-body) and with the planned anchor text/type — as a valid, rendered HTML anchor, not as raw markdown and not dropped. Second, the pre-deploy client-link audit must actually verify built-vs-planned placement: when any configured placement is absent from the built site it must halt (`CLIENT_LINK_PAYLOAD_MISSING`) and must never emit a critical `pass`. A site missing every one of its planned client links must fail the gate.

## Violated Intent

The audit subroutine's stated purpose is to "Confirm the built site contains the configured client-link placements" and to "Halt when any configured placement is absent." A site with zero of fifteen configured placements present is the maximal violation of that contract, yet the check returned a critical `pass` deterministically. In parallel, the content-weave step is contracted to produce the planned link payload; it instead produced a payload decoupled from the plan (0/15 on one site, and count mismatches network-wide) and, on some sites, emitted un-rendered markdown where an HTML anchor was required.

## Why This Is Systemic

Both failures live in shared pipeline code — the content-weave step and the network audit's client-link check — not in any one site's content. The audit gap is unconditional: a check that returns `pass` while all configured placements are absent cannot catch this class of defect on any site, so any future site whose weave drops its client links ships as deploy-ready. The weave/plan divergence reproduced across the whole network (multiple sites off-plan in both directions), so it is a property of how the pipeline realizes the plan, not of one site's inputs. The money-site linking is the entire purpose of the network; a gate that green-lights a link-less satellite silently defeats the deliverable.

## Broken Systemic Contract

- **Plan realization.** The content-weave step is contracted to emit the link plan's `client_link` set — one per planned page, in the planned position and anchor — as rendered HTML. It instead emitted a client-link set decoupled from the plan (including zero links on a fully-planned site) and, on some sites, raw markdown instead of an anchor. The plan is authored but not honored.
- **Verification completeness / soundness.** The client-link audit is the gate meant to catch a missing payload and is marked `critical`. Its verdict is unsound: it returned `pass` on a build where every configured placement was absent. A critical gate that cannot distinguish "all placements present" from "no placements present" provides false assurance, and the deploy-readiness record it writes is therefore not trustworthy for this dimension.

## Scope Of The Problem

- The audit's false-pass is **precisely locatable and confirmed**: a live per-site deploy-readiness record shows `check-link-payload` at `critical`/`pass` for a build containing none of its fifteen planned client links. This is provable from the artifact alone and is the strong, independently-fixable half.
- The weave/plan divergence is **broad but not yet root-caused here**: built client-link counts diverge from the plan across the network in both directions, and link form is inconsistent (HTML anchor vs raw markdown). Candidate mechanisms include the weave step not iterating the full plan, a markdown-to-HTML conversion that sometimes fails to render, and interaction with the later DOM-anonymization stage (which has separately been observed to drop structural nodes). Which of these produces the zero-link case is not isolated in this report.
- The markdown-not-rendered form (a visible `[text](url)` in the shipped page) is a distinct sub-defect of the same weave step and is separately user-visible.

## Recommended Direction

1. **Make the client-link check sound, and gate deploy on it.** The check must compare built client-link placements against the plan and halt (`CLIENT_LINK_PAYLOAD_MISSING`, `critical`) whenever a configured placement is absent — with special certainty that an all-absent site can never pass. Record the built-vs-planned counts as evidence in the deploy-readiness record so a `pass` is auditable. This closes the false-pass regardless of what upstream caused the drop, and is independently valuable.
2. **Make the weave faithfully realize the plan.** The content-weave step must emit exactly the planned `client_link` per planned page, in the planned position and anchor, as a rendered HTML anchor; assert per-page after weaving that the anchor exists and is valid HTML (never raw markdown). Root-cause the zero-link and count-divergence cases by diffing plan against built output for a reproducing site.
3. **Add a regression fixture** that runs a small plan through weave + audit and asserts (a) every planned client link renders as an HTML anchor in the built page and (b) removing any one placement makes the audit halt rather than pass.

## Acceptance Criteria

- [ ] The client-link audit halts with `CLIENT_LINK_PAYLOAD_MISSING` (critical) whenever any planned placement is absent from the built site; a site missing all planned client links never receives `pass`.
- [ ] The deploy-readiness record stores built-vs-planned client-link counts as evidence for the check's verdict.
- [ ] The content-weave step emits every planned `client_link` as a rendered HTML anchor in the planned position/anchor; no planned link is dropped and none ships as raw markdown.
- [ ] A regression fixture reproduces both the missing-placement pass and the raw-markdown output before the fix and passes after.

## Constraints And Exclusions

- The affected site was remediated locally by weaving its fifteen planned client links directly into the built `dist` artifacts as HTML anchors. That dist patch is a one-off remediation and is out of scope for the systemic fix; capture only the forward constraints — the weave must realize the plan and the audit must fail an absent payload.
- Do not change the link-plan strategy itself: the deliberate variation of position (footer vs in-body) and anchor type (branded/partial/naked/exact) is the network's anti-footprint design and must be preserved, not collapsed into a uniform sitewide footer link. The defect is enforcement and realization, not the plan.
- The weave root-cause (which upstream mechanism drops links) is unconfirmed in this report and is part of the work, not a precondition. The audit-soundness fix (direction 1) is independently valid and can land first.
- Do not weaken the audit's other critical checks; add/repair the client-link assertion alongside them.

## Sanitized Evidence Summary

- One anonymized site's built output contained zero client (money-site) links while its link plan configured a client link on every one of its fifteen pages; its deploy-readiness record recorded the dedicated client-link check as `critical` / `pass` ("passed deterministically").
- Built client-link counts diverged from the plan across the network in both directions (under- and over-emission), indicating the weave output is decoupled from the plan network-wide, not a single-site anomaly.
- At least one site shipped its client link as raw, unrendered markdown link syntax inside a bare element rather than as an HTML anchor.
- The client-link audit subroutine's own contract is to confirm the built site contains the configured placements and to halt when any is absent; the live `pass`-on-all-absent verdict contradicts that contract.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/skills/test-audit-pbn-network/subroutines/validation/check-link-payload.md`
- `.claude/skills/test-audit-pbn-network/SKILL.md`
- `.claude/skills/write-pbn-content/SKILL.md`
- `.claude/skills/write-network-link-plan/SKILL.md`

## Doc/Code Tensions

- `test-audit-pbn-network/subroutines/validation/check-link-payload.md` states the check's purpose is to "Confirm the built site contains the configured client-link placements" and to "Halt when any configured placement is absent" (`CLIENT_LINK_PAYLOAD_MISSING`). A live per-site deploy-readiness artifact records this critical check as `pass` on a build where all fifteen configured placements are absent — the check's implemented verdict is the exact inverse of its documented halt contract.
- The satellite-network runbook lists `per-site-content-weave` (`write-pbn-content`) as the step that turns link-plan inputs into content pages, and names "link-plan mismatch" as a known weave failure whose remedy is to "rerun content weave." The pipeline therefore acknowledges the weave can diverge from the plan, but nothing downstream enforces convergence: the audit that should catch the mismatch passed it, so a known-possible failure ships unblocked.

Grounding: issues/config.yaml (read), .claude/workspaces/seo/satellite-network/runbook.md (confirmed: per-site-content-weave→write-pbn-content and the link-plan-mismatch failure mode), .claude/skills/test-audit-pbn-network/subroutines/validation/check-link-payload.md (confirmed: contracted to halt when any configured placement is absent; live artifact diverges), .claude/skills/write-pbn-drip-cadence/kit/quickref.md (read: confirmed the drip engine is a separate ongoing-links path, not the base weave — ruled out as the mechanism)
