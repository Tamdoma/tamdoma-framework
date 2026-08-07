# Position

The planning decisions D1 through D10 describe the right repair and I do not want to reopen any of them. This position is about executability: I ran the plan's own verification commands against the live tree before writing it, and four checklist items cannot be satisfied as written. Three are precision defects that implementation can correct inside the existing decisions. One — D8 — is a scope discovery that the implementation synthesis has to price honestly, because the planning brief's own acceptance criterion depends on it.

## E1 — D8 is not a one-line change; it is a 24-error type-debt payment

W6 says to add `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to the `test:migrate-deploy-workers:typecheck` file list and verifies it with "exits zero", and W6's second item verifies "`git --no-pager diff -- package.json` shows one changed line". Those two verifications are mutually unsatisfiable today.

Measured in this pass. The existing command passes clean at HEAD (`package.json:89`). Re-running the identical compiler flags with `deploy-core.ts` appended produces **24 errors across 4 files**:

| File | Errors |
| --- | --- |
| `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` | 15 |
| `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` | 6 |
| `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` | 2 |
| `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` | 1 |

Dropping `--strict` does not rescue it (20 errors remain), so no flag relaxation buys the outcome.

The dominant cause is one declaration, not fifteen independent defects. `halt` is written as `export const halt = (...): never => {...}` at `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:72`. TypeScript only applies never-returning control-flow narrowing when the *variable* carries an explicit function-type annotation; a return-type annotation on the arrow is not enough. Every `if (bad) halt(...); return value;` in this skill therefore reads to `tsc` as a fall-through, which is why the errors cluster as "used before being assigned", "possibly undefined", "lacks ending return statement", and failed handoff-discriminant narrowing.

I verified the fix experimentally in this pass and reverted it: moving the signature onto the declaration (`export const halt: (code: HaltCode, message: string, phase: string, context?: Record<string, string | number | boolean | null>) => never = (...) => {...}`) collapses the count from **24 to 7**, and drops `repo-provision.ts` out of the failure set entirely. The 7 residual errors are three small mechanical classes:

- `deploy-core.ts:107,113,119,125` — the four `require*Handoff` functions return the union `Handoff` where a narrowed member is declared; the discriminant check calls `halt` but does not narrow the value.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts:12` — a `string | undefined` passed where `string` is required.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts:152,155` — `.value` read on an unnarrowed `GithubRequestResult<...>` union.

So D8 is real, achievable, and bounded — but it costs one annotation in `halt-codes.ts`, four narrowing repairs in `deploy-core.ts`, one in `env-resolver.ts`, and one union narrowing in `github-rest.ts`, all inside the skill folder, plus the one `package.json` line. It is not the zero-risk footnote the planning synthesis priced it as, and it cannot be discovered late: nothing else in the plan produces a green `test:migrate-deploy-workers:typecheck`.

The alternative is to drop D8, which directly fails the planning brief's acceptance criterion "The corrected review type is covered by a type-check command that runs in this repository" and reduces D1's typed requirement to documentation — precisely the failure mode the synthesis flagged as T8. I do not recommend that; I recommend paying the 7-error debt and recording the enlarged surface list honestly.

## E2 — D2's cross-source `main` check compares two different path forms

D2 requires `main` to equal the kit-verified wrapper path, and W3 verifies the assertion "receives the same wrapper-path value passed to `assertReviewWrapperMatchesKit`". Those two values are not comparable by equality.

`assertReviewWrapperMatchesKit` is called with `reviewWrapperPath(handoff.inputs.project_root, config)`, an absolute native path built by `path.join` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:203`, called at `:954`). The rendered `main` is `config.review.wrapper_path` (`:321`), which `runReviewDeploy` sets from `reviewWrapperRelativePath` — project-root-relative and forced to forward slashes (`:206`, assigned at `:961`). A literal `main === wrapperPath` comparison fails on every platform, always.

The correct form keeps slot A's cross-source intent and fixes the units: resolve the rendered `main` against `handoff.inputs.project_root` and compare the resolved value to the same absolute path handed to `assertReviewWrapperMatchesKit`. `path.resolve` normalizes the forward-slash relative form to the native separator on Windows, so the comparison is platform-safe in both directions. The assertion signature therefore takes three inputs — the rendered review config, the verified absolute wrapper path, and the project root — not two.

