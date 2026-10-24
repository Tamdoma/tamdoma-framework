# Chart: emdash-launch

## Destination
A first EmDash launch on a converted site builds with its site URL, creates its own repo connection, build trigger and D1 database in the recorded location, proves setup before content liveness, imports content, and after a failed bring-up recovers without leaving setup exposed or Access stuck open, and its admin pages at /_emdash load under EmDash core's own CSP.

Route: lifecycle. Five leaves in `issues/open/emdash-launch/`:
- launch-inputs (#234): SITE in the local build and deterministic checks before the first mutation.
- admin-csp (#274): keep an upstream CSP on `/_emdash`, else the site CSP.
- fresh-bringup (#236, #237): wiring after Access, setup readiness before claim, content liveness after import. Blocked by d1-location.
- launch-recovery (#235): D6 placeholder, trigger delete and build quiescence, close, rerun. Blocked by fresh-bringup.
- d1-location (#239): location required before a new D1. P5 done 2026-10-18T06:34Z, forks/database-location.md Proof records.

## Forks taken
- [Recovery](forks/recovery.md): D6 placeholder, prove inert and no build can replace it, close, rerun (A's pick in autopilot).
- [Database location](forks/database-location.md): optional stored, required before a new D1, no default (A's pick in autopilot).
- [Admin CSP](forks/admin-csp.md): keep upstream CSP on `/_emdash`, else the site CSP (A's pick in autopilot).
- [Launch order](forks/launch-order.md): checks before mutations, trigger only after Access, sensors in stock order (A's pick in autopilot).

## Open forks
None.

## Fog
None. `require is not defined` is a launch-inputs proof, and #274 is the admin-csp fork.

## Off route
- Moving an existing D1 database to another location stays out (B).
- #232 live-site adoption had its own chart, emdash-live-adoption (operator 1a); the operator dropped it on 2026-10-24 and #232 is closed.

## Pending steps
- G4c granted 2026-10-18 (Q5): each fresh-bringup and launch-recovery run may create one private throwaway GitHub repo `Tamdoma/probe-<YYYYMMDD>-<leaf>-<n>` with `TAMDOMA_GITHUB_REPO_TOKEN`, deleted and read back 404 every run. Q6: the Access gate is tested on workers.dev first, and a throwaway custom domain needs a new approval only if that fails. Q7 ok: recovery deletes the production trigger before closing Access and the rerun recreates it (changes recovery.md Taken, B reviews). Operator 2026-10-18, verbatim: "5 yes | 6 yes | 7 ok".
- G4 widened 2026-10-18 (Q2): fresh-bringup and launch-recovery may run their live P3/P4 work inside the leaves, throwaway resources only, deleted and absence-checked every run. Operator 2026-10-18, verbatim: "1 - yes | 2 - yes | 3 yes | 4a - yes, 4b - yes one ledger, token name - I don't have it yet, tell me what exactly to create, and exact permissions, then you can create a throwaway database |".
- G4 granted 2026-10-18: P3 (fresh-bringup), P4 (launch-recovery), P5 (d1-location) on a disposable Cloudflare scope on the EmDash account. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Cleanup is mandatory on success and failure, with an authenticated absence read-back for every created resource. No retention. P5 done 2026-10-18T06:34Z (D1 probe-20261018-d1loc created in ENAM, deleted, GET 404 code 7404). P3 and P4 not run: they need a fresh GitHub repo connection, build trigger and Access app on a real EmDash bring-up, which is the leaves' own build work and has no existing remote path. Held for the operator: does G4 cover those runs inside the leaves?

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Transferred 2026-10-18 at origin/main 77cde526f to `issues/open/emdash-launch/` (EPIC.md): launch-inputs (#234), admin-csp (#274). B leaf review F1-F5 applied (F5 narrowed, B's dissent in [admin-csp](forks/admin-csp.md)), final check "agree" ([leaf-final-B](slots/leaf-final-B.md)). Gaps empty, no collisions.
- Held, not drafted, until the operator grants a disposable Cloudflare scope on the EmDash account:
  - fresh-bringup (#236, #237): P3 fresh repo connection and production trigger after Access, plus gated setup and content captures on a disposable Worker.
  - launch-recovery (#235): P4 placeholder deploy, inert and build-quiescence proof, Access close, rerun. Blocked by fresh-bringup.
  - d1-location: transferred, see below.
- Transferred 2026-10-18 at origin/main f465760d6 to `issues/open/emdash-launch/`: d1-location (#239). P5 proof recorded, B review F1 applied, final check "agree" ([d1-location-final-B](slots/d1-location-final-B.md)). Gaps empty, no collisions.
- Usage: chart-usage.ts failed on `seats.yaml` seat C with a null session (2026-10-15 agy entry), usage unmeasured.
- Transferred 2026-10-18 at origin/main 975f25d9c to `issues/open/emdash-launch/`: fresh-bringup (#236, #237, blocked-by d1-location) and launch-recovery (#235, blocked-by fresh-bringup), grants G4 widened and G4c in readiness.yaml. Charting proofs G4c, the connection read and PG4 are in [launch-order](forks/launch-order.md) Proof records. B review F1-F7 applied, final check "agree" ([live-leaves-final-B](slots/live-leaves-final-B.md)). Gaps empty, no collisions. Q7 changes recovery.md Taken (trigger deleted, not kept).

Handed off 2026-10-18
