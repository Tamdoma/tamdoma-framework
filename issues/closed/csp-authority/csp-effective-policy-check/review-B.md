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

## 2026-10-08 resumed check.repair, 13:15 UTC

Head remains `d9bd887699a6cb3be3414669dac37689ceffbd07`; worktree clean. Checked the current phase and latest reports before assuming the earlier credential incident remained active.

### Operator actions

O1 resolved: `bunx wrangler@4.148.0 whoami` completed with exit 0 and confirmed an OAuth login for approved account `09568a6a845f2c11de5c8160ac5d83b8`. This supersedes the earlier invalid-login blocker. Wrangler consumed the login itself. B did not open the credential file, exchange refresh credentials manually, or run login. Consulted Cloudflare's general command documentation and the Wrangler skill for the standard identity check.

F1-F3 remain closed with prior final-head verification. No new code changes or tests were needed. F4 remains unproven: the code still substitutes re-delete for account enumeration, and no new account-list absence capture exists. There is no established operator-only blocker after the successful identity check.

### Handed to A

- F4: perform the required authenticated account Worker list absence read under G2, restore that read in the live proof script, and save its evidence. The check-issue skill excludes required live runs from B's repair scope. Use the recovered identity and approved account above. Preserve deployments not-found and public 404 evidence, and do not mutate or probe a Worker outside G2's proof-name bounds. If a new permission blocker is actually observed, record its operation, identity, response and exact operator action rather than treating the old revoked-login diagnosis as current.

No Worker created or mutated by B. No code edits or commits. Existing final-head proof remains applicable; no merge_checks run. `akrogon phase csp-effective-policy-check check.fix --slot B` returned `moved check.fix`.

## 2026-10-08 re-check after check.fix round 2

Reviewed head remains `d9bd887699a6cb3be3414669dac37689ceffbd07`. `git diff d9bd88769..HEAD` is empty and the worktree is clean. Read A's round-2 report and appended enumeration diagnosis. F1-F3 remain closed. F4 is still open. Verdict: fix because required account-list absence evidence is still missing.

No test reruns or live probes: neither code nor the recording changed since the already-verified head. No new trailers or AREA.md changes exist. B made no credential reads, refresh exchanges, external calls or mutations in this review.

A reports fresh OAuth direct REST probes return 403/code 10000 while Wrangler-native controls authenticate. Its claim that an unobservable transport gate is the cause is an inference, not an established platform fact. The supported conclusion is narrower: A's attempted enumeration methods have not produced the required authenticated list. O1 remains resolved; another re-login is not requested.

### Operator actions

O2 remains open, with these corrections to A's proposal:

- Exact operator action: if choosing the API-token route, create a short-lived custom token in Cloudflare Profile > API Tokens with Account / Workers Scripts / Read restricted to approved account `09568a6a845f2c11de5c8160ac5d83b8`. Explicitly authorize its one bounded account-list read, then revoke it after the read. A's proposed account `d23d2c304cf37df5ba7c6c3bbff282d2` is not the G2 target. Do not create a token for that other account or use a new credential without operator authorization.
- Required result: an authenticated successful GET of `/accounts/09568a6a845f2c11de5c8160ac5d83b8/workers/scripts`, with the complete enumeration and the deleted proof Worker `tamdoma-csp-proof-20261008-497b` absent. Validate HTTP success, API success=true, list shape and pagination before recording absence. Save only sanitized proof, never the token.
- Reject A's proposed curl/Python one-liner as proof: curl lacks HTTP failure handling, and the parser defaults a missing result to an empty list without checking API success. A local probe using `{"success":false,"errors":[{"code":10000,"message":"Authentication error"}]}` printed `count=0 proof_absent=True`. With result=null it raises TypeError. Thus its success-shaped output does not establish an authenticated enumeration. This is a defect in the proposed operator proof action, corrected here rather than assigned as a repository code Fix.
- Attempted operation/identity/error: A's round-2 direct account Worker GETs under the recovered operator Wrangler OAuth identity returned 403/code 10000; Wrangler-native read controls worked. Evidence: implementation/live-worker-proof/enumeration-diagnosis.log round 2. Owner: operator for issuing/authorizing an alternative credential. After authorization, the required proof owner must use the corrected target and validate the response. B did not repeat the failed probes.

