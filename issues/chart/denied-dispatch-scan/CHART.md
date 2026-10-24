# Chart: denied-dispatch-scan

## Destination

A batch slot dispatch in a long session keeps its hook record: the pretool denied-dispatch retire scan reads each calling transcript once per reconcile regardless of how many same-session dispatch records exist, and on Claude Code 2.1.295+ a pretool-skill hook that times out or fails blocks the Skill call instead of launching it without a record.

Route: lifecycle (debate no)

## Forks taken

- [scan-shape](forks/scan-shape.md): one streamed pass per distinct calling transcript per reconcile, semantics and lock placement unchanged; proven by one read per transcript (A's pick)
- [fail-closed](forks/fail-closed.md): `"onFailure": "block"` on the pretool-skill Skill entry, floor unchanged, claim narrowed to 2.1.295+; needs the paid host probe (A's pick)

## Open forks

None.

## Fog

None.

## Off route

- Other whole-transcript reads on the same hook path (`latestVersionStamp`, `findInlineInterval`, `sessionTranscriptEnded`): each runs a fixed number of times per admission, not once per record, so they are not the reported failure (A,B,C). Residual: on a very large transcript they still cost about 1 ms/MB each (400 ms for `latestVersionStamp` on 289 MB); with fail-closed a future overrun blocks loudly and becomes new intake.
- Raising `HOST_VERSION_FLOOR`: reclassifies evidence from 2.1.280-2.1.294 sessions and cannot protect a host the hook fails before checking (fork fail-closed).

## Pending steps

None.

## Mode record

- mode 2026-10-21T07:19:46Z wA:pMT c93356a7-44d3-49fb-a661-9369b6fa1c82: on; handed #313-#341 split into 18 charts (list in issues/chart/resumed-agent-completion/CHART.md); consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T07:26:35Z wA:pMT c614408d-2240-4197-8321-bd6d46311514: changed list: consultants restored by operator ("bring them back / it's a must", "And consult with them across all charts."); B wA:pMS (codex), C wA:pTE (pi) for every remaining handed chart
- mode 2026-10-21T08:55:56Z wA:pMT 2d917256-4720-4575-b0c1-45ec960c955f: handover 2026-10-21T08:55:56Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2d917256-4720-4575-b0c1-45ec960c955f/scratchpad/door-reset-2026-10-21T08:55:56Z.log: handed denied-dispatch-scan, business-write-orchestrator, rewrite-candidate, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T08:56:31Z wA:pMT a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3: continue autopilot (handover 2026-10-21T08:55:56Z)
- mode 2026-10-21T09:07:57Z wA:pMT a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3: handover 2026-10-21T09:07:57Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3/scratchpad/door-reset-2026-10-21T09:07:57Z.log: handed denied-dispatch-scan, business-write-orchestrator, rewrite-candidate, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T09:28:23Z wA:pMT 12053168-b028-45ed-a672-837b6b1d88f5: handover 2026-10-21T09:28:23Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/12053168-b028-45ed-a672-837b6b1d88f5/scratchpad/door-reset-2026-10-21T09:28:23Z.log: handed denied-dispatch-scan, rewrite-candidate, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T09:43:50Z wA:pMT a4a31375-7599-465f-8f65-1987ab33d13d: handover 2026-10-21T09:43:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a4a31375-7599-465f-8f65-1987ab33d13d/scratchpad/door-reset-2026-10-21T09:43:50Z.log: handed denied-dispatch-scan, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:03:54Z wA:pMT 7eb1f955-13a9-4da7-b201-c31feb962413: handover 2026-10-21T10:03:54Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7eb1f955-13a9-4da7-b201-c31feb962413/scratchpad/door-reset-2026-10-21T10:03:54Z.log: handed denied-dispatch-scan, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:16:45Z wA:pMT 41bca0c7-30b1-415e-884a-c1d41c147233: handover 2026-10-21T10:16:45Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/41bca0c7-30b1-415e-884a-c1d41c147233/scratchpad/door-reset-2026-10-21T10:16:45Z.log: handed denied-dispatch-scan, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:34:45Z wA:pMT f0d9e228-d63f-49a2-a83b-c775903f196c: handover 2026-10-21T10:34:45Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f0d9e228-d63f-49a2-a83b-c775903f196c/scratchpad/door-reset-2026-10-21T10:34:45Z.log: handed denied-dispatch-scan, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:54:13Z wA:pMT 461fb850-6876-4f2d-9b3c-56f9a070e003: handover 2026-10-21T10:54:13Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/461fb850-6876-4f2d-9b3c-56f9a070e003/scratchpad/door-reset-2026-10-21T10:54:13Z.log: handed denied-dispatch-scan, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T11:12:46Z wA:pMT fbab5cfa-59ff-4282-94a4-3643e2775377: handover 2026-10-21T11:12:46Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fbab5cfa-59ff-4282-94a4-3643e2775377/scratchpad/door-reset-2026-10-21T11:12:46Z.log: handed denied-dispatch-scan, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T11:33:33Z wA:pMT 5d2b4572-ca4e-4d35-8b32-9c9e009df9b1: handover 2026-10-21T11:33:33Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/5d2b4572-ca4e-4d35-8b32-9c9e009df9b1/scratchpad/door-reset-2026-10-21T11:33:33Z.log: handed denied-dispatch-scan, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T12:01:26Z wA:pMT 4edc714f-fce7-4864-9676-58da71030dae: handover 2026-10-21T12:01:26Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4edc714f-fce7-4864-9676-58da71030dae/scratchpad/door-reset-2026-10-21T12:01:26Z.log: handed denied-dispatch-scan, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T12:14:15Z wA:pMT 0daf9dfb-cbe5-4f53-8cae-19ca54b6fc65: handover 2026-10-21T12:14:15Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0daf9dfb-cbe5-4f53-8cae-19ca54b6fc65/scratchpad/door-reset-2026-10-21T12:14:15Z.log: handed denied-dispatch-scan, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T12:29:40Z wA:pMT 7558c1d7-ccf5-4890-8142-caad6f16ad82: handover 2026-10-21T12:29:40Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7558c1d7-ccf5-4890-8142-caad6f16ad82/scratchpad/door-reset-2026-10-21T12:29:40Z.log: handed denied-dispatch-scan, spider-triage-rows, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T13:16:07Z wA:pMT 9924d1f6-a2d5-445a-be46-93060f8eb39b: continue autopilot (operator: "approve both grants, continue autopilot")
- mode 2026-10-21T13:16:07Z wA:pMT 9924d1f6-a2d5-445a-be46-93060f8eb39b: handover 2026-10-21T13:16:07Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9924d1f6-a2d5-445a-be46-93060f8eb39b/scratchpad/door-reset-2026-10-21T13:16:07Z.log: handed denied-dispatch-scan, spider-triage-rows; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T13:17:11Z wA:pMT 79bdccc2-9457-4997-8efb-da48005670ee: continue autopilot (handover 2026-10-21T13:16:07Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session a6c34eee) restarted B and C at entry 2026-10-21T08:56Z, both `restarted`; both returned the opening map and rebuttal (`done`, signal proven)
- recorded only: destination check 2026-10-21 `akrogon pull` ok (30 open issues); seed #337 is this chart's own full match (A confirmed); no other seed matches the scope; flaky tests listed by `akrogon flaky` are outside the handed list
- split (A's pick): one issue `denied-dispatch-scan` with two parallel leaves, `denied-scan-single-pass` (fork scan-shape) and `pretool-skill-fail-closed` (fork fail-closed), both sourcing Tamdoma/tamdoma-framework#337, no `blocked-by`; needs sheet: none (no keys, files or accounts)
- wait: operator approval of the paid probe grant in [slots/grant-draft.md](slots/grant-draft.md) — next: run the control and onFailure-block probes, record them in forks/fail-closed.md, then handoff review, B/C leaf review and handoff
- approval: operator approved [slots/grant-draft.md](slots/grant-draft.md) 2026-10-21 in pane wA:pMT, "approve both grants, continue autopilot"; the wait has cleared
- consultant: fresh A (session 79bdccc2) restarted B and C at re-entry 2026-10-21T13:17Z, both `restarted`; both returned the leaf review (`done`, signal proven). Taken: B's point that pretool-skill-fail-closed criterion 1 named a test result; the sentence was removed (A,B). C: no disagreements.
- main step: fail-closed probe run 2026-10-21 under the approved grant on Claude Code 2.1.306: control launched the Skill after the hook timed out, `"onFailure": "block"` rejected it; $0.0086 for both runs; one launch error of A's own (prompt swallowed by `--allowedTools`, no model call) used the control's retry; probe folder and transcript folder removed and absence verified. Recorded in [forks/fail-closed.md](forks/fail-closed.md) and the leaf's readiness `proofs`.
- recorded only: destination check 2026-10-21T13:19Z and again before writes, `akrogon pull` ok (27 open issues); only seed #337 matches; new seeds #342-#354 do not touch this scope.
- route: lifecycle, debate no (direct is not offered under autopilot)
- handoff review (A's answer): approve. Tree `issues/open/denied-dispatch-scan/` with leaves `denied-scan-single-pass` and `pretool-skill-fail-closed`, no `blocked-by`, both sourcing Tamdoma/tamdoma-framework#337; repo framework; grant: the operator-approved charting-probe grant on pretool-skill-fail-closed (expired at handoff, no leaf model calls), none on denied-scan-single-pass; no seats block; no live-run criterion. Preflight exit 0, presence gaps [] for both, `akrogon status` shows both at plan.synthesis.
- handed off: denied-scan-single-pass, pretool-skill-fail-closed
- usage: chart denied-dispatch-scan - operator wait 19.6 min, operator turns 2; A=59359, C=26301, B=7098 output (outcome done)

Handed off 2026-10-21
