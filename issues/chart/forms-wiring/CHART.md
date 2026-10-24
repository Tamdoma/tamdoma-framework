# Chart: forms-wiring

## Destination
A site with or without forms passes composition, status-page generation, forms declaration and coverage checks without residue acceptance, an already-provisioned Formspark form can have its settings updated on request, an EmDash site keeps its contact or quote form, and no satellite page shows a form or receipt copy for a message nothing sends.

Route: lifecycle, debate no, usage unmeasured (chart-usage.ts rejects the null session in seats.yaml seat 2). Leaves: forms-capture-cases (prerequisite), forms-declaration-scope (#245), shown-prop-coverage (#248), deferred-form-action (#248), project-status-pages (#247), formspark-settings-update (#238), emdash-forms (#269), satellite-no-inert-form (#297).

## Forks taken
- [Empty declaration](forks/empty-declaration.md): always write forms.yaml, keep prior declarations, offers.yaml stays offer-route only (A,B).
- [Shown fields](forks/shown-fields.md): producer lists rendered props, coverage resolves them through the existing resolver (A,B).
- [Settings update](forks/settings-update.md): separate `update` command on provider-writable fields with read-back and reconcile (A,B). Proof held for grant G1.
- [Status pages](forks/status-pages.md): finalize produces page data and a status component, Check 2 unchanged (A,B).
- [Form action](forks/form-action.md): the `formspark` marker is accepted only before provisioning on a form action (A,B).
- [EmDash form](forks/emdash-form.md): fixed form component bound to the static-build declaration and receipt (A,B). Proof held for grant G2.
- [Satellite form](forks/satellite-form.md): a new renderer version renders no form and the copy claims no receipt, the sitemap keeps thank-you (A,B).
- [Proof cases](forks/proof-cases.md): forms-capture-cases prerequisite on the existing wiring proof, with a read-only request boundary and three cases (B,A).

- Leaf review: [B](slots/leaf-review-B.md) F1-F8 applied to the drafts.
- Final check: [B](slots/leaf-final-B.md) agrees on F1 and F3-F8. Its remaining F2 point (read-back only in the two form cases) is applied.
- Transferred 2026-10-17 at origin/main 4df23a318: forms-capture-cases, forms-declaration-scope, shown-prop-coverage, deferred-form-action, project-status-pages. Held: formspark-settings-update (G1), emdash-forms (G2), satellite-no-inert-form (Sonnet 5.5 high probe).
- Live-run review, estimate only: forms-capture-cases runs 3 wiring-proof cases, each several phase sessions (prep, assemble, finalize, declare), cases in parallel on separate consumer roots. The four product leaves rerun 1 or 2 of those cases each, shown-prop-coverage one composition recapture (one at a time on the shared consumer). Timeout basis 1,800,000 ms per session (`.claude/workflow/scripts/lib/session-trace.ts:14`). Elapsed unknown: no measured case recorded for the new cases.

## Open forks
None.

## Fog
None.

## Off route
- #246 is folded into [form-uploads](../form-uploads/CHART.md) botpoison-csp (operator 1a).

- Live-network adoption of the satellite copy fix: no existing path refreshes contact and thank-you bodies of built networks (B R3). New seed for the operator.

## Pending steps
- G7c granted 2026-10-18 (Q3): formspark-settings-update may run its update on one disposable form per pass, deleted and absence-checked. Operator 2026-10-18, verbatim: "1 - yes | 2 - yes | 3 yes | 4a - yes, 4b - yes one ledger, token name - I don't have it yet, tell me what exactly to create, and exact permissions, then you can create a throwaway database |".
- G7a granted 2026-10-18 (forks G1): one disposable Formspark form, settings PATCH, read-back, delete. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Cleanup is mandatory on success and failure, with an authenticated absence read-back for every created resource. No retention. Charting proof done 2026-10-18T06:31Z, cleaned up ([settings-update](forks/settings-update.md) Proof records).
- G7b dropped by the operator 2026-10-24, verbatim: "for the contact forms, drop that one as well, let's continue moving onwards". emdash-forms is not written; #269 is closed on GitHub as dropped.
- Sonnet 5.5 high launch probe: recorded 2026-10-18 by the operator in [satellite-plan-fit live-proofs](../satellite-plan-fit/forks/live-proofs.md). satellite-no-inert-form transfers.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- 2026-10-18: transferred at origin/main 5c32d6c4b: formspark-settings-update, grant G7c and the G7a proof in readiness.yaml. B review F1-F4 applied, final check "agree" ([formspark-settings-update-final-B](slots/formspark-settings-update-final-B.md)). Gaps empty, no collisions. emdash-forms stays held for G7b.
- 2026-10-18: transferred at origin/main 10aa51d88: satellite-no-inert-form, after the Sonnet 5.5 high probe record. Citation refreshed (`network-plan.ts:296-306`). Gaps empty, no collisions. formspark-settings-update waits on the G7a proof, emdash-forms on G7b (deferred). Usage unmeasured (null session).
- 2026-10-24: emdash-forms dropped by the operator with grant G7b; every other leaf was transferred on 2026-10-18.

Closed 2026-10-24
