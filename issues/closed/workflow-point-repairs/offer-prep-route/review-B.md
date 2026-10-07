# Review B: offer-prep-route

Date: 2026-10-07. Phase: check.review. Verdict: **fix**.
Base: `e715b9961b4aeefc8082370757541afa453219b7`.
Reviewed head: `bdc0fcea29feadf50fddb35802161391de09b5b6`.

## Fixes

### F1 — Prove that a complete offer handoff actually validates

Location: `.claude/hooks/tests/validate-handoff-schema.test.ts:5233` and `makeAstroRouteHandoff` at line 3566.

Criterion: brief/plan done-criterion 2 requires an `offer-data-extraction-prep` handoff with valid offer facts to pass validation. The only new positive offer-route test checks absence of selected errors, never `result.valid` or an empty error list. Existing tests do not assert successful validation of this route. The live proof invokes a scratch skill with route `offer-reservation-run`, so it proves the subroutine invocation but does not cover dev-build-astro route validation.

Concrete evidence: a temporary copy of the existing test with only imports rebased and `console.log(JSON.stringify(result))` added ran its unchanged assertions successfully while printing:

```json
{"valid":false,"errors":["output-parity-mismatch: outputs.deliverable_dir .spec/development/deliverables/test-subroutine-contracts does not cover resolved route outputs_written candidates: dev-build-astro/prep/offer-reservation file /.spec/workspaces/website/deliverables/development/offers.yaml (from /.spec/workspaces/[workspace]/deliverables/development/offers.yaml)","Input path \"form_intake_path\" references non-existent file: .spec/shared/business/integrations/offers/offer-b/form-access-key.txt"]}
```

Source/outcome: this is a missing-test Fix grounded in the named criterion, not a claim that an arbitrary invalid fixture demonstrates broken production validation. Today the green test and report do not establish that a complete offer handoff is accepted. An unconditional refusal or an output-parity regression on the offer route could escape this test.

Repair: seed the intake artifact, choose outputs consistent with the offer route's declared outputs (or omit the optional deliverable directory for this log skill), and assert the full validation result is valid with no errors. Keep the targeted refusal and missing-input tests. Show the assertion fails before the fixture correction and passes afterward, and deliberately break offer-route acceptance to show the corrected test turns red. Cite criterion 2 in the Test-Change trailer because the existing positive expectation changes.

## Verification