O3 is an alternative only if it supplies evidence of a real authenticated account-list read: the operator opens Workers & Pages for account `09568a6a845f2c11de5c8160ac5d83b8` and captures the account identity and complete relevant Worker listing showing the proof name absent. An unsupported pasted count or absence statement alone does not establish this read-back. This alternative changes neither the target nor criterion 8. No new credential is required for the operator's own dashboard read. If the operator supplies such evidence, review its account, filtering/pagination and proof-name coverage before closing F4.

O2 and O3 are alternative ways to provide the missing account-list proof, not two mandatory tasks. Neither has been performed or authorized in this turn. F4 gates criterion 8, so merge remains held. No doable code Fix remains. The repair seat must follow the operator-only failed-stop rule while these actions are open.

`akrogon phase csp-effective-policy-check check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-08 check.repair operator-only stop after round 2

Head unchanged: `d9bd887699a6cb3be3414669dac37689ceffbd07`. Latest review/report contain no new enumeration proof or alternate-credential authorization. F1-F3 remain closed. O1 remains resolved. F4 is blocked on O2 or O3, the alternative operator actions above. Their attempted operation, identity, observed 403/code 10000, owner and corrected account are recorded there.

Exact next operator action: open Cloudflare Workers & Pages for account `09568a6a845f2c11de5c8160ac5d83b8` and capture an authenticated account listing showing `tamdoma-csp-proof-20261008-497b` absent, with account identity and relevant filtering/pagination visible (O3). Alternatively, explicitly authorize the bounded read-only API-token route described in O2. No other account or credential is authorized.

No doable code Fix remains. No code changes, commits, test reruns, secret-file access or live probes performed. Worktree clean. The skill requires a failed stop while these operator actions remain open. `akrogon phase csp-effective-policy-check failed --reason "Capture an authenticated Workers list for account 09568a6a845f2c11de5c8160ac5d83b8 showing tamdoma-csp-proof-20261008-497b absent (O3), or authorize the bounded read-only token route (O2); F4 blocks criterion 8; see review-B.md" --slot B` returned `moved failed`.


## 2026-10-08 resumed check.repair closure

Reviewed head remains `d9bd887699a6cb3be3414669dac37689ceffbd07`. Worktree clean. No code changes or new commits in this pass. F1 is closed by A's `d9bd88769`; F2 by `3a0732a56`/`f034a59f5`; F3 by `ebfdb629f`/`413483a2d`; F1 documentation by `e0e632001`. Their earlier fail-before/pass-after and re-check evidence above still applies.

F4 is now closed by the operator's O3 evidence captured at 2026-10-08T13:59:55.029Z. Reviewed `implementation/live-worker-proof/operator-o3.md`, `operator-o3-enumeration.json` and the dashboard screenshot. The authenticated dashboard session read GET /accounts/09568a6a845f2c11de5c8160ac5d83b8/workers/scripts with HTTP 200, success=true, errors=[], and the reported unpaginated result contains 32 unique Worker names. Locally verified the approved account, response success and exact proof-name absence. `tamdoma-csp-proof-20261008-497b` is absent. The same-account dashboard search supports the read. The dashboard's 48 Workers-plus-Pages projects is a different population from the 32 scripts. No new token was created or stored. O3 is complete, O2's alternative token route is unnecessary, and O1 remains resolved. No operator action or Handed to A item remains.

The earlier re-delete response is not accepted as enumeration. Criterion 8 is instead established by the original delete/run evidence, authenticated deployments not-found (code 10007), public URL HTTP 404, and this subsequent authenticated account-list absence read. The automated live proof script's substitution remains unchanged; this closure accepts the supplied actual cleanup read-back, not a claim that the script performs it.

### Done-criterion proof

1. Criterion 1: full selftest executes the real built fixture's stage 7, green.
2. Criterion 2: effective-policy suite in selftest proves the production Lens-origin rejection with origin and directive.
3. Criterion 3: same suite proves restrictive specific directives, independent style element/attribute governance, child-src fallback and multi-policy intersection.
4. Criterion 4: effective-policy overlay assertions and `integrations/tests/lens.test.ts` pass, preserving production-versus-review policy behavior.
5. Criterion 5: earlier docs re-check still applies at unchanged HEAD. Audit invocation requires published dist-root and explicit project-root. Contracts verify passes, and 29 go_live tests pass.
6. Criterion 6: prior actual live `/`, `/index.html` and `/dyn` raw captures carry the compiled production CSP. No emitter or Worker header-path change occurred since that capture. Stage-8 replay passes.
7. Criterion 7: unchanged live capture retains source/date/command, status and headers; selftest passes stage-8 provenance/replay assertions.
8. Criterion 8: all three absence reads now exist as detailed above. No proof Worker remains in the approved account list. No retained resource is claimed.
9. Criterion 9: stages 7-8 execute in the full selftest, with no stand-ins or todos.

### Checks

All commands completed with exit 0. Logs under `implementation/check-repair/`:

- `bun run hooks:selftest`: 2473 pass, 0 fail, 167 files, 251.27 seconds (`closure-selftest.log`).
- `bun run hooks:parity`: 23 pass, 0 fail (`closure-parity.log`).
- `bun run contracts:verify`: contracts ok with previously recorded backlink-portfolio warnings (`closure-contracts.log`).
- Configured test `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 23 pass and contracts ok (`closure-test-contracts.log` records the contracts portion; parity terminal result retained in the tool result).
- Configured test_changed with `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c` and its required-variable assertion: exit 0 (`closure-test-changed.log`).
- Lens integration: 82 pass, 0 fail (`closure-lens.log`).
- Go-live focused proof: 29 pass, 0 fail (`closure-go-live.log`).

