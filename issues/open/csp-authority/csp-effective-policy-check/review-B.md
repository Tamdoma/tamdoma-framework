# Review B: csp-effective-policy-check

Date: 2026-10-08. Phase: check.review. Verdict: fix.
Base: `0b980618412a2ebfcf487598b5076bba53050d0c`.
Reviewed head: `73a4ac795e6138724abd7059f09f3f05e95f9f00`.

Read plan, design, brief, implementation report, U5 report, readiness grants, reference index, affected audit/deploy docs, evaluator/CLI, tests and live evidence. Debate is off, so no positions/rebuttal artifacts exist. Review was blind. No peer review was read. No code was changed or committed.

## Fixes

### F1: Built mode accepts empty and unpublished directories

Location: `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts:68-85`.

The CLI validates directory existence only. It never validates the completed-build identity. An empty directory and a directory containing only `index.html` with unrelated HTML both return exit 0 and `{"findings":[]}`. The audit instructions then treat exit 0 as clean.

Source: the codebase audit invokes this CLI with its supplied `dist_root`; passing an empty output folder, the project root containing unrelated HTML, or a different populated build is explicitly named in the binding dist-root design. These inputs must fail as named input/build errors. Plan D7 also explicitly requires empty/non-published roots to fail. This is a named acceptance outcome, not an extra coverage request.

Repair: validate the supplied root against its published completed-build identity before collecting requests. Preserve named errors for empty/wrong/unpublished roots. Remove the new audit instruction's fallback from missing `dist_root` to a discovered build root, which contradicts the binding exact-input/no-fallback decision. Existing CLI tests cover missing paths and file paths only.

### F2: Style elements use the style-attribute directive chain

Location: `.claude/skills/_shared/libraries/csp/effective-policy.ts:52,351-352`.

The collector emits the same `inline-style` kind for attributes and `<style>` elements, then evaluates both through `style-src-attr`. With `<style>body { color: red }</style>` and `style-src 'unsafe-inline'; style-src-elem 'none'`, built mode returns exit 0 and no findings. The browser blocks the style element. The comment's claimed conservative approximation also permits this false clean result.

