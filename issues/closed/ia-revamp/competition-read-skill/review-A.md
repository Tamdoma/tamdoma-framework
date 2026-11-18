# Review A: competition-read-skill (check.review, initial)

- Base: `d402d72d5a` (AKROGON_BASE, equal to origin/main on 2026-11-17)
- Reviewed head: `bb209d4fef`, an empty, trailer-only commit with the same tree as `265b59f14a`
- Verdict: `nits`

## Evidence

No code changed after the last runs, so I reran nothing.

- `akrogon verify`: `verify leaf 265b59f14a8cbd377f96ebdc1ddf7c4001fa4650: green` (the configured `checks`)
- `check spine-after-c3-fix: 0 .../check-spine-after-c3-fix-1794872476800-3791906.log`: `ia-spine.test.ts` 56 pass, 0 fail
  - The stage 3 tests prove criteria 2-12. That includes criterion 3 on the capture 18 recording and criterion 9 on all three recorded cases.
- Criterion 1: `check hooks-before-buffalo-r3: 0` on `d98f3c432b`, running `pretool-personal-browser.test.ts`. The hook and its test have not changed since.

## Criteria

Each done-criterion has a test that fails when its result breaks, and the report holds a red result or a deliberate break for each.

- Criterion 3 counts the office gap from each office's last saved read to the next office's first load. In capture 18 these gaps were 253 s and 254 s, inside the 240-300 s bounds.
- The test fix in `265b59f14a` keeps the same reads and bounds. Moving the first Niagara Falls load 60 s earlier still makes it fail (`Received: 186.77`).
- B judges this `Test-Change` against its cited real output (transcript line 368).
- Criterion 3 PM10 holds. The committed Buffalo recording comes from one fresh run (`4df9df46`, no `--resume`), and its `meta.json` has no `resumed_from`.
- Criterion 7: national and e-commerce stay on recordings made before the checksum landed. This is door decision t1xr, not a defect.

## Docs

The diff changes no `AREA.md`. These docs describe the changed behavior, and each matches the code:
- `read-google.md` step 4: checksum re-paste and a wait of at most 100 s per call
- `SKILL.md` description and subroutine table
- `browser-default.md` and `orchestrator.md` Tier 4: the one subagent exception, `arch-competition-reader`
- the stage 3 section of the fixtures README

## Grant audit

- grants[0]: 18 of 30 runs. There are 18 `check-capture-reads-*` logs in `implementation/`: 12 Buffalo, 3 national and 3 e-commerce.
- grants[1]: 381 of 1200 loads, and each capture's loads are explained in the report.
- I found no unwarned overrun and no paid activity the artifacts do not explain.

## Fixes

None.

## Nits

- N1: `competition-reads.ts:277-279`. The `waitStep` comment describes how the code got here ("a bare "wait 140" made the reader sleep 140 s itself ... (capture 17)"), but repo docs describe the current state only.
  - Deferred because it is a comment and nothing behaves differently.
  - It would become a Fix if a doc or check read that comment as a contract.
- N2: `capture-reads.ts:89` says a full Buffalo run takes "about 55 minutes". Capture 18 took 59.2 min.
  - Deferred because `READ_TIMEOUT_MS` is 2 hours, so the gap has no effect.
  - It would become a Fix if a run came near the timeout.
- N3: the Haiku reader's context was compacted several times during the 59-minute run, which is where the `api-request-blob` lines come from. The run still finished 33 of 33.
  - Deferred because compaction lost no step state.
  - It would become a Fix if a recording showed the reader losing the run folder or the step after a compaction.

## Lessons

I recorded one judgment lesson in the registered checkout and left it for the operator to commit: `learnings/history/2026-11-17-transcript-blob-replay-lines.md`.