N1 remains deferred with the original missing real-build trace. Recorded its reusable CSS collection/context mechanism in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-08-csp-css-request-context.md`, left for the operator to commit. No Nit implementation or unrelated cleanup. No merge_checks, secret-file access, external probes or live mutations by B in this pass. All Fixes are closed. Ready to move to merge with N1 deferred.

`akrogon phase csp-effective-policy-check merge --slot B` returned `moved merge`.


## 2026-10-08 merge attempt d2b4608a-9eaa-4fdb-affd-5ebee3dfa371

Applied-stack base/rebase target: `41e7a1ce7cc01d944fa2140e161702a3141c4be1` (origin/main). Tested HEAD: `b06cf414538457a5754134e672bc1400c44cc408`, equal to the recorded top. Carried members: variant-count-and-briefs and deferred-gates-enable. No fetch, rebase, commits or code edits by B. Worktree was clean. AKROGON_BASE refreshed from config to the stack base. Each command ran its configured locked frozen install first; full commands, exit statuses and output are saved in `implementation/merge-d2b4608a/`.

Configured parity, contracts, test and test_changed completed with exit 0. Configured selftest completed with exit 1: 2778 pass, 11 todo, 7 fail across 190 files in 115.22 seconds. Merge verify did not run because this blocking check failed. No --check registration, push or completion broadcast performed.

The failing test file is `.claude/hooks/tests/phase-advance-replays.test.ts`. First error is ENOENT reading the fixture's `.spec/orchestrator/state.md` at line 1889 via readState line 390. The offer-bind refusal expected BLUEPRINT_BINDING_INVALID but received `enter-blueprint: refused: BLUEPRINT_UNAVAILABLE: could not read phases for blueprint "test-adv-offer"`. The unwritable-walk case expected WALK_RECEIPT_WRITE_FAILED but received the same unavailable-blueprint error. Four offer-walk/re-entry cases expected entry status 0 but received 1. These observations do not establish the cause or which stack member owns it. Full trace is in `implementation/merge-d2b4608a/selftest.log`.

Terminal failing output:

```text
7 tests failed:
(fail) effort: unverified fork evidence blocks progression at the completion itself [5124.04ms]
(fail) offer-bind: invalid project binding values refuse with state unchanged [16.79ms]
(fail) offer-walk: a real walk to completed leaves a receipt with every dispatch path [16.25ms]
(fail) offer-walk: an unwritable walks dir refuses entry with state and hook-state unchanged [15.41ms]
(fail) offer-walk: walking the same slug twice writes a second receipt and keeps the first [14.74ms]
(fail) offer-walk: re-entry clears the mockup selection while the route fields survive [15.09ms]
(fail) offer-walk: re-entry clears extension selection while offers re-resolve unchanged [15.16ms]

 2778 pass
 11 todo
 7 fail
 18536 expect() calls