Source/criterion: criterion 3 requires a restrictive specific directive to override an allowing fallback. This probe exercises that named outcome for the explicitly planned `<style>` collector surface. Framework Astro templates also contain style elements, including `dev-build-astro/kit/pattern-component-template.astro`. CSP3 distinguishes style elements from style attributes: [effective inline directive](https://www.w3.org/TR/CSP3/#effective-directive-for-inline-checks).

Repair: preserve element versus attribute kinds through collection and use their respective chains. Add a CLI regression for this restrictive-element outcome. Existing tests assert the conflated chain, so they do not catch the defect. Cite the CSP3 rule and criterion 3 when correcting that expectation.

### F3: Iframe fallback omits child-src

Location: `.claude/skills/_shared/libraries/csp/effective-policy.ts:57` and the new chain explanation in `test-audit-technical-seo/subroutines/validation/security-audit.md`.

The iframe chain is `frame-src -> default-src`. CSP3 requires `frame-src -> child-src -> default-src`: [fallback list](https://www.w3.org/TR/CSP3/#directive-fallback-list).

Source: the fixture's actual page and committed live response contain the YouTube iframe `https://www.youtube.com/embed/dQw4w9WgXcQ`. Feeding that same request through the documented built audit with `default-src https://www.youtube.com; child-src 'none'` and no `frame-src` returns exit 0 and no findings. The browser blocks the integration at `child-src`. This is a reachable header configuration at the checker boundary, with a real integration request, and violates the brief's effective-policy contract and plan D4's CSP3 chains.

Repair the shared chain and its audit explanation. Add a boundary regression exercising the real iframe URL with the intermediate restriction. Existing tests encode the shortened chain and do not catch this outcome.

### F4: Required account Worker list absence read is missing

Location: `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts:385-390`, `implementation/u5-report.md`, and `implementation/live-worker-proof/`.

Criterion 8 and grant G2's `absence_check` require an account Worker list read-back that no longer shows the proof Worker. The script replaces that read with another `delete` request. The saved evidence shows deployments lookup code 10007, re-delete code 10090, and public HTTP/2 404. None is an account list enumeration. A reports GET `/accounts/09568a6a845f2c11de5c8160ac5d83b8/workers/scripts` with the operator wrangler OAuth identity returned HTTP 403/code 10000. There is no successful account list evidence.

This blocks the named cleanup criterion even though the other evidence supports deletion. A failed list request does not authorize replacing the acceptance outcome. Restore the required authenticated list read and record absence. Required live verification belongs to A under check.repair's handoff rule. If investigation confirms that only an operator-granted permission or credential can enable it, record the exact action under Operator actions before stopping. A reported 403 alone does not establish that a new permission is necessary.

## Nits

N1: CSS request collection has two additional suspicious cases. A `<style>` containing an external background URL with `style-src 'unsafe-inline'; img-src 'none'` returns clean because inline CSS URLs are not collected. A page with meta `img-src 'none'` and a linked local stylesheet containing an external background URL also returns clean when the header allows that image, because CSS requests are checked under the stylesheet route without the page's meta policy. Both handcrafted CLI probes returned exit 0 and no findings. Deferred under the review source rule: I did not establish a real produced page with those specific external CSS dependencies and policies. Evidence tracing such a real build to the missed browser request would promote the applicable case to a Fix. These are distinct from the declared runtime-JS and header-glob limitations.

## Verification

- `bun install --frozen-lockfile`: exit 0, no dependency changes.
- `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts ./.claude/hooks/tests/csp-spine.test.ts`: exit 0, 48 pass, 0 fail. Existing tests remain green despite F1-F3.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t go_live`: exit 0, 29 pass, 0 fail. Confirmed served-policy match/mismatch and missing-identity behavior.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 23 pass, contracts ok with existing backlink-portfolio warnings.
- Six CLI probes used `TemporaryDirectory` under the system temporary root, each invoked `bun .claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts --built --dist-root <case-directory> --base-url https://example.org`. Empty, unpublished, restrictive style element, CSS/meta, inline CSS and child-src iframe cases all returned exit 0, `{"findings":[]}`. Temporary inputs were deleted afterward.
- Inspected raw live route captures, deployed package, delete and absence files. Page 200, redirect 307 and proof Worker 200 carry the compiled CSP. The proof Worker follows plan D12's explicit scratch-worker arrangement. No live mutation was performed by B. F4 is the unresolved cleanup criterion.
- Reused final report evidence for `hooks:selftest` (2465 pass across 167 files), Lens overlay tests (82 pass) and live run rather than rerunning unchanged proofs. Focused reruns above addressed specific correctness concerns. No failing configured check occurred.
- Reviewed all changed files and test changes. No AREA.md changed, so no changed-area pointer listing applies. Changed behavior is documented in security-audit.md and go-live.md; F1/F3 identify incorrect new audit instructions. The unchanged security-technical-guide.md still describes generic header presence checks and does not contradict the new oracle.
- Worktree clean after verification.

## Test-Change trailers

Read the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Below are every trailer in base..HEAD, with judgment against the cited contract:

1. `73a4ac795`: `.claude/hooks/tests/fixtures/csp-spine/stages.json` — stages 7-8 modes/provenance, and `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` — stage-8 format/live evidence. Supported by criteria 7/9 and plan D11-D12. These are fixture paths under the rule, even though they are metadata/docs.
2. `4e8effeb3`: `.claude/hooks/tests/validate-handoff-schema.test.ts` — two manifest rows change analytics_config_path to dist_root. Supported by plan D9 and the changed input declarations.
3. `4ecc7e34b`: `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json` — handwritten capture replaced by live capture. Supported by criterion 7. Saved raw responses support the contents. F4 limits the claim of full cleanup proof.
4. `4baa36229`: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — served-CSP cases. Existing fixtures also gain identity files/fetch wiring and assertions. These adaptations preserve earlier test outcomes under criterion 5's new go-live contract. No regression assertion was removed.
5. `a6675d8da`: `.claude/hooks/tests/csp-spine.test.ts` — stages 7-8 replace todos. The existing stage-table assertion also changes to accept only real/recorded stages. Criteria 7/9 support that change, though the trailer's claim that no existing expectation changed is inaccurate. Functionally justified.
6. `18abe3989`: `.claude/hooks/tests/csp-effective-policy.test.ts` — inline-script chain expectation gains script-src-elem. Supported by CSP3's script-element rule and plan D4. F2/F3 concern other still-incorrect chains.

The empty final trailer commit supplies metadata citations after earlier fixture edits. Review judges the final changed expectations by their cited outcomes, not the trailer wording alone.

## Operator actions

None established by this review. F4 records A's attempted operation, identity and error. Its cause needs investigation before declaring an operator-only credential/permission requirement. There are doable code Fixes, so this review does not stop the leaf as failed.

## Phase result

`akrogon phase csp-effective-policy-check check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-08 check.repair

Repair start: `73a4ac795e6138724abd7059f09f3f05e95f9f00`. Code head: `e0e632001`.
Read both initial reviews. A had no Fixes. B's F1-F4 remain the repair scope. No plan/design files were edited. No live resource was created or mutated.

### Repairs and evidence

- F2 repaired: test commit `3a0732a56`, fix commit `f034a59f5`. Added two CLI boundary cases. Before the fix, `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts -t 'style-src-elem'` exited 1 with 0 pass/2 fail. Restrictive style-src-elem expected exit 1 but received 0. Independently governed element/attribute expected one finding but received two. After the fix, the same command exited 0 with 2 pass/0 fail. The collector retains distinct style-element and attribute kinds, and evaluates each through the correct chain.
- F3 repaired: test commit `ebfdb629f`, fix commit `413483a2d`. `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts -t 'child-src blocks'` initially exited 1 with 0 pass/1 fail: expected blocked exit 1, received clean exit 0. After the fix, the regression and chain check (`-t 'child-src blocks|directiveChain'`) exited 0 with 2 pass/0 fail. Iframe fallback now includes child-src. Corrected the old shortened-chain expectation with the CSP3 section 6.8.3/live fixture source cited in the Test-Change trailer. Audit instructions describe the same chain.
- F1 documentation portion repaired in `e0e632001`. Before: audit instructions said to resolve dist_root "else from .build-published.json built_root". After: they require the exact supplied dist_root, report a missing-input error, and prohibit discovering another directory or rebuilding. The missing-build finding now refers to the required input. F1's CLI identity validation remains open below.

### Handed to A

- F1 remaining behavior: the planned empty/non-published-build validation unit is missing. Reuse `dev-build-astro/scripts/lib/dist-dir.js` `assertDistRoot(projectPath, distRoot)`, which compares the supplied build's `.build-origin.json` against the project's `.build-published.json`. The planned CLI interface accepts only dist-root/base-url and has no project-root input. A must settle the required source-project input and update the plan/interface/callers before implementing this validation. Guessing that the project is the dist parent would violate custom/outside-project output roots. A should add the named empty/unpublished/wrong-build failing tests first, then implement the check. The doc fallback is already removed.
- F4: required live account Worker list absence read remains unmet. This is a required live-run repair, which the check-issue skill assigns to A. Restore authenticated enumeration under G2, capture absence of the previously deleted proof Worker (or of a fresh proof fixture after its cleanup), and keep the existing deployments and URL read-backs. The identity/authentication cause is still unresolved, so no operator-only action is established. Do not replace enumeration with a second mutation.

### Final verification

- `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts ./.claude/hooks/tests/csp-spine.test.ts ./integrations/tests/lens.test.ts`: exit 0, 133 pass/0 fail. Criteria 1-4, stage-8 replay for 7, and stage 7 for 9. Log: `implementation/check-repair/focused.log`.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t go_live`: exit 0, 29 pass/0 fail. Criterion 5 go-live proof.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 23 pass, contracts ok with existing backlink-portfolio warnings. Also ran the configured test_changed command with AKROGON_BASE set to the reviewed base and its required-variable assertion: exit 0. These cover configured parity, contracts, test and test_changed.
- `bun run hooks:selftest`: exit 0, 2468 pass, 0 fail across 167 files, 104.67 seconds. Log: `implementation/check-repair/selftest.log`. Stages 7-8 execute in this full run, proving criterion 9 and the replay portions of 1/7 after repair.
- Criterion 5 audit proof: oracle remains replaced; F1 fallback removed; F3 chain corrected. CLI identity half remains handed to A. Criteria 6-7 prior raw live captures/provenance remain present, stage-8 replay passes after these evaluator repairs. No new live run was performed, because that verification belongs with F4's required live repair.
- Criterion 8: deployments not-found, re-delete not-found and public 404 evidence remain present, but required account enumeration remains missing. Explicitly not complete.
- N1 remains deferred at the same evidence level. No unrelated Nits or cleanup were implemented. No merge_checks ran.

Repair disposition: F2/F3 complete, F1 partially repaired and handed to A, F4 handed to A. Destination is check.fix, not merge.

Saved proof logs in the authoritative leaf and deleted their temporary copies. Final code worktree is clean. `akrogon phase csp-effective-policy-check check.fix --slot B` returned `moved check.fix`.

## 2026-10-08 re-check after check.fix round 1

Prior reviewed head: `73a4ac795e6138724abd7059f09f3f05e95f9f00`.
B's already-verified repair head: `e0e6320017af9f9c3aacb3fb7ae486f214db9118`.
Current reviewed head: `d9bd887699a6cb3be3414669dac37689ceffbd07`.
Verdict: fix, because operator action O1 gates criterion 8. No new code Fix introduced by A's repair was found.

Rechecked only the repair changes: B's F2/F3/doc repairs already have their proof above; A's additional diff is `e0e632001..d9bd88769`. Read the new plan implementation notes, report check.fix entry and secret-free enumeration diagnosis artifact. No credential file was opened, printed or edited by B, and B made no live call or mutation.

### Earlier findings

- F1 closed: the CLI now requires an explicit project-root alongside dist-root and reuses assertDistRoot to compare the supplied build record with the project's published identity. Named empty/missing/non-directory/unpublished/different-build errors exit 2. Built and served inventory callers were migrated, and the audit invocation includes the new flag. The source-project root is not guessed. Five new boundary cases and the migrated prior cases pass.
- F2/F3 remain closed: their regressions pass with the migrated project fixtures. No evaluator change occurred after B's repair.
- F4 remains open, now operator-only: A's repair report explicitly says account enumeration is NOT repaired. The proof script still performs the re-delete substitution. Criterion 8 and G2 absence_check still lack an account Worker list read-back. O1 below must be resolved before this required proof can proceed. No operator-only item is assigned as a code Fix to the repair seat.
- B's N1 remains deferred. Re-check did not reopen initial-diff concerns or implement unrelated Nits.

### Verification and trailers

- `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts ./.claude/hooks/tests/csp-spine.test.ts`: exit 0, 56 pass/0 fail, including identity rejection and F2/F3 boundary regressions.
- `bun run contracts:verify`: final serialized run exit 0, contracts ok with the existing backlink-portfolio warnings. My first scan ran concurrently with the fixture build/test and exited 1 with ENOENT on the generated fixture site's csp-policy.json. The fixture suite removes generated files in cleanup, so this invocation raced that cleanup. I waited for its terminal result before the successful serialized scan. This is a known verification scheduling error, not a leaf/base-defect claim. There is no unresolved red configured check.
- Reused A's final-head parity 23/23 and selftest 2473/2473 evidence from the check.fix report. No changes occurred after that proof. No need to repeat unchanged full suites.
- `d9bd88769` carries Test-Change trailers for csp-effective-policy.test.ts (new F1 cases and project fixture migration) and csp-spine.test.ts (project-root flag). Both are supported by F1 and the plan's refined identity interface. Prior pass/fail assertions were retained. The real Astro spine build passes through the established validator.
- No AREA.md changed in the repair. Updated audit invocation matches the new CLI flags and exit behavior. Worktree clean after verification.

### Operator actions

O1: On the operator machine, run `bunx wrangler@4.148.0 login` and complete browser OAuth, then run `bunx wrangler@4.148.0 whoami` and verify access to account `09568a6a845f2c11de5c8160ac5d83b8`, the account in readiness.yaml/design/G2. A's report and diagnosis instead name `d23d2c304cf37df5ba7c6c3bbff282d2` in their recovery instruction. That account is not the approved target; this review's instruction follows the authoritative grant and does not widen it.

Attempted operation (A, per implementation/live-worker-proof/enumeration-diagnosis.log): manual OAuth refresh exchange around 07:13 UTC and verification around 07:22 UTC on 2026-10-08. Identity: the operator's stored wrangler OAuth login. Observed errors: access calls fail with code 9109 Invalid access token; refresh fails HTTP 400 invalid_grant, including the retry. A reports its refresh exchange rotated the shared login server-side and discarded the replacement credentials, exceeding G2. B did not repeat that operation. Owner: operator. Exact next step: complete login above, verify the granted account, then resume the required authenticated account-list absence proof under G2. A reports no Worker deployed or mutated in this repair attempt.

O1 gates criterion 8, so verdict remains fix. There are no remaining doable code Fixes in this re-check. Per the skill's operator-only rule, the next repair seat must make its failed stop naming O1 first, not launch another code-repair cycle or merge while the credential/proof blocker remains.

`akrogon phase csp-effective-policy-check check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-08 check.repair operator-only stop

Head unchanged: `d9bd887699a6cb3be3414669dac37689ceffbd07`. Read the latest re-check and implementation report. F1-F3 are closed. F4/O1 remain open, with no recovery or account-enumeration evidence added. Worktree clean. No code edits, commits, test reruns, credential access or live mutations performed in this pass.

Operator action remains: run `bunx wrangler@4.148.0 login`, complete browser OAuth, then `bunx wrangler@4.148.0 whoami` and verify granted account `09568a6a845f2c11de5c8160ac5d83b8`. The attempted operation, identity, errors and owner are recorded in the preceding Operator actions section. After recovery, the required account Worker list absence proof remains to be completed.

The skill requires an immediate failed stop when only operator actions remain. `akrogon phase csp-effective-policy-check failed --reason "Run bunx wrangler@4.148.0 login and verify whoami grants account 09568a6a845f2c11de5c8160ac5d83b8; O1 blocks F4 account-list absence proof; see review-B.md" --slot B` returned `moved failed`.
