# Slot B review

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `7f223c53515b5c6fa9a3f1530c0864e7220264e1`.
Reviewed head: `951f730cc8fc69126b469b740068cf9cdc1fc9fa`.

## F1 — Declaration content can trigger the default retry

**Fix.** `.claude/skills/_shared/scripts/recording-replay.ts:129` includes the case name and both argv arrays in a plain Error message. `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts:57` treats any message containing `ambiguous` as a selection ambiguity. A distinct prefix does not establish the distinct error identity required by design correction E.

Criterion 1 explicitly requires the declaration refusal to propagate through the Workers wrapper with `select.default` set. Reproduced that exact scenario using the existing criterion-1 scratch pair, changing only the drifted declaration's placeholder from `{extra}` to `{ambiguous}`. Declared argv is `["whoami","--json","{ambiguous}"]`, recorded argv is `["whoami","--json"]`, input argv is `["whoami","--json","phantom"]`, and `select.default` is `default-ok`, whose valid declaration is `["kv","namespace","create","{ns}"]`.

The direct reader throws `recording-declaration-mismatch` naming the drifted case and both argv arrays. The wrapper catches that refusal, retries `default-ok`, and replaces it with `recording-missing: case default-ok does not match argv against its declared pattern`. The required diagnostic is lost and the wrong case is attempted. This reproduction does not claim a successful replay of the default. It proves the propagation outcome in criterion 1 is broken. The input is a permitted declaration slot at the real `cases.json` boundary, and the finding blocks on the explicitly named criterion, rather than assuming a current committed declaration has drifted.

Evidence, run on the reviewed head:

`check review-B-refusal-identity: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-review-B-refusal-identity-1795003448981-346459.log`

Read back with `akrogon log`. Short excerpt:

```text
direct: recording-declaration-mismatch: case drifted declares argv=["whoami","--json","{ambiguous}"] but its recording holds argv=["whoami","--json"]
wrapped: recording-missing: case default-ok does not match argv against its declared pattern
scratch removed: true
```

Use error identity or a discriminator that cannot match case/argv content to keep declaration refusals outside the ambiguity retry. Add a fail-first reproduction at the wrapper boundary. Design explicitly permits changing the wrapper when its retry must test identity. The report's and plan D1's claim that this error cannot contain `ambiguous` is contradicted by the logged dynamic argv above. No code or test was changed during this review.

## Verification audit

- Read the brief, design, plan, report, standing design and lifecycle references. Reviewed the entire five-file diff and callers, including both Workers and Pages dispatchers. No AREA.md changed. Opened the three recordings READMEs and the reference index. Their selection and capture instructions remain accurate. The reader header describes the new failure mode, but its no-retry claim needs F1 resolved.
- Criterion-1 fail-first logs `check-crit1-recording-1795002870371-4150525.log` and `check-crit1-wrapper-1795002872728-4151300.log` show missing refusal behavior at the test-only head. Green logs `check-crit1-recording-1795002942983-26468.log` (10 pass) and `check-crit1-wrapper-1795002945392-30384.log` (9 pass) follow the product change. Neither test nor its inputs changed afterward. Existing expectations were not removed or weakened. The wrapper proof misses F1.
- Criterion 2: read back `check-rec-replay-1795002960617-52603.log` (17 pass), `check-workers-deploy-1795003169165-56214.log` (624 pass), and the Pages run and retry logs. The original Pages run ended with its runner summary: 228 pass, one test timed out at 5000 ms and its child returned 143. The same suite retry, `check-pages-deploy-retry-1795003286244-176629.log`, ran 229 tests green. Agree with the report's **inconsistent** disposition: no changed Pages code, runner, fixture or declaration, and the new refusal is inactive on committed undrifted declarations. This is not recorded as consistently passing.
- Static check `check-drift-scan-1795003291573-230710.log` reads all three committed declaration roots with the exported, unchanged `patternMatches` and reports `drift=0`. No permanent scanner was added. Read back the configured cheap-check log `check-cheap-1795003326843-234114.log`; the implementation report records a green `akrogon verify` on the reviewed head. No full check rerun was needed for this unchanged head and existing evidence. The new diagnostic run is red for F1 in the leaf's own behavior, so unrelated-red retry/known-red treatment does not apply.
- Proof invocation audit: the criterion-1 commands use `./` so Bun executes the named files and use the repository's existing `--timeout=30000` convention. The plan notes the initial path-resolution/dependency problems and correction. The same files/cases ran, and the fail-first logs demonstrate the intended failure. No planned suite, runner setting or case was skipped, filtered or disabled by this diff.
- Criterion 3: the diff removes exactly the target lesson line and appends the Applied line naming `fecbd0431b`. The reader refuses the selected drifted declaration before reading replay streams or writing files. The accepted broadened-literal limitation remains. Merge must preserve the removal across `merge=union`.
- No grants, covered operations, paid launches or live launches. The only review proof was offline and its scratch directory was removed in `finally`, with absence printed in the kept log. No abandoned capture lacking a final check line. Worktree remains clean.

