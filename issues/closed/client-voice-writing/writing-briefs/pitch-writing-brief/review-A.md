# review-A: pitch-writing-brief (check.review)

Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
Reviewed head: `d22745ed338b17e7dc747e7b774faa5b4fdec019`
Verdict: **nits**

## Verification evidence

Implement evidence is reused, since nothing changed between it and the reviewed head (report.md, head `d22745ed3`). The only rerun was the spine test on the reviewed head.

- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (rerun at d22745ed3): 15 pass, 12 todo, 0 fail.
- From report.md: typecheck rc 0, `hooks:parity` rc 0, `contracts:verify` rc 0, test_changed rc 0, `hooks:selftest` rc 0 (2514 pass, 14 todo, 0 fail).
- `grep -rn brand_voice` returns only `brand_voice_path` in other skills (write-content, context-embed). There is no pitch reader.

## Criteria

1. The Wiebe library is unbound from `libraries.required` and from the quickref `bindings`. The description and Process no longer name PAS, Rule of One or Seven Sweeps. The spine accept test scans the real child transcript for these names, scoped to the pitch listing entry (see N1). Step 3 keeps "Wiebe's voice-of-customer method" on purpose (plan D3, step 4). That name is not on the retired list.
2. `business_data_path` is required on dev-create-pitch. `handoff-resolver.test.ts` (U3) proves the outline handoff carries it through PCC-PITCH-002. Live proof P2 halts with `MISSING_VOICE_SOURCE` on the setup route, writes no file and passes the opus-5-5/medium tier check.
3. `brand_voice` is gone. Agency voice is read in this order: write-draft-pitch-copy step 2, then draft-pitch-outline. P1 showed a live outline written as Northgate speaking to Dana, schema valid. The judge runs (2) are reported with both outcomes.
4. Step 6 builds `proper_noun_allowlist` from owned sources. The accept recording has 3 agency and 3 prospect entries, checked by `ownershipErrors`. The missing-prospect-noun recording halts `MISSING_PITCH_SOURCE_EVIDENCE` on "Dr. Marcus Feld".
5. Both recordings were made from real sessions with `checkChildTier`. The stage is blocking, because the replay fails when a recording is missing. No pitch stage-4 stand-in existed. A search found none, and other spine files hold their own stand-ins.

Design exclusions hold. pitch-copy-review is untouched, and the library file is left for copy-gates-cleanup.

## AREA.md and docs

No `AREA.md` in the diff (`grep -c AREA.md` on the diff names = 0). Docs were opened:
- `framework-overview.md:417` and the blueprint body state the agency/prospect split, which matches the code.
- `input-manifests.md:97` already documents `write-destination`, so it needs no change.

## Fixes

None.

## Nits

- **N1 Scoped retired-name scan.** The real accept transcript's skill listing has "Rule of One, PAS formula, and the 7 Sweeps" in `write-draft-landing-copy`'s description. `pitchDispatchContext` drops other skills' listing entries, so criterion 1 is proven only for pitch-owned context (report L2). Deferred because landing-writing-brief owns that description. Promote to a Fix if landing-writing-brief merges and a fresh pitch dispatch still carries the names.
- **N2 Loose prospect ownership match.** `client-voice-spine.test.ts:153` uses substring `includes` on the manifest id or path. A short id such as `n1` would match an unrelated source string. Deferred because the recorded ids and paths are long and distinct, so it does not misfire today. Promote if a recording passes with an entry whose source names no real manifest entry.
- **N3 Mixed source_revision.** The recordings carry different `source_revision` values: accept is ca343f262 and missing-prospect-noun is 04f05dcdb (report L7). `git diff --name-only 04f05dcdb ca343f262` lists only checksums.json, the spine test and the capture driver. No skill or injector file the child reads changed. Deferred for that reason. Promote if a skill or injector change lands between two recordings of the same stage.
- **N4 `output_path` write-destination.** This was not in the plan's change list. It fixes F2, a real run where the hook made the output file path into a directory. It is in scope as a defect fix, and the change list could have named it.