- Reviewed all 12 changed files against brief, design, plan including implementation notes, and implementation/report.md. Debate is disabled, so positions-B.md/rebuttal-B.md are absent as expected. No peer review was read.
- `bun run hooks:selftest`: exit 0, **2227 pass / 0 fail**, 148 files, 119.33 seconds. Run because the implementation report omitted this configured check. Full log: `review-evidence-B/selftest.log`.
- Positive-fixture diagnostic: `bun test <temporary-copy>/review-probe.test.ts --test-name-pattern 'offer-data-extraction-prep accepts all|data-extraction-prep without offer_slug'`: exit 0, 2 pass. The plain fixture returns `valid:true`; the offer fixture returns `valid:false` as above. Full output: `review-evidence-B/positive-probe.log`. The temporary copy and dependency symlink were deleted. This diagnostic intentionally retained the original assertions, so there was no failed check requiring a detached-base comparison.
- Reused implementation evidence for hooks parity (17 pass), contracts verification (`contracts: ok`), reservation collision fixtures (4/4), injection tests (38 pass), proof checker (4 pass), and context-acceptance checker (11 pass). No code changed during review, and no concern justified rerunning the live proof or those passing commands.
- `git diff --check <base>...HEAD`: exit 0. Worktree clean throughout review.
- Route map inspection confirms plain route has seven entries and no reservation, offer route has the original eight in order. Union-manifest resolver is unchanged. Bound-offer refusal targets only the plain prep route. ALP YAML and prose select the new route. Grep finds only the three unbound website blueprints, blueprint template and historical test recordings on the plain route, with no remaining direct offer caller.
- Read affected skill, reservation and ownership documents, ALP phase documentation, reference index and area pointers, and unchanged `orchestrator/handoff-schema.md` route dispatch contract. Updated documentation describes the changed routes. No AREA.md is changed, so the changed-AREA path-listing rule has no applicable file.
- Verified actual live artifacts at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.temp/offer-reservation-proof/report.json` and consumer `offers.yaml`: consumer revision equals reviewed head, run date `2026-10-07T15:10:52.628Z`, argv has `--model claude-sonnet-5-5 --effort medium --allowedTools Skill`, no permission-skip flag, verification pass with no failures, expected reservation and repo-relative forms_source_ref.
- Read the captured child transcript for session `123d840a-c0b8-4271-aad1-6a0941f7330e`, agent `a659b39fe06ac603f`: child messages use `claude-sonnet-5-5`, Read loads the changed reservation subroutine, and Bash runs the real `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` with all five resolved facts. This supports done-criterion 5 independently of the report's assertion.
- `akrogon status offer-prep-route` prints no Missing lines. No operator action or external mutation was needed.

## Test-Change trailers

Judged against `/home/ivan/Work/infra/akrogon/src/test-files.ts` and the actual diff:

- `ba11312dd`: `.claude/hooks/tests/validate-handoff-schema.test.ts` — added route/manifest cases; bindings-matrix optional-to-required change is supported by plan D3/D6. The phrase “no existing expectation changed” overlooks that matrix edit, but the trailer itself identifies and explains it. No uncited test change.
- `cfc216ec3`: `.claude/hooks/tests/inject-context.test.ts` — old locked list drops reservation and new offer locked list added, supported by plan D1/D6 and the live SKILL.md route map.
- `018859c2a`: `.claude/hooks/tests/fixtures/context-acceptance/new-site-complete.md` and `new-site-in-progress.md` — removes the obsolete reservation entry and adjusts numbering/count. Supported by brief criterion 1 and the changed route definition. Historical JSONL recordings remain historical evidence.
- `8dbcbf890`: `.claude/workflow/scripts/check-offer-reservation-proof.test.ts` — new file, explicitly identified as added. No old expectation altered.

## Nits

None retained.

## Operator actions

None.

## 2026-10-07 check.repair

Repair head: `70b68eeb1e39e3a09825ac5d42fe5d024957c96c`.

### B/F1 repaired — complete offer acceptance is now asserted

- Test commit `1e35a0662` adds `expect(result.errors).toEqual([])` and `expect(result.valid).toBe(true)` to the existing positive offer-route case. Fail-before command: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'offer-data-extraction-prep accepts all'`, exit 1, 0 pass / 1 fail. Both previously hidden failures appear: output-parity mismatch and missing intake artifact. Log: `repair-evidence-B/repair-B-acceptance-before.log`.
- Fix commit `aec10da5c` creates the intake with the existing sandbox fixture helper and uses the log skill's log-only output envelope, removing the conflicting optional deliverable directory. Same command passes, exit 0, 1 pass / 0 fail, with both complete acceptance assertions evaluated. Log: `repair-evidence-B/repair-B-acceptance-after.log`. Surgical checksum regenerated for this test file only.
- Deliberate break: temporarily inserted an unconditional `deliberate acceptance break` error for `offer-data-extraction-prep` in the real validator. The same corrected test exits 1, 0 pass / 1 fail at the empty-error assertion. Log: `repair-evidence-B/repair-B-deliberate-break.log`. Restored the validator exactly afterward. No mutation remains.
- Both commits carry Test-Change trailers citing brief criterion 2 as the source contradicting the old selected-error-only expectation.

### A/F1 repaired — command owns absolute filesystem resolution

Commit `70b68eeb1` makes the subroutine's command obtain `REPO_ROOT` with `git rev-parse --show-toplevel`, invokes the full repository script path, passes `$REPO_ROOT/.spec/workspaces/<workspace>` for workspace-root, and explicitly requires project-root to be an absolute path under that root. The accompanying mapping explains stripping a repo-relative leading slash from output_path. Intake remains verbatim for forms_source_ref.

Before: `bun scripts/reserve-offer.ts --workspace-root /.spec/workspaces/<workspace> ... --project-root <output_path>` relied on prose and could target filesystem-root paths. After: the command names the absolute script/workspace paths and absolute project-root requirement directly. Removed the duplicate path-resolution sentence from the scratch proof prompt so the proof executes the repaired subroutine without compensating instructions. This also resolves A's N3.

Live rerun: `bun .claude/workflow/scripts/run-offer-reservation-proof.ts`, exit 0, `PROOF: pass`, revision `70b68eeb1e39e3a09825ac5d42fe5d024957c96c`, UTC `2026-10-07T15:22:37.947Z`. Consumer trust and launch mode reused the authorized design: trusted `.temp/proof-34b/consumer`, Sonnet 5.5, medium effort, `--allowedTools Skill`, skipPermissions false. Child transcript confirms Sonnet 5.5 reads the subroutine and runs:

