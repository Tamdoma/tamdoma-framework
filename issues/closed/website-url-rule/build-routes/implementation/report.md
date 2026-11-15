# Implementation report: build-routes

Slot A, implement, 2026-11-14. Base `7ec1d6f78d`, committed head `0c542f22e9`. No refresh moved the branch: `origin/main` equals the base at pass start and at the end.

Mode: `implement: subagents`. Wave 1 ran U1-U3 in parallel worker worktrees, wave 2 ran U4. All worker worktrees are removed. Log paths below are relative to this `implementation/` folder.

## Paid stage count lines

Grant: readiness.yaml `grants[0]` (N1, bound: at most 2 `capture.ts --stage 10` invocations reaching their `claude -p` session, USD 15 session cap, model opus 5.5 medium). Prior use, from plan.md and earlier artifacts: 0.

| # | Grant | Bound | Count before | Unit | Head | Outcome |
|---|---|---|---|---|---|---|
| 1 | grants[0] | 2 invocations | 0 | capture.ts --stage 10 invocation | 3e791d5796 | success. Run id f242c001-e1bb-4e89-8934-c883edeed874, session 3a7383bd-e26f-415c-b595-bde6eb71d162, recorded in `05ae32f0da`. Cost not reported by the recording (session.json has no cost field). |

Used 1 of 2. No second invocation.

## Changed files and reasons

| Unit | Commit | Files | Reason |
|---|---|---|---|
| Tests (plan) | `671d97467a`, `29d7e51aad` | `.claude/hooks/tests/build-routes.test.ts` (new), `map-unit-types.test.ts`, `composition-spine.test.ts`, `stage11-site/.page-bindings.json` | Criterion tests, committed before product code (see plan.md). |
| U1 | `4582bf7eed` | `write-content/scripts/map-unit-types.ts` | D8: tree IA rows decide `has_child_pages` by nesting (next row deeper), not URL descent. |
| U2 | `2b7a07b744` | dev-build-astro `phases/page-assembly.md`, `phases/whole-skill-default.md`, `prep/shared-data-prepass.md`, `libraries/content-separation-patterns.md` | D1-D6: one root rest route file `src/pages/[...<param>].astro` per named family, param rule, writer-route `getStaticPaths`, verbatim route record, data-name line, whole-skill-default pointer, Service Page Template. |
| U3 | `597cef29f6` | design-create-compositions `SKILL.md`, `kit/contracts.md`, `prep/page-planner.md`; write-content `kit/quickref.md`, `kit/templates.md`, `prep/extract-unit-specs.md`, `prep/init-manifest.md` | D7: Q4 examples use root service routes. |
| A fix | `89c38670d8` | dev-build-astro `libraries/content-separation-patterns.md` | Registry usage example still showed `[slug].astro` with `../../data` imports. Now the root rest file emitting writer-manifest routes. |
| U4 | `3e791d5796` | composition-spine `scripts/capture.ts`, `family/assembly/manifest.yaml`, `family/assembly/unit-specs/service-template.yaml`, consumer replay-test deletion | D9: stage-10 capture asks for `src/pages/[...service].astro` with a spec `members` list. 3 Test-Change trailers. |
| Recording | `05ae32f0da`, `0c542f22e9` | `recordings/stage-10/**` | D10: stage 10 re-recorded under the new step 2. `[...service].astro` replaces `services/[...slug].astro`. 11 Test-Change trailers, plus a trailer-only commit citing the 4 added files. |

## Commands and results

| Proof | Command label | Commit | Result | Log |
|---|---|---|---|---|
| Wave 1 lane (U1-U3 targeted) | wave1-lane | `597cef29f6` | 33 pass | `check-wave1-lane-1794625231574-741338.log` |
| U4 lane | u4-lane | `3e791d5796` | recording-driver-inputs 2 pass | `check-u4-lane-1794625311318-754494.log` |
| checks (cheap), before the capture | cheap | `89c38670d8` | green, wall 19s | `check-cheap-1794625284181-743013.log` |
| Stage-10 capture (paid 1/2) | stage10-capture-1 | `3e791d5796` | exit 0, wall 60s | `check-stage10-capture-1-1794625382375-754907.log` |
| Criteria 1, 2, 3, 6 | c1-3-6 | `0c542f22e9` | 10 pass | `check-c1-3-6-1794625422648-758095.log` |
| Criterion 5 (tree has_child_pages) | c5 | `0c542f22e9` | 23 pass | `check-c5-1794625423075-758404.log` |
| Criterion 4 (spine replay) plus recording-driver-inputs | c4-spine | `0c542f22e9` | 109 pass | `check-c4-spine-1794625424162-758736.log` |
| Deliberate break of landed code (URL descent restored) | c5-break-landed | working tree on `0c542f22e9`, reverted | 3 fail, as intended | `check-c5-break-landed-1794625430167-759296.log` |
| Full check set | `akrogon verify` | `0c542f22e9` | "verify leaf 0c542f22e9...: green", wall 21s | `check-setup-1794625434783-759748.log`, `check-cheap-1794625453828-759748.log` |

An earlier c4-spine run on the uncommitted recording gave 107 pass (`check-c4-spine-1794625394108-756762.log`). The committed head added the 2 recording-driver-inputs cases to the same run.

## Criterion to evidence

- C1, C2, C3, C6: `build-routes.test.ts` (text walk, Q4 regex, real astro build of 3 families with page-map writer and `checkCompositionParity`, swap case). Green on `0c542f22e9`.
- C4: `composition-spine.test.ts` stage 10 asserts `src/pages/[...service].astro` and the spec `members`, stage 11 copies the root file. Green on the re-recorded fixture.
- C5: `map-unit-types.test.ts` tree describe. Green, and red under the deliberate break.

## Stage-10 recording

- Output `[...service].astro` uses `../` imports, inline members with routes `/services/plumbing` and `/services/drain-cleaning`, and `params: { service: route.replace(...) }`.
- Child transcript: 13 entries, all model `claude-opus-5-5`. 0 reads of the deleted replay tests.
- page-assembly.md was not Read by the child, but its new step-2 text ("Named Template Types", "[...<param>]", "root rest route file") is in the injected context.
- meta `captured_at` 2026-11-14T03:03:01.730Z, claude 2.1.325. Dispatch: 1 `dev-assemble-batch` agent.

## Slow-run notes

- In-branch fixes: none after the capture. The capture ran once on `3e791d5796` and was green.
- Reused stages: stage-2 and stage-6 recordings from base `7ec1d6f78d`, unchanged. Stage 10 is the only re-recorded stage. It feeds stage 11 (which copies the root file) and the spine replay tests.
- The cheap check ran before the capture. Blocked checks: none.

## Docs affected

The 11 agent instruction files listed under U2, U3 and A fix. No human docs and no `AREA.md` are affected.

## Known limitations

1. The fixture routes keep the `/services/` prefix, so the recording cannot tell manifest-derived routes from prefix plus slug. Criterion 3's swap case in `build-routes.test.ts` covers that.
2. EmDash conversion stops with TEMPLATE_NO_ROUTE until leaf emdash-routes lands.
3. Dev server behaviour is not observed. Proofs cover the static `dist` build only.

## Worker notes

- U2 and U4 returned wrong commit IDs. The real worker commits were `f14f6be46b` (U2) and `f86d589b66` (U4), found by diff and cherry-picked to `2b7a07b744` and `3e791d5796`.