## Test-Change trailers

Reviewed against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Both changed existing test files match its basename/path rules. Commit `20087a954b4d8671e79fd575dbefe3fc1c335c17` contains:

```text
Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts new scratch-pin drift-refusal case plus good-case still-replays for brief criterion 1
Test-Change: .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts new scratch-pin select.default propagation case for brief criterion 1
```

Both sources are valid: brief criterion 1 requires these behaviors, and the changes add cases without altering existing assertions. No other commit in base..HEAD changes a file matched by the test-file rule.

## Nits and operator actions

None.

## 2026-11-18 — check.repair

Repair base: `951f730cc8fc69126b469b740068cf9cdc1fc9fa`. Repaired head: `40e55de5ef642ed9e26f2874f33e31e7157baa67`.

F1 repaired in two commits:

- `9357c0e28d51b48de9412d0a26fbc4e112c7b01e`: fail-first reproduction. Parameterized the existing wrapper refusal test over its original `extra` slot and the failing `ambiguous` slot, preserving every existing assertion. The added variant failed with `recording-missing` before the product fix. `Test-Change:` cites F1 and criterion 1.
- `40e55de5ef642ed9e26f2874f33e31e7157baa67`: the reader throws `RecordingDeclarationMismatchError`, and the Workers wrapper rethrows that identity before inspecting ambiguity text. The existing message, named/inferred selection and genuine ambiguity/default behavior remain intact. The wrapper is under `test/`, so its commit also carries a `Test-Change:` trailer citing F1.

The initial implementation compared only the fixed tag with `ambiguous`, overlooking the dynamic case and argv values in the full message. The repair makes all declaration-refusal paths share one error identity, so case names and either argv array cannot affect the retry decision. Searched `.claude/**/*.ts` for ambiguity-substring catches: the Workers wrapper is the only replay catch using that test. The Pages dispatcher propagates the reader's error. No additional instance needs repair.

Added one dated implementation note to plan.md, citing design correction E, before changing the code. No locked design, existing expectation, proof command, recording, grant or live action changed. No Fix was handed to A. No operator action or reusable Nit remains.

### Fail-first evidence

Both logs were read back with `akrogon log`:

- `check repair-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-F1-red-1795003581663-395476.log` — original variant passes, added `ambiguous` variant fails with the wrong `recording-missing` refusal. Product tree is the rejected head; only the reproduction test had changed.
- `check repair-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-F1-green-1795003595284-398589.log` — same command and test, 10 pass after the fix. No test/helper/input changed between red and green.

Both use `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts`. The configured setup ran under the install flock first. Runtime fixture files lived inside run-check's temporary root, and the fail-first root was confirmed absent after completion.

### Current proofs

Re-ran the planned proofs affected by the changed shared reader or Workers wrapper. No fresh external capture is needed: neither a provider/model input nor committed recording changed. The original planned recording test was authored by A and is unchanged in this repair.

- `check repair-crit1-recording: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-crit1-recording-1795003615421-410431.log` — unchanged planned criterion-1 recording proof, 10 pass on repaired head.
- `check repair-recording-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-recording-suite-1795003615671-410426.log` — `bun run test:recording-replay`, 17 pass.
- `check repair-pages-deploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-pages-deploy-1795003650711-410393.log` — `bun run test:cf-pages-deploy`, 229 pass on the first repair run.
- `check repair-drift-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-drift-scan-1795003630124-424588.log` — exact planned static scan, `drift=0`.

These completed proof logs were read back with `akrogon log`. Criterion 3's unchanged lesson-retirement diff remains valid. No paid/live launch, grant use, abandoned capture or leftover review helper.

Required checks: `akrogon verify` ran on committed head `40e55de5ef642ed9e26f2874f33e31e7157baa67` and printed `verify leaf 40e55de5ef642ed9e26f2874f33e31e7157baa67: green`. Its configured cheap log is `implementation/check-cheap-1795003672881-434677.log`, read back with `akrogon log`. No merge_checks command was run. The repair diff passes `git diff --check`, and the worktree is clean.

- `check repair-workers-deploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/declared-argv-refusal/declared-argv-refusal/implementation/check-repair-workers-deploy-1795003827345-410333.log` — `bun run test:cf-workers-deploy`, 625 pass on repaired head, including A's original wrapper propagation assertions and the F1 reproduction. Read back with `akrogon log`.

Repair result: **ready**. F1 is resolved, all affected planned proofs and configured checks pass on the committed repair. There are no handed-to-A items, open operator actions or held Nits. All three temporary check terminals created by this pass exited successfully and were removed. Requesting merge.