Ran 2796 tests across 190 files. [115.22s]
error: script "hooks:selftest" exited with code 1
```

Per merge-issue Shared endings, route the red applied stack through check.fix under the current attempt. No ad hoc rerun or repair of the recorded top.

`akrogon phase csp-effective-policy-check check.fix --slot B --attempt d2b4608a-9eaa-4fdb-affd-5ebee3dfa371` returned `batch split, holder keeps 1 of 2 members`. The command retains the merge turn and dispatches a smaller stack under a fresh merge prompt. This pass ends without a check.fix phase move or push.


## 2026-10-08 solo merge attempt 2cfd7643-fb2e-459c-b12b-3af11f8bc95b

Prior reviewed head: `d9bd887699a6cb3be3414669dac37689ceffbd07`; old base: `0b980618412a2ebfcf487598b5076bba53050d0c`. Initial index contained 2169 paths of prior-stack residue: its tree exactly equaled `b06cf414538457a5754134e672bc1400c44cc408^{tree}` while HEAD had already returned to the saved holder head. The only unstaged difference was checksums.json generated by the preceding selftest. Saved tree identities and the checksum delta in `implementation/merge-2cfd7643/split-residue.txt` and `checksum-residue.patch`, then restored the verified residue to HEAD. No unrelated changes were found or committed. Committing that residue would incorrectly carry the excluded stack members into the solo leaf.

Fetched origin and rebased all 14 holder commits onto `origin/main` at `41e7a1ce7cc01d944fa2140e161702a3141c4be1` without conflict. Rebased/tested head: `137b343aacc445bb679378bf47a774c59f38fde5`. Refreshed AKROGON_BASE from config to `41e7a1ce7cc01d944fa2140e161702a3141c4be1`; worktree clean. Saved range-diff in `implementation/merge-2cfd7643/range-diff.txt`. No new commits by B. Required checks run sequentially with the configured locked frozen dependency install, followed by merge verify only if all checks pass. Commands, status files and logs are under `implementation/merge-2cfd7643/`.


### Solo merge verification result

All five configured checks completed with exit 0 (each with locked frozen install): parity, contracts, test, test_changed, selftest. Selftest: 2741 pass, 11 todo, 0 fail across 186 files in 110.64 seconds. The earlier applied-stack selftest failure did not recur on this solo run; no cause is inferred from that result.

Configured merge check `bun run framework:verify` completed with exit 1. Target/base remains `41e7a1ce7cc01d944fa2140e161702a3141c4be1`; tested head remains `137b343aacc445bb679378bf47a774c59f38fde5`. Blocking failures:

- Lint: two errors at `.claude/skills/_shared/libraries/csp/effective-policy.ts:350:36` and `:351:34`, `lint/suspicious/useIterableCallbackReturn`. The `[style]` and `style` forEach callbacks return push's value. After the completed merge check, ran `bun run lint --diagnostic-level=error --max-diagnostics=10` only to expose the two errors hidden by the full diagnostic limit. Exit 1, same two errors; no fixes applied. Complete output: `implementation/merge-2cfd7643/lint-errors.log`.
- Navigation: `test:mpa-navigation` exits 1 at the script-execution gate. Exact error: `SCRIPT_EXECUTION_ADAPTER_FAILED: navigate: daemon_start_failed: Error: Daemon failed to start — the daemon holds the session for reuse; no approval dialog exists on this path`. BrowserCoreError reports code daemon_start_failed and retryable=true. This is an observed browser-start failure, not evidence that operator permission is missing. Other listed navigation gates passed; negative phase was skipped because a main gate failed. Full error/context/trace paths are in `implementation/merge-2cfd7643/verify.log` around lines 8141-8208.

The framework run completed its remaining suites before returning, including 352 passing deploy tests and 145 passing render tests. Relevant terminal output:

```text
framework:verify:core | test:cf-workers-deploy       | (pass) prep copies all published header bytes over divergent source headers (emdash) [2.57ms]
framework:verify:core | test:cf-workers-deploy       | 
framework:verify:core | test:cf-workers-deploy       |  352 pass
framework:verify:core | test:cf-workers-deploy       |  0 fail
framework:verify:core | test:cf-workers-deploy       |  1924 expect() calls
framework:verify:core | test:cf-workers-deploy       | Ran 352 tests across 3 files. [432.05s]
framework:verify:core | test:cf-workers-deploy       | Done in 432.06s
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