```bash
REPO_ROOT="$(git rev-parse --show-toplevel)" && echo $REPO_ROOT && bun "$REPO_ROOT/.claude/skills/dev-build-astro/scripts/reserve-offer.ts" --workspace-root "$REPO_ROOT/.spec/workspaces/landing-pages" --slug offer-proof --variants a,b --intake /.spec/shared/business/integrations/offers/offer-proof/form-access-key.txt --project-root "$REPO_ROOT/.temp/offer-reservation-proof/project"
```

The consumer reservation has expected slug, variant/base/disclaimer/thank-you routes, FORM_ACCESS_KEY_OFFER_PROOF and repo-relative forms_source_ref. Persistent evidence: `repair-evidence-B/live-report.json`, `offers.yaml`, `live-child-tools.txt`, `repair-B-live-proof.log`.

### Done-criterion proofs

1. Plain prep: validator tests plus locked injection route pass; plain route excludes reservation and therefore writes no offers entry. The prior diagnostic also confirmed the plain handoff returns valid:true.
2. Offer prep: corrected full acceptance assertion passes; real reservation clean fixture passes.
3. Bound offer on plain route and missing variants/intake cases remain covered; clean/endpoint/route/slug collision fixtures all pass (4/4).
4. Grep confirms ALP selects offer-data-extraction-prep. Plain route callers are the three non-offer website blueprints and template, plus historical fixtures. Contracts verification passes.
5. New real-model run and preserved output above prove the repaired command, with the proof prompt workaround removed.

### Required checks

- `bun run hooks:parity`: exit 0, 17 pass / 0 fail.
- `bun run contracts:verify`: exit 0, contracts: ok, existing unrelated backlink-portfolio warnings.
- `bun run hooks:parity && bun run contracts:verify` (checks.test): exit 0, 17 parity cases pass, contracts: ok.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (checks.test_changed): exit 0, 17 parity cases pass, contracts: ok.
- Reservation fixture runner: 4/4 pass. Injection test file: 38 pass / 0 fail. Proof checker: 4 pass / 0 fail.
- merge_checks were not run in this pass.

### Remaining findings

No Fix, operator action, or handoff to A remains. No reusable Nit retained by B. A's N2 concerns phase-name wording with no broken contract; N1 is optional extra coverage, not a failing acceptance outcome. N3's duplication was removed as part of A/F1.

Final full check: `bun run hooks:selftest` exited 0, 2227 pass / 0 fail across 148 files. Log: `repair-evidence-B/repair-B-selftest.log`. Worktree clean and `git diff --check` passes. Both recorded Fixes are closed.

## 2026-10-07 merge, attempt 9a6ab4b6-491f-41f5-9b1b-33f6045fb732

Solo rebase target: `10aedf84ce91d1162fa8ce99663f217f79c4ccd1`. Prior reviewed/repaired head: `70b68eeb1e39e3a09825ac5d42fe5d024957c96c`. Resolved head: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b`. Old base: `e715b9961b4aeefc8082370757541afa453219b7`. Refreshed AKROGON_BASE: target above.

Two rebase conflicts affected checksums.json only. Kept the upstream checksum inventory, including renamed/deleted entries and unrelated current hashes, and regenerated this leaf's validator/injection/validator-test hashes from the merged source with generateChecksum. The later fixture repair recalculated its validator-test hash. No code or test assertion conflict. Full required range-diff: `merge-evidence-B/range-diff.txt`, recorded before checks.

Merge checks on `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b` with AKROGON_BASE `10aedf84ce91d1162fa8ce99663f217f79c4ccd1` all exited 0: parity (17/0), contracts (`contracts: ok`), checks.test (parity + contracts), checks.test_changed (required base + parity + contracts), hooks:selftest (2168/0, 146 files), and framework:verify (fast + core; core 1753.46 seconds). Existing backlink-portfolio contract warnings and expected negative fixture output are non-blocking. Full logs are preserved under `merge-evidence-B/offer-merge-*.log`. Completion context gathered from workflow-point-repairs/ISSUE.md and all four leaf briefs before completion.

First merged --check refused solely because framework verification generated an untracked Python bytecode cache. Removed that one generated __pycache__ directory; no source changed and all check evidence remains valid. The same merged --check with attempt 9a6ab4b6-491f-41f5-9b1b-33f6045fb732 then returned `ok`, recording the tested head.
