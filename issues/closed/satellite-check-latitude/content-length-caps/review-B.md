# Review B: content-length-caps

Date: 2026-10-24. Phase: check.review. Verdict: ready.

Base: `9586d0127b55be1265cdbf773f6be505c2474ed0`.
Reviewed head: `d57fabf6df4e4d0f392592176ac31e69b282e465`.
Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review read. Worktree clean. No code changed or committed.

## Findings

No Fixes, Nits or operator actions.

## Criteria and contracts

- F1: Criterion 1 is met. Both runtime checks now reject only missing, non-string or empty descriptions. Both schemas retain their required fields and minLength while removing maxLength. The assembly test checks the emitted frontmatter and evidence, and the verifier test checks long, empty and missing evidence descriptions at the real script boundary.
- F2: Criterion 2 is met. Assembly iterates every marked sentence and preserves verbatim-body and body-hash checks. The evidence schema removes only maxItems, preserving item validation and the hash dependency. The two-sentence success test and the existing absent-sentence/stale-hash refusals cover the changed and kept outcomes. markedDisclaimers and repeatFindings iterate the full array, including cross-site repetition checks.
- F3: Criterion 3 is met by reading SKILL.md, the shared disclaimer instruction and all three repair instructions, plus the scoped instruction scan. None states either removed cap. No AREA.md changed. No lesson lines removed. The renderer requires a non-empty string and escapes its complete value into metadata. The separate technical SEO triage retains its documented >160 warning/review-needed rule, as the design requires.

The changed documentation describes the changed behavior correctly. The plan's named record-homepage-chain.ts does not exist in this checkout (live find returned no paths). A speculative search at scripts/record-homepage-chain.ts exited 2 for that nonexistent path, not for a product or test failure. This does not gate a criterion: this leaf changes no recorded stage, runner or recording, and requires no model/live proof.

## Test-Change trailers

Commit `681a712723670d6fd12bbfc574a0cb3c5f359fef` carries all four trailers in target..HEAD. Each changed file matches src/test-files.ts's test-directory/name rule:

| Exact path | Trailer source and reason | Judgment |
|---|---|---|
| .claude/skills/write-satellite-content/test/assemble-page.test.ts | Two disclaimers now assemble, long/empty/missing descriptions added, D1/D2 | Brief criteria 1/2 explicitly reverse the old refusal expectation. Kept real failures remain. |
| .claude/skills/write-satellite-content/test/verify-network.test.ts | Long description passes, empty/missing flags, metaDescription fixture option, D1 | Criterion 1, no old assertion removed. |
| .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts | Long descriptions and multiple disclaimers accepted, D1/D2 | Criteria 1/2 justify changing the old two-sentence rejection. Hash negatives remain. |
| .claude/skills/write-satellite-content/test/topic-fact-docs.test.ts | Added instruction cap scan, D3 | Criterion 3, no existing expectation changed. |

The test commit precedes the product commit. All four green proof logs were produced after the last test/helper changes and product commit. No planned command was filtered, skipped or disabled. No proof-command correction was needed. The older test commit identifier in plan.md is immaterial to the preserved test diff and red/green evidence.

## Verification evidence

Read the kept logs with akrogon log. Reused current evidence rather than rerunning unchanged checks.

| Planned command label | Result and kept log |
|---|---|
| caps-assemble | `check caps-assemble: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-caps-assemble-1792836754256-1761066.log` — 72 pass, including long description, two disclaimers and all kept negatives |
| caps-verify | `check caps-verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-caps-verify-1792836754110-1761065.log` — 59 pass |
| caps-schemas | `check caps-schemas: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-caps-schemas-1792836756399-1761342.log` — 19 pass |
| caps-docs | `check caps-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-caps-docs-1792836756348-1761344.log` — 5 pass |
| akrogon verify | `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-cheap-1792836795515-1761889.log` — required configured check green on reviewed head |

Read the intended-red logs from the same directory: check-caps-assemble-1792836661900-1755816.log (long-description and two-disclaimer failures), check-caps-verify-1792836667449-1756072.log (long-description finding), check-caps-schemas-1792836666747-1756074.log (maxLength/maxItems), and check-caps-docs-1792836675116-1756729.log (old instruction cap). These deliberately break the new outcomes before implementation, rather than merely showing green tests.

Review inspection: `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-review-B-diff-1792836847584-1770891.log` records the complete diff and trailers. `check review-B-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-review-B-contracts-1792836860789-1771688.log` records affected docs, hash logic, repeat consumers and test-path policy. `check review-B-final-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-review-B-final-contract-1792836918324-1801997.log` records retained guards, renderer boundary, audit contract and final clean status. git diff --check also passed. Merge checks remain for the merge phase.

## Merge attempt 2026-10-24

Attempt: `a74dd3fc-816b-4ebe-895c-0735cfd35c2b`. Applied top and tested head: `d57fabf6df4e4d0f392592176ac31e69b282e465`. Rebase target/base: `9586d0127b55be1265cdbf773f6be505c2474ed0`. No fetch, rebase or code mutation performed by B.

Land verify run `b27e4cb9-e825-4874-91d3-8298f17047a7` failed its configured merge command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read with `akrogon log`: `implementation/check-verify-1792837371121-1804922.log`. Output: `(fail) phase-capture captureStage > (unnamed) [30026.88ms]`, followed by `a beforeEach/afterEach hook timed out for this test.` hooks:selftest reported 4577 pass and 1 fail. framework:verify:core and framework:verify exited 1.

Judgment: no plausible cause in this leaf's diff. The test archives HEAD and installs a scratch consumer; its 30-second hook timeout occurred outside the changed content outcomes. The hook test, phase-capture implementation, package.json and bun.lock are unchanged against the base. Evidence: `check merge-B-timeout-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-merge-B-timeout-cause-1792837419982-2128499.log` and `check merge-B-owner: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-merge-B-owner-1792837435417-2131280.log` (final git diff --quiet confirms unchanged dependencies). Read the kept timeout-cause log and original failure log. The owner inspection also tried an absent parent brief.md, then read the actual ISSUE.md index and all three leaf briefs.

Started the one permitted unchanged-head retry: `akrogon verify --attempt a74dd3fc-816b-4ebe-895c-0735cfd35c2b`, run `2a077caf-2896-40c4-87bb-4c4e443f23c0`. Result pending.

### Merge retry result

Unchanged-head retry passed: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/content-length-caps/implementation/check-verify-1792837822699-2128246.log`; `verify merge d57fabf6df4e4d0f392592176ac31e69b282e465: green`. Original failed run is **inconsistent**, with no repair made. Both original and retry logs retained and read through akrogon log. No known-red waiver needed.

Completion context gathered: satellite-check-latitude/ISSUE.md and the content-length-caps, declared-pair-parse and renderer-pair-release briefs. The parent owns these three leaves. Proceeding through merged --check on this tested head.

Final gate: `akrogon phase content-length-caps merged --slot B --check --attempt a74dd3fc-816b-4ebe-895c-0735cfd35c2b` returned `ok`. Retry hooks:selftest reports 4577 pass, 0 fail, and phase-capture cases pass. No repair commit needed.
