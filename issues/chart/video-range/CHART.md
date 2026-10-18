# Chart: video-range

## Destination
MP4 and other media on every deployed site answer byte-range requests with 206, Content-Range and Accept-Ranges, in review mode and after go-live, so video plays on iPhone and iPad.

Route: lifecycle

## Forks taken
- [Media delivery](forks/media-delivery.md) 2026-10-18, A's pick in autopilot: a probe showed assets ignore Range. A narrow media Worker streams the requested window, shared by review, upload and plain sites, with a media-range check at every deploy phase. Local leaf media-range, held leaf media-range-live.

## Open forks
None.

## Fog
None. The assets-only audio/video baseline is a held proof, not a design question.

## Off route
None.

## Pending steps
- G3b granted 2026-10-18 (Q3): media-range-live may deploy one disposable probe- Worker per pass, deleted and absence-checked. Operator 2026-10-18, verbatim: "1 - yes | 2 - yes | 3 yes | 4a - yes, 4b - yes one ledger, token name - I don't have it yet, tell me what exactly to create, and exact permissions, then you can create a throwaway database |".
- G3 granted 2026-10-18: one disposable Worker with a small MP4, deployed review on and off, for media-range-live. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Cleanup is mandatory on success and failure, with an authenticated absence read-back for every created resource. No retention. Charting proof done 2026-10-18T06:28Z, cleaned up ([media-delivery](forks/media-delivery.md) Proof records).

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- 2026-10-18: media-range transferred to `issues/open/video-range/` at origin/main dc1c6286a, debate no, sources Tamdoma/tamdoma-framework#266. media-range-live is held for the disposable Worker grant. Usage unmeasured (seat C has a null session).
- 2026-10-18: media-range-live transferred to `issues/open/video-range/` at origin/main 5c32d6c4b, debate no, blocked-by media-range, sources Tamdoma/tamdoma-framework#266, grant G3b in readiness.yaml. B review F1-F3 applied, final check "agree" ([media-range-live-final-B](slots/media-range-live-final-B.md)). Gaps empty, no collisions.

Handed off 2026-10-18
