# Chart: satellite-deploy-truth

## Destination
A satellite network's gates pass only when the live behaviour is right: real deploys pass preflight on the pinned Wrangler, every canonical, sitemap and internal URL answers 200, and dilutor liveness actually probes each outbound URL.

Route: lifecycle, epic satellite-deploy-truth.
- account-access (#185): delete the whoami call, one account-scoped Workers read in deploy and shutdown preflight, shutdown receipt binding.
- dilutor-liveness (#184): read the producers' shape through `loadDilutors` and GET every distinct dilutor URL.
- pages-replay (no GitHub identity, from shared-contracts): Pages Wrangler fakes replay the 4.54.0 recordings, plus the absent-Worker reconcile fix. Blocked by account-access.
- url-serving (#193): satellite callers set `drop-trailing-slash`, plus a direct-200 URL smoke after deploy.

## Forks taken
- [Whoami replacement](forks/whoami-replacement.md): delete whoami, reuse the account-scoped Workers scripts read in deploy and shutdown, bind shutdown to its receipt (A's pick in autopilot, 2026-10-18).
- [Dilutor audit](forks/dilutor-audit.md): `loadDilutors`, one direct GET per distinct URL, 403 or challenge halts as liveness unverified (A's pick in autopilot, 2026-10-18).
- [Trailing slash](forks/trailing-slash.md): satellite callers pass `drop-trailing-slash`, plus a direct-200 smoke (A's pick in autopilot, 2026-10-18).

## Open forks
None.

## Fog
None.

## Off route
- #213: duplicate of #185, closed on GitHub 2026-10-12 (operator 2a).
- The slash-form sitemap in #193's release is unexplained by current emitters (B R5). It needs the deployed artifact, outside this route.

## Pending steps
- G6 granted 2026-10-18: one disposable workers.dev Worker on tamdoma-primary (create, three GETs, delete, absence read) for url-serving. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Cleanup is mandatory on success and failure, with an authenticated absence read-back for every created resource. No retention. Charting proof done 2026-10-18T06:25Z and cleaned up ([trailing-slash](forks/trailing-slash.md) Taken). url-serving transferred.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Peer exchange: [leaf-review-B](slots/leaf-review-B.md) F1 to F7 applied, [leaf-final-B](slots/leaf-final-B.md) agree, two wording nits applied.
- Transferred 2026-10-18 at origin/main a050863d7 (no cited file changed since 162fa4a30, B): account-access, dilutor-liveness, pages-replay. No live criteria, no grants.
- url-serving: transferred 2026-10-18 after the G6 charting proof.
- The held `slots/pages-replay-draft/` is superseded by the transferred pages-replay leaf.
- 2026-10-18: url-serving transferred to `issues/open/satellite-deploy-truth/` at origin/main 10aa51d88, debate no, sources Tamdoma/tamdoma-framework#193, blocked-by account-access. The G6 charting proof stands in for the live routing criterion, with no leaf grant (B url-serving final F1, final 2 agree).
Handed off 2026-10-18