The tests generated only checksums.json (three entries for this leaf's tests) and an untracked Python __pycache__. Preserved the checksum delta as `implementation/merge-2cfd7643/generated-checksums.patch`, restored that generated file to HEAD and deleted the test-generated cache before handoff. Worktree clean. No behavior changes or new commits by B, no push, no tested-head registration, no broadcast. The required red-check disposition is check.fix under this solo attempt. No base comparison is claimed.

`akrogon phase csp-effective-policy-check check.fix --slot B --attempt 2cfd7643-fb2e-459c-b12b-3af11f8bc95b` returned `moved check.fix`.


## 2026-10-08 re-check after solo merge repair

Prior reviewed/rebased head: `137b343aacc445bb679378bf47a774c59f38fde5`. Current head: `1f20e0c2e5a5649e5244cae1a9cd073e705145d4`. Reviewed only that repair diff and A's new report. One commit, one file: effective-policy.ts callbacks now discard push's return value with block bodies. Both selectors still invoke the same push with the same kind, URL and base. No behavior change or new defect found. No tests/assertions/recordings changed, so this repair adds no Test-Change trailers. No AREA.md or documented behavior changed.

B verification: configured locked frozen setup completed; `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts ./.claude/hooks/tests/csp-spine.test.ts` exit 0, 56 pass, 0 fail (`implementation/recheck-merge-fix.log`). `bun run lint --diagnostic-level=error --max-diagnostics=10` exit 0, clean (`implementation/recheck-merge-fix-lint.log`). The preceding solo merge log establishes lint fail-before; these results establish pass-after. Worktree clean. No commits or live probes by B.

Inspected A's full green framework run and copied its temporary log to authoritative `implementation/merge-fix-framework-verify.log` so the evidence survives temporary cleanup. It records fast lane Done in 185.99s, selftest 2741 pass/11 todo/0 fail, navigation Done in 41.68s and core Done in 470.01s, including 352 passing deploy tests. This resolves the current navigation check blocker through a successful complete run; contention/race explanations remain A's inference, not a proven cause. A's recommendation to rerun standalone first is not a replacement for the skill's applicable base-comparison rule if a future review check is red without a diff cause. No red check is outstanding in this re-check, and no base comparison is claimed.

F1-F4 remain closed, including the previously accepted authenticated O3 cleanup evidence. N1 remains deferred at its original source-evidence level and already has its registered lesson/history entry. No operator action or handoff remains. Verdict: nits. Request merge. Merge performs its own required check pass; B did not repeat merge_checks during this review.

`akrogon phase csp-effective-policy-check merge --slot B --verdict nits` returned `moved merge`.


## 2026-10-09 applied merge attempt 09c8de0c-a0a8-463f-9d11-4c622e94f0e2

Stack base/rebase target: `5b7da1ff561b3691e0b4eab6a6c612d030741742` (recorded origin/main). Tested HEAD `1a4c3df98a3f7f1465664fc4f4994e236b240d63` equals the recorded top. Members: residue-triage, pitch-writing-brief, hero-role-fields. Worktree clean initially; B made no commits, fetch, rebase, edits or live probes. AKROGON_BASE refreshed from config to the recorded base. Every configured command ran its locked frozen install. Full commands/logs/statuses are under `implementation/merge-09c8de0c/`.

Configured parity, contracts, test, test_changed and selftest all exit 0. Selftest: 2924 pass, 6 todo, 0 fail across 199 files in 159.11 seconds. Configured merge verify completes with exit 1. Fast lane lint has one error; core finishes successfully in 431.39 seconds, including navigation, 352 deploy tests, and CSP spine. No tested-head registration, push, completion or broadcast.

The normal lint diagnostic limit hid the error, so after the full run completed B ran `bun run lint --diagnostic-level=error --max-diagnostics=10` to expose it, exit 1, no fixes. `implementation/merge-09c8de0c/lint-errors.log` names `.claude/skills/test-audit-satellite-network/test/transient-fs.ts:43:7`, `lint/suspicious/noImplicitAnyLet`: `let entries;` implicitly has any type. This records the failed configured check without attributing its cause to a stack member or claiming a base comparison.

Failing diagnostic:

```text
$ biome lint . "--diagnostic-level=error" "--max-diagnostics=10"
.claude/skills/test-audit-satellite-network/test/transient-fs.ts:43:7 lint/suspicious/noImplicitAnyLet ━━━━━━━━━━

  × This variable implicitly has the any type.
  
    41 │ export function walkFiles(root: string): string[] {
    42 │   const out: string[] = [];
  > 43 │   let entries;
       │       ^^^^^^^
    44 │   try {
    45 │     entries = readdirSync(root, { withFileTypes: true });
  
  i Variable declarations without type annotation and initialization implicitly have the any type. Declare a type or initialize the variable with some value.
  

Checked 1307 files in 965ms. No fixes applied.
Found 1 error.
lint ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  × Some errors were emitted while running checks.
  

error: script "lint" exited with code 1
```

Terminal merge result:

```text
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | Ran 29 tests across 2 files. [20.34s]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | Done in 20.35s
framework:verify:core | framework:verify:rest-a      | Done in 431.38s
framework:verify:core | Done in 431.39s
error: script "framework:verify" exited with code 1
```

Deleted only the test-generated Python __pycache__; no tracked output changed. Worktree clean before disposition. Per merge-issue Shared endings, route the red stack through check.fix with this attempt and end the pass on its actual batch/phase result.

`akrogon phase csp-effective-policy-check check.fix --slot B --attempt 09c8de0c-a0a8-463f-9d11-4c622e94f0e2` returned `batch split, holder keeps 1 of 3 members`. The merge turn remains held for the smaller stack under its fresh prompt. No check.fix phase move or push occurred in this pass.


## 2026-10-09 solo merge attempt 73d09eb3-2ebf-4aac-92c4-023b2c37192d

Prior head: `1f20e0c2e5a5649e5244cae1a9cd073e705145d4`, old base `41e7a1ce7cc01d944fa2140e161702a3141c4be1`. Initial tracked tree/index clean; only untracked generated hero-small-h1 test-results, site/dist and site/.astro survived the previous excluded-member check. Deleted those generated directories, leaving no scoped changes to commit. Fetched origin and rebased all 15 holder commits without conflict onto `5b7da1ff561b3691e0b4eab6a6c612d030741742`. New head: `549d758279771d0701095237900a4ba0c76896d2`. Refreshed AKROGON_BASE to that target; worktree clean. Range-diff saved in `implementation/merge-73d09eb3/range-diff.txt`.

The preceding stack's lint error file transient-fs.ts is absent in this solo tree and origin/main, so no default-branch repair was warranted. An initial diagnostic pointed at the absent file and exited 1 with no files processed; this is not a failing configured check. No code edits or commits by B. Sequential configured checks and merge verify run with locked frozen installs; commands/logs/statuses saved under `implementation/merge-73d09eb3/`.


### Solo merge 73d09eb3 verification green

All five configured checks and the configured framework merge check complete with exit 0 on `549d758279771d0701095237900a4ba0c76896d2`, target `5b7da1ff561b3691e0b4eab6a6c612d030741742`. Full commands, logs and terminal statuses remain under `implementation/merge-73d09eb3/`. Selftest: 2835 pass, 9 todo, 0 fail, 194 files, 161.08 seconds. Framework fast lane Done in 175.46s; navigation Done in 24.92s; integration group rest-b Done in 221.45s; core Done in 430.34s, including 352 passing deploy tests. No check failure remains. Deleted only the generated Python __pycache__; no tracked outputs changed and worktree clean. No new commits or live resources by B. Completion owner context already gathered: csp-authority's two leaf briefs (contribution compiler and effective policy check). Register the tested head under this solo attempt, then let akrogon push it.

`merged --check --attempt 73d09eb3-2ebf-4aac-92c4-023b2c37192d` returned `ok`. The subsequent `merged` call exited 0 with `moved merged` and `issue complete csp-authority`. Tested/pushed head: `549d758279771d0701095237900a4ba0c76896d2`. Completion owner moved to issues/closed/csp-authority.