## E3 — D5's runtime guard has no seam its own test can reach

W4's first item requires "a test feeding a review-off rendering carrying the key halts `REVIEW_MODE_ACTIVE`". `staticReviewOffConfig` takes a `ProjectDeployConfig` and renders internally through `wranglerConfigFromProject` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1137-1146`). `wranglerConfigFromProject` returns only `name`, `compatibility_date`, and `assets` from `renderWorkersStaticAssetsConfig` (`:289-302`), and that shared renderer stays unchanged under the non-goals. There is no input to `staticReviewOffConfig` that makes its new clause fire, so the required test cannot be written against the current signature — the same structural reason the existing `main`/`binding` clauses are also unreachable today.

The smallest honest repair is to make the guard take what it guards: change `staticReviewOffConfig` to accept the already-rendered static config and have its single caller render first (`:1244`, inside `turnReviewModeOff`). Runtime behaviour is identical, the halt code and `validation/review-off` phase are unchanged, and the poisoned-rendering test becomes a direct call. This stays inside D5; it is how D5 becomes verifiable rather than an addition to it.

## E4 — The plan's own test command does not run the test file

Every W-series item that verifies with `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` runs zero tests on this repository. Bun 1.3.4 treats the bare path as a filter and reports "The following filters did not match any test files"; `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` runs it and passes **91 tests, 0 failures, 385 assertions** at HEAD. Executed as written, six checklist items would report success while asserting nothing. The implementation brief must carry the `./`-prefixed form.

## E5 — Findings that confirm the plan as written

