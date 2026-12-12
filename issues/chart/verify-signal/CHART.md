# Chart: verify-signal

## Destination

A red in the framework's verify names a real defect: no test fails because of machine load or the agent's shell, and every report about a lost verify signal is closed with evidence or owned by a leaf.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks 1a 2a 3a 4a, session direction
- [verify load](forks/verify-load.md): 1a, corrected to 1b: at most half the cores at once, TAMDOMA_VERIFY_JOBS stays as an override

## Open forks

## Fog

## Off route

- Consumer-side verify and the dead env flag (#1037, #1038): own chart consumer-install (A's split, 2026-12-10). The CLAUDECODE leak in `runPlainBunTest` stays here.
- #1042: leave open, removing a shipped blueprint is the operator's.
- akrogon's per-test rescue reports, wrong "passed its rerun" wording and shared-host verifies: outside this repo, recorded for the operator.
- Raising timeouts: hides the cause (A,B,C).

## Map

Session's shared map: slots/map-A.md, map-B.md, map-C.md, merged in slots/map-merged.md, rebuttals slots/map-rebuttal-B.md and map-rebuttal-C.md. A's resolution 2026-12-10:
- Charts in order: verify-signal, one-office-local (#1054 #1055 #1056 #1057), blepsis-browser-owner (#959 #1020), url-indexing (#1012 #1013 #1014 #1052 #1053), satellite-client-links (#1018 #1048 #1049), satellite-visual-misses (#1017 #1019 #1050), walk-handoffs (#1041), gtm-consent-load (#1016), consumer-install (#1037 #1038).
- #1055's refusal moves to one-office-local (R6, A and C, B accepts); its #936 item-3 text is binding, and local-landing-services' keyword-input leaf and Refused characters fork drop it. One-office-local lands before #936 starts (B, same files).
- Closes at handoff (signpost 2a): #1012 #1014 (538f99ce31) and #1043 (B: run-fixtures.ts covers slug collision; check) go with their charts; here #1021 #1022 #1023 #1025 #1026 #1027 #1028 #1030 #1031 #1033 #1034 #1035 #1036 #1040 #1043 #1044 #1045.
- Carried to later fork rounds: R4 office (C with B's one-office fallback dissent), R5 tied volumes, R7 anchors, R8 header height, R9 menu, R10 #816 regression warning (B), R11 empty lists.

## Pending steps

- After verify-half-cores lands, the door reads the slowest test times in the next merge logs (no extra run) to confirm the one-run measurement (C). Owner: the door. Done when: the times are written in forks/verify-load.md.

## Mode record

- mode 2026-12-10T17:23:41Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`; signposts: A); handed the 48 open reports of the 2026-12-10T17:20:47Z pull; consultants B (agy gemini-4-neon, high), C (claude claude-fable-5-2, medium), door-created; watcher w-framework t1xw; after handoff the door runs `akrogon next` (operator: "When you're done, use Akrogon OOntext to start the pipeline", A's reading: `akrogon next`)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`
- route: lifecycle
- consultant: B t5zc fw-slot-b-t4vv (agy gemini-4-neon high), C t5zd fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created
- signposts: A, original in this chart (forks/signposts.md)
- recorded only: #1051 declined, it files unverified reports (A,B,C); #1042 left open for the operator; #1011 future Shopify chart; akrogon rescue-report and shared-host verify behavior (forks/signposts.md Taken)
- handed off: verify-half-cores, verify-false-reds (issue verify-signal)
- closed: #1021 #1022 #1023 #1027 #1028 #1030 #1031 #1033 #1034 #1035 (test gone), #1025 (lane gone), #1026 (nested run gone), #1036 #1040 (not reproduced), #1043 #1044 #1045 (waived 2026-12-08, no new test)
- pick against recommendation: verify load, 1a printed and then corrected to 1b, because TAMDOMA_VERIFY_JOBS answers #633 (signpost 3a)
- friction: A ran the full suite 16 times to measure; the operator objected to the CPU load ("what's the problem? Why is my CPU burning?"), and six runs measured nothing because the limit was not applied. No full-suite run since.
- usage: operator wait 44.3 min, operator turns 1; A=70501, C=72125, B=unmeasured output (outcome partial: agy transcript unmeasured)

## Left open

- Tamdoma/tamdoma-framework#1037: moves to chart consumer-install
- Tamdoma/tamdoma-framework#1042: left for the operator, who alone can remove a shipped blueprint

Handed off 2026-12-10
