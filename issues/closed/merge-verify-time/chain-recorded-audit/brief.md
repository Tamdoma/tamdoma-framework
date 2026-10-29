# Brief: chain-recorded-audit

## What

The satellite chain's audited render (`chainRunBuild` in `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`) replays the recording set committed by chain-evidence-capture instead of running lighthouse and blepsis live. A missing recording, or an evidence key or version that differs from the current tree, refuses before the audited render with a named error giving the changed input and the capture command. The fixture summary reports what ran. The chain-building tests and the fixture-network script get time limits set from their measured post-change duration, so a return of live tools fails where it was added.

## Why

Tamdoma/tamdoma-framework#456: merge verify went from about 6 to 21 min when the cutover's review-B F2 repair made the chain's audited pass run live tools; one chain build measured 148 s, 136 s of it lighthouse, and the chain builds 7 times per verify (issues/chart/merge-verify-time/forks/build-count.md). This leaf consumes chain-evidence-capture's committed recording set, its manifest and its shared evidence-key function.

## Done-criteria

1. `bun run test:satellite-fixture-network` and `bun run test:satellite-network` pass with lighthouse and blepsis unable to start, and neither starts either tool (A,B,C). Operator amendment 2026-10-28, after check.fix round 2 (implementation/report.md): the six live-browser capture cases owned by chain-evidence-capture (`chain-capture-font-gate.test.ts`, `chain-capture-refresh.test.ts`) are outside this tools-unable-to-start result. They stay in `test:satellite-network` unchanged and keep launching blepsis live in the normal run; no skip, env-conditional registration or file filter is added to the scripts. Proof: both scripts pass in the normal environment, and with lighthouse and blepsis unable to start, `bun run test:satellite-fixture-network` and every other `test:satellite-network` file pass with neither tool started; only that proof command may exclude exactly those two capture files. No suite split and no `framework:verify:rest-*` change.
2. Every chain assertion those two scripts make today still runs on a real render of the current tree; only lighthouse, blepsis and exiftool output is replayed.
3. Changing one byte of a chain site's `04-content/chrome.json` makes the chain refuse before its audited render with an error naming the changed input and the capture command; restoring it passes (A,C).
4. The fixture-network summary's `tool_checks` names the replayed recording set and its capture date instead of "not run".
5. Each chain-building test and the fixture-network script fail, and stop their child work, once they run longer than three times their measured post-change duration under a normal parallel verify (A,B).