- The pinned toolchain reads `4.54.0` (`.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`), matching D1's dependency note. W1 asks implementation to "cite the schema entry consulted"; wrangler is not a dependency of this repository, so no vendored schema exists to open. The only in-repo corroboration for the key's type is `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:160`, which models `assets?: { directory?: string; run_worker_first?: boolean }`, plus its fixture at `verify-redirect-continuity-fixtures.ts:322`. W1 should be satisfied by citing those and the external Wrangler documentation, not by claiming a local schema read.
- D6's five `_schema_version` literals are exactly five and are enumerable: `data/deploy-error.schema.json:7`, `scripts/deploy-core.ts:142`, `scripts/libraries/contracts.ts:376`, `test/deploy-core.test.ts:2716`, and `test/deploy-core.test.ts:2740`. The W5 grep verification is sound.
- The version bump trips no repository gate. `test:schema-version-bumps` (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`) diffs only paths under `.claude/schemas/`; skill-local `data/*.schema.json` files are outside its scope. The sibling `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json` is a separate document and is untouched.
- The `writeFailure` payload already uses conditional spreads for every optional member (`scripts/deploy-core.ts:141-151`), so D6's code-agnostic projection lands as one more spread in the existing idiom with no new control flow.
- D3's "leaves the working tree unmodified" outcome is reachable. Everything before the first write in `runReviewDeploy` is a read: `readProjectConfig`, `readRegistry`, `resolveAccount`, and `assertReviewWrapperMatchesKit` (`:950-955`). The wrapper is not installed by this path — `installReviewWrapper` is not called here — so an assertion failure at the D3 call site genuinely leaves the tree byte-identical.
- D7's key-set assertion survives unchanged. The new requirement is nested inside `assets`, so `Object.keys(reviewConfig).sort()` stays `["assets", "compatibility_date", "main", "name"]` (`test/deploy-core.test.ts:675`) and only the whole-object `toEqual` at `:669` gains the nested member.

# Recommended Direction

Execute D1 through D10 in the order below, with E2, E3, and E4 folded in as precision corrections and E1 surfaced as a priced prerequisite rather than a surprise.

**Stage 0 — type-debt prerequisite (E1, serves D8).** Annotate `halt`'s declaration in `halt-codes.ts`, then repair the seven residual errors: narrow the four `require*Handoff` discriminant checks in `deploy-core.ts`, the `env-resolver.ts:12` `string | undefined`, and the two `github-rest.ts` union reads. Gate: the appended-file compile reaches zero errors *before* `package.json` is edited, so the D8 line lands green rather than red.

**Stage 1 — failing proof first (D7).** Update the review-config renderer test at `test/deploy-core.test.ts:661-676` to the post-repair expectation, run it with the `./`-prefixed command, and record the observed failure text in the implementation brief. Nothing else changes in this stage.

**Stage 2 — type then renderer (D1).** Intersect `run_worker_first: true` into `WranglerReviewConfig`'s `assets` member beside the existing `binding: "ASSETS"` literal (`deploy-core.ts:57-60`), then satisfy it in `wranglerReviewConfigFromProject` (`:314-324`). Stage 1's test flips to green here.

**Stage 3 — the assertion (D2, D4).** Add the behavioural assertion beside `forbiddenRoutingKeys` (`:326`), taking the rendered review config, the verified absolute wrapper path, and the project root. It requires `path.resolve(projectRoot, config.main) === wrapperPath`, `config.assets.binding === "ASSETS"`, and `config.assets.run_worker_first === true`, and halts `INVALID_CONFIG` at `validation/preflight` naming the failed member with the observed values in `DeployHalt.context`.

**Stage 4 — the boundary (D3).** In `runReviewDeploy`, build `reviewOnConfig` (`:957-963`), render it into a local, run the assertion, and only then perform the `writeYamlAtomic` project-config write and the `wrangler.jsonc` write from that single local. The `config = reviewOnConfig` reassignment stays after the write, and `wranglerReviewConfigFromProject` appears exactly once in the function.

**Stage 5 — negative direction (D5, E3).** Reshape `staticReviewOffConfig` to accept the rendered static config, render at its single call site (`:1244`), add the `run_worker_first` clause beside the existing `main` and `binding` clauses, and cover it with a direct poisoned-rendering test plus the three absence assertions for prep, go-live, and review-off renderings.

**Stage 6 — halt evidence (D6).** Add optional top-level `build_uuid` to `data/deploy-error.schema.json`, mirror it on `DeployError`, project it in `writeFailure` when `error.context.build_uuid` is a string, and advance all five `_schema_version` literals to `1.2.0` — a minor bump, because an optional additive property is backward-compatible for readers.

**Stage 7 — wiring, prose, vocabulary (D8, D9, D10).** Append the file path to `test:migrate-deploy-workers:typecheck`, add the one phase-contract sentence to `subroutines/phases/review-deploy.md:29`, and record the vocabulary in the two sibling briefs.

Two ordering constraints matter. Stage 0 must precede the `package.json` edit or the repository lands with a failing verification command. Stage 1 must precede Stage 2 or D7's test-first evidence is unobtainable.

# Risks

1. **Stage 0 widens the diff beyond the issue's named surfaces.** `halt-codes.ts`, `env-resolver.ts`, and `github-rest.ts` are not deliverables of this issue; they are collateral of making D8 true. Mitigation: keep Stage 0 to the seven measured errors, change no runtime behaviour, and stop at zero — no opportunistic strictness work. The `halt` annotation preserves the call signature exactly, so W5's "diff touches no `halt(` call site" stays satisfied.
2. **The `halt` annotation changes narrowing behaviour everywhere in the skill.** After it, `tsc` treats every `halt(...)` call as terminal. That is the intended semantics and matches runtime, but it can newly surface code that was silently relying on the old fall-through reading. Mitigation: the measured outcome is errors *removed*, not added; the full suite reruns at the end of Stage 0.
3. **Adding `deploy-core.ts` to a type-check target is a standing obligation.** Every future edit to this 1394-line file must keep it strict-clean. That is the point of D8, but it is a real ongoing cost that no other file in this skill currently pays.
4. **The assertion remains near-tautological for two of its three members** (planning RR3). Stage 4's single call site plus the literal type means only the resolved-`main` comparison is genuinely cross-source. Mitigation: the rejection tests construct the poisoned values directly rather than trying to route them through the renderer.
5. **E3's signature change touches a go-live path.** `turnReviewModeOff` runs before DNS mutation; a mistake there is expensive. Mitigation: the change is a parameter move with an unchanged single caller, and the existing go-live review-off tests (`test/deploy-core.test.ts:1332`, `:1366`) exercise it end to end.
6. **Review-window serving cost is unchanged from planning RR1.** `run_worker_first: true` routes every request through the worker for the review duration. Not mitigated here; recorded as accepted.

# Simpler Alternative

Execute D1 through D7, D9, and D10 exactly as planned, and replace D8 with a smaller enforcement claim: keep the corrected literal type, add no `package.json` change, and rely on the D2 assertion plus the D7 tests as the detectors. This drops Stage 0 entirely and removes three files from the diff.

I do not recommend it, for one concrete reason: it fails the planning brief's stated acceptance criterion that the corrected type be covered by a type-check command that runs in this repository. Adopting it is a planning amendment, not an implementation shortcut, and it re-accepts T8 as a permanent condition. If the operator wants the smaller diff, the honest route is to amend the acceptance criterion rather than to declare D8 done by adding a line that makes the command fail.

A genuinely smaller variant that keeps the criterion is worth naming: pay only the `halt` annotation (1 file) and accept that the remaining 7 errors block the `package.json` line until a follow-up. That leaves the repository in the same unenforced state as the alternative above while spending effort, so it is strictly worse than either endpoint.

# Checklist

## S0 — Type-debt prerequisite

- [ ] Annotate the `halt` declaration with an explicit `(...) => never` function type in `scripts/libraries/halt-codes.ts:72`, leaving parameters, defaults, and body unchanged. Basis: D8. Verify: the appended-file compile reports 7 errors, down from 24.
- [ ] Narrow the four `require*Handoff` discriminant checks in `deploy-core.ts:104-126` so each returns its declared handoff member. Basis: D8. Verify: no `TS2322: Type 'Handoff' is not assignable` errors remain for lines 107, 113, 119, 125.
- [ ] Repair `scripts/libraries/env-resolver.ts:12` and `scripts/libraries/github-rest.ts:152,155`. Basis: D8. Verify: the appended-file compile reports zero errors.
- [ ] Confirm no runtime behaviour changed in S0. Basis: D8. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` still reports 91 pass, 0 fail.

## S1 — Failing proof

- [ ] Update `review config adds only main and the named assets binding to the static shape` (`test/deploy-core.test.ts:661-676`) to expect `assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "404-page", run_worker_first: true }`, keeping both the whole-object `toEqual` and the sorted key-set assertion. Basis: D7. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` fails on exactly that test; the observed failure is quoted in the implementation brief.

## S2 — Type and renderer

- [ ] Intersect `run_worker_first: true` into `WranglerReviewConfig`'s `assets` member at `deploy-core.ts:57-60`. Basis: D1. Verify: the compile fails until the renderer is repaired.
- [ ] Satisfy it in `wranglerReviewConfigFromProject` (`deploy-core.ts:314-324`). Basis: D1. Verify: the S1 test passes.
- [ ] Confirm `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, and `renderWorkersStaticAssetsConfig` are unchanged. Basis: D1. Verify: `git --no-pager diff -- .claude/skills/_shared/libraries/cf-workers-deploy/index.ts` is empty and the `deploy-core.ts` diff touches neither static renderer.

## S3 — Producer-side assertion

- [ ] Add the assertion beside `forbiddenRoutingKeys` (`deploy-core.ts:326`) taking the rendered review config, the verified absolute wrapper path, and the project root. Basis: D2. Verify: it accepts the complete triple and rejects `run_worker_first: false`, an absent `run_worker_first`, a wrong `assets.binding`, and a `main` resolving elsewhere.
- [ ] Compare `path.resolve(projectRoot, config.main)` to the absolute wrapper path, not the raw strings. Basis: D2. Verify: a test using a relative rendered `main` and an absolute wrapper path passes, and a test with a mismatched project root halts.
- [ ] Halt `INVALID_CONFIG` at `validation/preflight`, message naming the failed member, `context` carrying the observed value. Basis: D4. Verify: the rejection test asserts `error.code === "INVALID_CONFIG"` and reads the observed value out of `context`.
- [ ] Confirm no entry is added to `HALT_CODES` or the schema `error_code` enum. Basis: D4. Verify: `deploy error schema halt enum matches runtime halt codes` passes with both lists unchanged in the diff.

## S4 — Precondition boundary

- [ ] Render the review Wrangler config into a local immediately after `reviewOnConfig` is built (`deploy-core.ts:957-963`) and run the assertion before the `writeYamlAtomic` at `:964`. Basis: D3. Verify: both write calls follow the assertion call in source order.
- [ ] Write both artifacts from that single local. Basis: D3. Verify: exactly one `wranglerReviewConfigFromProject` call remains in `runReviewDeploy`.
- [ ] Confirm the renderer does not assert its own output. Basis: D3. Verify: `wranglerReviewConfigFromProject`'s body contains no call to the assertion.
- [ ] Test that an assertion failure leaves the project config and `wrangler.jsonc` byte-identical and performs no commit, push, build trigger, or probe. Basis: D3. Verify: the test compares pre- and post-run bytes and asserts an empty recorded-event list.

## S5 — Negative direction

- [ ] Reshape `staticReviewOffConfig` (`deploy-core.ts:1137`) to accept the rendered static config and render at its single call site (`:1244`). Basis: D5. Verify: `wranglerConfigFromProject` is called once in `turnReviewModeOff` and the go-live review-off tests at `test/deploy-core.test.ts:1332` and `:1366` still pass.
- [ ] Add the `run_worker_first` clause beside the existing `main` and `binding` clauses, keeping the `REVIEW_MODE_ACTIVE` halt and `validation/review-off` phase. Basis: D5. Verify: a direct call with a poisoned rendering halts `REVIEW_MODE_ACTIVE`.
- [ ] Assert `run_worker_first` is absent from prep, go-live, and review-off rendered outputs. Basis: D5. Verify: three absence assertions pass.

## S6 — Halt evidence

- [ ] Add optional top-level `build_uuid` (string) to `data/deploy-error.schema.json`, preserving `additionalProperties: false`. Basis: D6. Verify: the schema still rejects an unknown top-level property in the existing fixture assertions at `test/deploy-core.test.ts:2715` and `:2739`.
- [ ] Mirror the optional property on `DeployError` (`scripts/libraries/contracts.ts:375-385`). Basis: D6. Verify: the appended-file compile stays at zero errors.
- [ ] Project it in `writeFailure` (`deploy-core.ts:141-151`) when `error.context.build_uuid` is a string, using the existing conditional-spread idiom and no call-site changes. Basis: D6. Verify: the diff touches no `halt(` call site.
- [ ] Advance all five `_schema_version` literals to `1.2.0`: `data/deploy-error.schema.json:7`, `scripts/deploy-core.ts:142`, `scripts/libraries/contracts.ts:376`, `test/deploy-core.test.ts:2716`, `test/deploy-core.test.ts:2740`. Basis: D6. Verify: `grep -rn '1\.1\.0' .claude/skills/dev-cf-workers-deploy/` returns nothing.
- [ ] Test that the review `BUILD_POLL_FAILED` halt writes an artifact carrying the failing build identifier, that the review-off `REVIEW_MODE_ACTIVE` build failure does too, and that a halt whose context carries none produces an artifact without the property. Basis: D6. Verify: all three assertions pass and each artifact validates against the schema.

## S7 — Wiring, prose, vocabulary

- [ ] Append `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to `test:migrate-deploy-workers:typecheck` (`package.json:89`). Basis: D8. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and `git --no-pager diff -- package.json` shows one changed line.
- [ ] Add one sentence to `subroutines/phases/review-deploy.md:29` naming worker-first review routing as the pre-write producer-side precondition of the blocking exactly-once probe. Basis: D9. Verify: the blocking list names it alongside exact-file commit scope, remote-commit equality, build success, and the probes.
- [ ] Record the mode-scoped boundary in the implementation brief without a project-set disjointness claim. Basis: D10. Verify: the brief contains the mode statement and no disjointness claim.
- [ ] Record the three `## Vocabulary` terms in `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md` with an explicit no-shared-code note. Basis: D10. Verify: both briefs contain the terms and the note.
- [ ] Confirm no change to `kit/lens-review-worker.mjs`, `probeReviewWidget`, `expectedReviewCommit`, or `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`. Basis: D1, D10. Verify: `git --no-pager diff --name-only` lists none of those paths.

## S8 — Final verification

- [ ] Run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck`. Basis: D1, D7, D8. Verify: both exit zero. The `./` prefix is required — the bare path form runs zero tests on Bun 1.3.4.
- [ ] Record W1's toolchain confirmation citing `data/wrangler-version.txt` (`4.54.0`), `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:160`, and the external Wrangler documentation. Basis: D1. Verify: the implementation brief cites those sources and claims no vendored local schema, since wrangler is not installed in this repository.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B and I converged independently on the two defects I considered decisive for correctness — the relative-versus-absolute `main` comparison and the missing review-off test seam — which is strong evidence both are real rather than one reader's misreading. On mechanism, B's answers are better than mine in three of four places and I adopt them. What B's position does not carry is the type-debt measurement, and B's ordering puts that discovery at the worst possible moment.

**Adopted — B's pure review-off guard helper over my signature change (B item 6, B risk 4).** My E3 proposed changing `staticReviewOffConfig` to accept the already-rendered static config so a poisoned rendering could be injected. B extracts a pure assertion helper that `staticReviewOffConfig` calls instead, leaving its signature and its single call site in `turnReviewModeOff` untouched (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `staticReviewOffConfig`, `turnReviewModeOff`). B's version reaches the same testability with strictly less exposure: my own Risk 5 was that the signature change touches a pre-DNS-mutation go-live path, and B's helper removes that risk entirely rather than mitigating it. My S5 first checklist item should be replaced by B's.

**Adopted — B's renderer dependency seam (B item 4, B risk 1), and it repairs planning RR3.** I did not identify how W8's mandated test — an assertion failure leaving the tree byte-identical with no commit, push, build, or probe — could be written at all, and my own S4 item asserted it without naming a mechanism. B is right that it is unreachable: the renderer constructs every member of the triple itself. I checked B's premise further and it is stronger than B stated. `reviewWrapperRelativePath` is defined as `path.relative(projectRoot, reviewWrapperPath(projectRoot, config))`, so `path.resolve(projectRoot, main)` reconstructs `wrapperPath` by construction for every possible fixture (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `reviewWrapperPath`, `reviewWrapperRelativePath`, `runReviewDeploy`). No input makes the cross-source member fail without a seam. `ReviewDeployDependencies` is the skill's established injection point — `createCfRestClient`, `probeReviewWidget`, `commitExactFiles`, `verifyRemoteProductionCommit` all arrive that way — so adding the renderer to it reuses the host pattern rather than inventing one (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runReviewDeploy`). B's paired candidate type completes the argument: if the seam returns a looser candidate shape that the assertion narrows to `WranglerReviewConfig`, the assertion stops being the near-tautology planning recorded as RR3 and becomes a genuine narrowing boundary. One refinement I would fix in the execution brief: the seam's return type must be the candidate shape, not the strict literal type, or a test cannot supply an invalid value without a cast — and a cast in the test would put the tautology straight back.

**Adopted with grounding — B's failure-artifact precision (B position paragraph 3).** B is right that "leaves the working tree unmodified" must not be read as "performs no filesystem write," since D6 exists to improve the artifact that the catch path writes. The fixture layout settles it cleanly: `logsDir` is `<root>/logs` while `projectRoot` is `<root>/project` and the project config lives under `<root>/.spec/...`, so `writeFailure`'s artifact never lands inside the project tree the acceptance criterion is about (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `fixturePaths`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `writeFailure`). The two requirements are disjoint by construction, not merely reconcilable. The execution brief should state the guarantee as B words it — before either deployment-input write — and my S4 wording should be tightened to match.

**Adopted — B's D10-first ordering (B item 9, B risk 5).** I placed the sibling-brief vocabulary edits in my last stage. B argues they must land first because both siblings are drafting implementation positions now. I verified the claim rather than taking it: `csp-contract-drift` and `export-schema-unvalidated` are both at `I-draft` (`issues/.scripts/lifecycle.ts` — `phase issue`). B is correct and my ordering is wrong. B's item 20 is also a better placement than mine for the absence checks — extend the existing prep, review-off, and go-live fixtures rather than adding a parallel fixture family.

**Adopted — B's W1 citation source, with the version recorded.** My E5 said no vendored wrangler schema exists to open and recommended citing the repository's own modelling instead. B found a machine-global install and cited it. I verified both the version and the entry: that install reports `4.54.0`, matching the repository pin, and `Assets.run_worker_first` is `anyOf: [array of string, boolean]` with the description "Can also be `true`, indicating that every request should be routed to the User Worker" (`.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`). B's claim is exactly right and W1 is satisfiable with a real locator. The one thing the execution brief must add is the version stamp: the citation points outside the repository, so it is only meaningful if it records that the consulted install was `4.54.0`.

**Pressed — B's plan fails at its own step 8.** B's item 8 wires the type-check "last, then runs both gates," and B's checklist item for D8 is "add `deploy-core.ts` to `test:migrate-deploy-workers:typecheck` and change no other package script." Measured in my position pass: the existing command is green at HEAD (`package.json` — `test:migrate-deploy-workers:typecheck`), and the identical flags with `deploy-core.ts` appended produce 24 errors across four files — 15 in `deploy-core.ts`, 6 in `github-rest.ts`, 2 in `repo-provision.ts`, 1 in `env-resolver.ts` — with 20 surviving even without `--strict`. Executed in B's order, that is discovered after every other stage is complete, when the only remaining choices are an unplanned refactor or shipping a red verification command. The cause is one declaration: `halt` carries its `never` on the arrow rather than on the variable, so TypeScript applies no never-returning narrowing at any call site (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `halt`). Annotating the declaration collapses the count to 7 across three files, which I measured and reverted. B's own additions make this more pressing, not less: the candidate type and the `ReviewDeployDependencies` renderer entry add typed surface to the same file that must come out strict-clean. My Stage 0 must precede B's step 8, and the `package.json` line must be the last edit rather than an early one.

**Pressed — B's verification command runs zero tests.** B's checklist items for the red-proof step and the final gate both invoke `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. On Bun 1.3.4 that form is treated as a filter and matches nothing; the run reports "The following filters did not match any test files" and exits without executing. The `./`-prefixed form runs the file and reports 91 pass, 0 fail at HEAD (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). This matters most for B's item 1, where the whole point is to observe a specific pre-repair failure: run as written, the step produces no failure to record and reads as if the proof were captured. Every occurrence in the execution brief needs the `./` prefix.

**Net.** Take B's mechanisms for the review-off helper, the renderer seam and candidate type, the pre-write wording, the fixture placement, and the D10 ordering. Take my Stage 0 as a prerequisite to D8 rather than a coda, and my command-form correction throughout. Nothing in B's position contradicts a planning decision, and nothing in the disagreement requires reopening D1 through D10.

## Fidelity Audit

**Attempt 1 — verdict: `faithful`.**

Audited revision: `implementation/plan.md` as of the 2026-08-07 addendum entry "Slot B implementation synthesis" (E1-E6, Stages 0-8, 23 ordered steps). Evidence read: `planning/plan.md`, `implementation/plan.md`, and the skill's `advisory-quality-standards.md`. Slot B's implementation position was excluded.

**Forward join — every active planning decision has implementation work and verification.**

| Decision | Implementation work | Verification |
| --- | --- | --- |
| D1 | Steps 8, 9 | Stage 2 renderer test flips green; empty diff on the shared static renderer; strict return type still requires both literals |
| D2 | Steps 8, 10, 11, 12 (via E2) | Unit cases accept the triple and reject false/array/absent/wrong-binding/wrong-main; resolved-path comparison |
| D3 | Steps 11, 12, 13 (via E3) | Source order places the assertion before both writes; byte-equality plus empty-event-list test |
| D4 | Steps 10, 13 | `INVALID_CONFIG` at `validation/preflight` with named member and observed value; halt-code set unchanged |
| D5 | Steps 14, 15 (via E4) | Direct pure-guard rejection tests plus three static-mode absence assertions |
| D6 | Steps 16, 17, 18 | Optional property accepted, unknown property still rejected, no `halt(` call-site change, `rg '1\.1\.0'` empty, three identifier cases |
| D7 | Step 7 | Focused file observed red on the named test, explicitly guarded against a zero-test filter result |
| D8 | Steps 2-6, 19 (via E5) | Expanded strict compile clean per error class; 91-test baseline unchanged; one changed script line |
| D9 | Step 20 | Phase contract names the precondition alongside the existing blocking items |
| D10 | Steps 1, 15, 22 | Three terms plus no-shared-code statement in both siblings; empty diff on both sibling `state.yaml` files |

**Reverse join — every executable item cites an active decision.** All 23 ordered steps and all ten regression sub-checklist items carry `Basis:` referencing D1-D10 only. No superseded or invented ID appears. Steps 2-5 cite D8 for narrowing repairs in `halt-codes.ts`, `env-resolver.ts`, and `github-rest.ts`; those files are unnamed in planning but sit inside the skill folder and are prerequisites of D8's own acceptance criterion, which the brief prices openly in T3 rather than absorbing silently. That is enablement of D8, not contradiction of it.

**Contradiction scan — none found.** The four places where the implementation brief departs from planning's literal wording are all recorded refinements that preserve the decision:

- E2 resolves D2's `main` comparison against the project root instead of comparing raw strings. Planning's cross-source intent is preserved; a literal comparison would reject every valid fixture.
- E3 reads D3's "leaves the working tree unmodified" as covering the project configuration, `wrangler.jsonc`, and outward-facing actions, while the pre-existing `writeFailure` artifact still lands outside the project tree. Planning never asked to suppress failure evidence and D6 exists to improve that same artifact.
- E4 extracts a pure helper behind `staticReviewOffConfig`, which keeps D5's halt code, phase, signature, and single caller.
- T2 corrects planning's `bun test .claude/...` form to `bun test ./.claude/...`. Planning's verification intent is unreachable without it; the bare form runs zero tests.

Each is recorded in `## Doc/Code Tensions` with its live-surface basis, so an executor meets the divergence in the brief rather than discovering it mid-execution.

**Advisory quality standards — incorporated as execution constraints.** E6 names Tier-1 complexity, nesting, function size, and signature width with their thresholds; the cognitive-complexity `not measured` fallback; the dead-code, DRY/re-inlined-constant, clone-family, single-call-site-abstraction, and information-free-comment prohibitions. Step 23 generalizes to "each applicable Tier-1 or Agent-Markdown dimension with a measured value, `not measured`, or `not applicable to this diff` and its basis," which reaches Maintainability Index, elegance, and execution speed even though E6 does not enumerate them. The Agent-Markdown band is carried as preservation of machine-parsed identifiers, paths, schema closure, heading hierarchy, and lifecycle semantics — correct for the three changed Markdown surfaces. Python, CSS, HTML/accessibility, and web-performance bands have no changed surface and are omitted rather than disclaimed, as the reference requires.

**Non-blocking coverage notes for the executor.** None of these breaks the join or contradicts a decision; each is a planning-side check whose implementation-side verification is weaker or indirect.

1. Planning W1's fourth item verifies that the `deploy-core.ts` diff touches neither in-file static renderer. Step 9 states the constraint but verifies only the shared library's empty diff; the in-file guarantee rests on step 15's absence assertions.
2. Planning W3's fourth item verifies that `wranglerReviewConfigFromProject`'s body contains no assertion call. E1 establishes the shape but no step carries that negative check explicitly.
3. Planning W2's third item names the parity test `deploy error schema halt enum matches runtime halt codes`; step 10 verifies only that both lists remain unchanged.
4. With the assertion injected at the seam, the pipeline-ordering test (step 13) proves placement while the unit cases (step 10) prove predicate correctness; no single test exercises the real assertion inside the real pipeline. That is a consequence of the production render being literal-typed, and the composition is sound, but it should be stated in execution evidence rather than assumed.
5. `## Verification Steps` 1-6 carry no `Basis:` line. They restate commands already bound to decisions in the staged steps, so the join is unaffected.

## Addendum Log

- 2026-08-07 - Slot A implementation fidelity audit, attempt 1: `faithful`. Bidirectional join holds across D1-D10 with no orphan decision and no uncited executable item. Four departures from planning's literal wording (resolved-path comparison, failure-evidence scope, pure review-off helper, corrected Bun command form) are recorded refinements that preserve their decisions, and the D8 type-debt prerequisite enables planning's own acceptance criterion rather than contradicting it. Advisory quality standards are incorporated through E6 and step 23. Five non-blocking verification-coverage notes recorded for the executor.
- 2026-08-07 - Placeholder file created during portable seed import.
- 2026-08-07 - Slot A implementation rebuttal round 1. Adopted slot B's pure review-off guard helper, `ReviewDeployDependencies` renderer seam plus candidate type, pre-write wording, fixture placement, and D10-first ordering; verified both sibling issues are at `I-draft` and that the global wrangler install cited by slot B reports `4.54.0` with `Assets.run_worker_first` typed `anyOf: [string[], boolean]`. Pressed two gaps slot B's position does not carry: the 24-error type-debt that makes D8's verification red under slot B's step-8-last ordering, and the bare `bun test` path form that executes zero tests.
- 2026-08-07 - Slot A independent implementation position. Measurements taken against the live tree in this pass: baseline `test:migrate-deploy-workers:typecheck` green; the same flags with `deploy-core.ts` appended report 24 errors across 4 files, falling to 7 across 3 files after an experimental `halt` declaration annotation that was reverted before writing; baseline `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` reports 91 pass, 0 fail, and the same command without the `./` prefix runs zero tests.
