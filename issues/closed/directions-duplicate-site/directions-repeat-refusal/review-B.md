# Review B: directions-repeat-refusal

Date: 2026-11-13. Phase: check.review, initial blind review.

Base: `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`
Reviewed head: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and behavior

Read the brief, locked design, plan, implementation report, lifecycle references, reference index, Skills area, skill phase lane, network-plan rules and Repair mode before judging the four-file diff. The peer's review was not read and the peer was not contacted.

The existing coverage Set now detects every configured-site occurrence after the first, including non-adjacent rows, and appends the named delete-to-one-complete-row remedy. It still collects missing-site and subsequent validation problems. Unknown sites retain their existing refusal without advice to keep a row. The final violations check prevents any repeated configured site from reaching a successful return.

Traced both real consumers: the gate CLI prefixes each violation with the directions path and exits 1, while prep passes the bare violations unchanged to its plan handoff and plan spec before exiting the plan-only route. Prep's site Map is reached only after successful validation. The reader, array shape, gate wiring, writer rules and spread checks are unchanged.

The gate description preserves the client/brand/domain, duplicate-direction and coverage clauses, states all three prevented outcomes, and names accepted row-order variation. No documented behavior changed beyond enforcing network-plan rule 1's existing exactly-one-entry contract. No AREA.md, index, lesson, runner configuration or existing assertion was changed.

## Verification evidence

Read the cited logs with `akrogon log` and matched completed runs against `issues/timings.jsonl`. Existing evidence covers the current committed head, so no checks were rerun.

| Outcome | Kept evidence under implementation/ | Judgment |
|---|---|---|
| C1: otherwise valid repeated rows refused, site and remedy printed | `check-c1-repeat-cli-1794585386123-2363688.log` red, `check-c1-repeat-cli-1794585550659-2384316.log` green | Real CLI, non-adjacent repeat. Base accepts it with exit 0. |
| C2: plan-only prep, identical carried line, repaired file resumes site work | `check-c2-repeat-prep-1794585296535-2360527.log` red, `check-c2-repeat-prep-1794585551235-2384318.log` green | Real prep and gate, both handoff fields checked, both site handoffs observed after repair. |
| C3: either row order accepted | `check-c3-row-order-1794585550959-2384550.log` green | Both orders exercised through the CLI. |
| C3: committed chain plan accepted | `check-chain-spine-1794585555333-2384875.log` green | Existing spine case runs the real CLI against the committed plan, seed config and seed sites. Nine tests pass. |
| C4: repeat and missing site collected together | `check-c4-repeat-missing-1794585386266-2363758.log` red, `check-c4-repeat-missing-1794585550805-2384461.log` green | Both named violations asserted in the same refusal. |
| Configured-only scope | `check-scope-unconfigured-1794585551106-2384639.log` green | Repeated unknown site retains only the unknown-site line. |
| Planned whole-skill regression sweep | `check-sweep-skill-tests-1794585578767-2384873.log` green | 133 pass, zero fail, including both changed files and unchanged instruction/repair cases. |
| Required configured check | `check-cheap-1794585602332-2389202.log` green | Completed leaf verify receipt `e524ade7-6f01-4bd5-8fc6-c971beb8dfee`, exact reviewed SHA, setup 0 and cheap 0. |

The implementation uses the plan's criterion commands, whole-directory regression command and whole-file chain command without narrowing their scope. Every current green run follows the final test commit and product commit. No helpers, fixtures, lockfiles or configuration changed afterward. No proof-command correction was needed. Red-first logs demonstrate the bug at the CLI and prep boundaries. The saved adjacency, row-order, early-return and configured-scope deliberate-break logs also fail at their intended assertions.

No test mocks the changed validator. The repeat tests check site identity and remedy meaning without pinning the entire new sentence. The exact pre-existing unknown-site line belongs to the unchanged scope contract. Three-or-more-row line counts need no extra case under the locked design, and the loop implements one violation per extra row.

The leaf has no grants or paid/live launches. The report, check files and timing records show local fixture tests and verification only, with completed captures. No count warning, retained resource, cleanup blocker or missing live proof applies.

## Test-Change trailers

The changed-file rule in akrogon's `src/test-files.ts` matches both changed test paths. Commit `c2a4ea00b3b8f6f152a0ac3c28b4577414bc6777` has these trailers:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts adds the repeated site rows describe block: the criterion-1 refusal, the criterion-4 repeat-plus-missing listing, the unconfigured-site scope guard, and the any-row-order pass
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts adds the criterion-2 case: a stored file listing a site twice emits only the plan handoff carrying the same violation line, and a one-row repair proceeds to the site handoffs
```

Both are supported by the brief's named outcomes and the design's configured-site scope. They add boundary cases and change no old expectation. Product commit `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7` changes no test path and needs no trailer.

## Disposition

Request merge with verdict ready. No reusable Nit remains to record as a lesson. No code was edited or committed during review.

## Merge attempt 2026-11-13

Attempt: `5d8fe32c-6a16-4d34-95ae-c0cf9b9fc540`. Applied top and tested head: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`. Rebase target: `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`. No rebase changes, conflicts or worktree edits.

The land runner's merge verification `6125a42b-d7b3-4c78-a8ea-4d170533ca55` ran `bun run framework:verify`, exited 1, and completed its own summary. Kept output: `implementation/check-verify-1794586293472-2422191.log`, read with `akrogon log`.

- F1 `test:form-delivery`: `c3: WebSockets are blocked and listed without contacting their server` expected zero receiver requests but observed two; the expected WebSocket URL was still listed as aborted.
- F2 `test:remote-image`: the ordinary build reported `[FAIL] no network attempts during build: GET /; GET /`. Its deliberate fetch control also reported a CONNECT, as intended.
- F3 `test:sb-hero-first-paint`: `hidden-scroll-io` lacked the expected `412x823` reveal finding, while the desktop finding was present.

The four-file leaf diff touches none of these checks, their fixture installers, browser machinery, Astro components, or runner configuration. Their sources run separate local browser/build fixtures and do not consume homepage directions. No plausible causal path from this diff was found. The deliberate negative-case failures in variant-parity and offer-tracking are not failing runner units. The leaf's own current-head proofs remain green as recorded above.

Next operation: one unchanged-head retry through `akrogon verify --attempt 5d8fe32c-6a16-4d34-95ae-c0cf9b9fc540`, following the no-cause red rule. No product repair is justified by this output.

Retry completed: `akrogon verify --attempt 5d8fe32c-6a16-4d34-95ae-c0cf9b9fc540` exited 0, printing `verify merge cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7: green`. Receipt: `747839a3-35de-4f66-b52b-913d73d6d0b6`. Command `bun run framework:verify` exited 0 with kept output `implementation/check-verify-1794586898806-2745831.log`, read with `akrogon log`. Setup also exited 0. Full retry duration was approximately nine minutes.

F1, F2 and F3 are **inconsistent**, cleared by the unchanged-head green retry, not repaired or accepted as known-red. The WebSocket case passes, remote-image completes successfully, and hidden-scroll-io has its expected finding. No code or test expectation changed. No known-red comparison or base-red filing applies. Proceed to the command-owned merge gates and push.

`akrogon phase directions-repeat-refusal merged --slot B --check --attempt 5d8fe32c-6a16-4d34-95ae-c0cf9b9fc540` exited 0 and printed `ok`. Completion owner is the standalone issue `directions-duplicate-site`; its ISSUE.md names only this leaf, whose brief was read above. No epic sibling briefs apply. The tested top remains the reviewed head.
