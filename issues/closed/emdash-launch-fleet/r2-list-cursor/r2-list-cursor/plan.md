# Plan: r2-list-cursor

## Decisions

- D1: `listR2Buckets` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` becomes a cursor loop: first request `GET /r2/buckets` with no query parameters; accumulate `response.result.buckets` across iterations in one array; read `response.result_info?.cursor`; when the cursor is `undefined` return the array, otherwise continue with `/r2/buckets?cursor=${encodeURIComponent(cursor)}`. No `per_page` (the default page is whatever the API serves; charting P1's 10-bucket account is paged by the cursor contract alone), no repeated-cursor guard (design: trust the observed contract), no fallback for a missing cursor beyond ending the loop, which is the observed last-page shape. The false "Single page" comment is deleted, not replaced — the loop shape is self-evident.
- D2 (answers the design's `Open for the plan`): cf-rest reuses the transport's `CfEnvelope<T>` and deletes the local `CfResponse<T>`. Net effect is fewer lines (the local type's 5 lines are removed for one import addition and one annotation rename) and one home for the envelope shape (signposts 1a). The shapes were already structurally identical except `result_info`; `requestCf` already returns `CfEnvelope<T>`, so the `request` helper's return annotation is the only touch.
- D3: `CfResultInfo` in `.claude/skills/_shared/libraries/cf-transport/index.ts` gains one optional field `cursor?: string`. No other field changes; existing consumers (`run-watch-install.ts`, tests) are unaffected because the field is optional.
- D4: Consumers are read-only unchanged: `deploy-core.ts` bring-up allocation (:2947, :2950) and uploads bucket check (:3289), `emdash-profile.ts` permission read (:327), `admin-emdash-fleet/scripts/run-setup.ts` (:75), `run-register.ts` (:72), `run-restore-drill.ts` (:421). Their model-level stubs return the same `Array<{ name: string }>` shape, and the one fetch-level test (`emdash-profile.test.ts` "cf-rest account read methods hit their exact paths and map results") stubs a cursorless envelope, which the loop reads as the last page — exactly one request, as its `toEqual` calls array already requires.
- D5: The criterion-1 proof case extends `test/emdash-profile.test.ts` (extend existing before adding files) rather than a new file; it is already inside `test:cf-workers-deploy`, so `package.json` changes nothing. The case exercises a cursor containing `/` and `+` so percent-encoding is asserted by the exact URL comparison, matching charting probe P1's `encodeURIComponent`.
- D6: Excluded per design: other single-page lists in cf-rest (B map P1) — no repair, recorded only.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — the only product edit; `listPaginated` (:154) is the sibling cursorless pagination pattern, `listR2Buckets` (:355) the edit site, the local `CfResponse<T>` (:44) and the `request` return annotation (:160) the type edit sites.
- `.claude/skills/_shared/libraries/cf-transport/index.ts` — `CfResultInfo` (:29) and `CfEnvelope` (:37); `requestCf` already carries `result_info` through the envelope (:87).
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — `installFetchStub` (:150) wraps `result` only with no `result_info`, so existing tests exercise the cursorless last-page shape; the direct-stub pattern of the `deleteBuildTrigger`-gone test (:826) is the model for the new case; `restClient` (:769) builds the real client against `acct-1`.
- `issues/chart/emdash-launch-fleet/forks/charting-proofs.md` P1 — the recorded cursor contract: cursor present while more pages exist, absent on the last page, followed with `&cursor=` percent-encoded.
- `issues/chart/emdash-launch-fleet/direct/check-cf-read-probes-2-1795883638402-53548.log` — the raw P1 evidence (`?per_page=9` + `encodeURIComponent(cursor)`).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — confirms no doc line claims a single-page R2 list; no doc is affected.
- `learnings/LESSONS.md` — read at planning; 2026-10-10 pagination lesson applied (the stub's second page is only reachable through the documented `cursor` parameter, so a wrong parameter name fails instead of mirroring the client mistake).

## Interfaces

- `createCfRestClient(account, dryRun)` — unchanged signature; `CfRestClient.listR2Buckets(): Promise<Array<{ name: string }>>` unchanged type, so no consumer signature moves.
- `request<T>(base, path, init, phase, dryRunResult, failureCode?, requestDryRun?): Promise<CfEnvelope<T>>` — return annotation renamed from the deleted local `CfResponse<T>`; callers already treat it structurally.
- `CfResultInfo.cursor?: string` — the new optional field; `CfEnvelope<T>.result_info?: CfResultInfo` already exists.
- R2 list API (recorded contract): `GET /accounts/{id}/r2/buckets` returns `result.buckets` plus `result_info.cursor` while more pages exist, absent on the last page; the next page is `?cursor=` percent-encoded.

## Checklist by wave

Every unit groups into one unit because all three owned files form one typed edit (the typecheck of the type change and the loop change is atomic) — the run is serial-solo: implement-issue's rule has A implement the plan itself with no workers.

### Wave 1

**U1 — cursor-following listR2Buckets.** Owns: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/_shared/libraries/cf-transport/index.ts`, `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (test already committed at planning, `c1e0baca38`). No shared test resource; no prerequisite.

1. `CfResultInfo` gains `cursor?: string` → typecheck green.
2. cf-rest: delete `CfResponse<T>`, import `CfEnvelope`, rename the `request` return annotation → `grep -n 'CfResponse' .claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` empty.
3. cf-rest: rewrite `listR2Buckets` as the D1 cursor loop; delete the false single-page comment → the new test's exact two-request sequence green; the existing single-page test's one-request sequence green.
4. No consumer edits (D4). Sweep confirmation: `grep -rn 'listR2Buckets' .claude/skills --include='*.ts' | grep -v test` shows only the interface, the implementation and the unchanged consumers.

Note for implementation: U1 is already fully implemented and committed at planning — test commit `c1e0baca38` first, product commit `c63dab4ffd` after it (the `akrogon phase` move refuses a dirty worktree, so the planning-verified edits could not be handed over uncommitted). The committed head is verified green: `green-r2-cursor-committed`, exit 0, 53 pass 0 fail, `implementation/check-green-r2-cursor-committed-1795886383931-1767540.log`. Implement A (serial-solo) refreshes, reruns the criterion proofs and `akrogon verify`, and writes `implementation/report.md`.

## Verification — criterion proofs

The configured `checks` command is `cheap` (wraps `bun run framework:verify:cheap` behind install-lock and `akrogon guard own-modules`); it runs through `akrogon verify` at implement end. No `merge_checks` run in the leaf — the land run owns them.

| Criterion | Proof command (runner exists at AKROGON_BASE `origin/main` `3349fa3e73`) | Observation: boundary, before → after, failure it catches | Size | Rerun trigger | Red evidence recorded at planning |
|---|---|---|---|---|---|
| 1 (cursor paging) | `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — the file carrying the new case, run through the repo's `bun test` runner semantics as `test:cf-workers-deploy` does | The real `listR2Buckets` driving a stubbed `fetch` at the HTTP boundary: before (main), one request `/r2/buckets` and only page 1's buckets are returned; after, exactly two requests — `/r2/buckets` then `/r2/buckets?cursor=cursor-2%2Fplus%2Bslash` — and both pages' buckets in page order, and the existing case proves a cursorless single page still makes exactly one request. Catches a page-2 drop (the #891 product failure: a bucket past page 1 reads as missing, bring-up recreates and halts), a dropped or wrongly encoded cursor, and an extra request. The model-facing input is the stubbed two-page envelope in the test file; its recording is the test itself; the replaying consumers are every `test:cf-workers-deploy` and merge-suite run. | seconds | cf-rest.ts, cf-transport, or the test file changes | `red-r2-cursor-main` exit 1, 1 fail — the missing-buckets violation shape of #891: received array missing `emdash-fixture-page-two` (`implementation/check-red-r2-cursor-main-1795885774535-1249379.log`); condition-violation reds below |
| 2 (typecheck) | `bun run framework:verify:cheap` — named verbatim in the brief; the `skills:typecheck` and `hooks:typecheck` legs are the proof | `tsc --noEmit` over the real repo: before (main), no `cursor` field exists and the repo typechecks; after, `CfResultInfo.cursor` exists, cf-rest reads it through the reused `CfEnvelope`, and every consumer typechecks unchanged. Catches a mistyped field, a broken import, or consumer drift the envelope change would cause. | minutes | any typechecked file changes | none required by the brief — the brief scopes "red on main" to criterion 1's proof only, and main already typechecks; this command is run at implement end, not at planning (only planned criterion tests run at planning) |

## Condition audit (decision × done-criterion condition tracing)

Criterion 1's conditions, each traced from where the value is made to its last use inside one `listR2Buckets` invocation:

- **Cursor threading (D1)**: the cursor is made by the API in the page-N envelope and used in the page-(N+1) URL string; the value crosses loop iterations in `listPath`/`cursor`. A decision can break it by dropping, hard-coding or mis-encoding the value. Case: the new test asserts the second URL's exact string with a `/`+`+`-bearing cursor; violation shown red by the temporary edit `listPath = \`/r2/buckets?cursor=wrong\`` → exit 1, 1 fail (`red-r2-cursor-violation-threading`, `implementation/check-red-r2-cursor-violation-threading-1795885821018-1270591.log`), edit discarded, correct implementation restored.
- **Aggregation (D1)**: buckets are made per page in `response.result.buckets` and used in the single returned array; accumulation crosses iterations in `buckets`. A decision can break it by overwriting per iteration (returns only the last page). Case: the new test's ordered `toEqual` on both pages; violation shown red by the temporary edit `buckets = response.result.buckets ?? []` (overwrite) → exit 1, 1 fail (`red-r2-cursor-violation-aggregation`, `implementation/check-red-r2-cursor-violation-aggregation-1795885834453-1276181.log`), edit discarded, correct implementation restored. The main-branch red `red-r2-cursor-main` is the same condition violated from the other side (only the first page).
- **Termination (D1)**: "a single page with no cursor makes one request" — the stop value is made in `result_info?.cursor === undefined` and used at the loop exit; a decision can break it by deferring the exit one iteration, emitting an extra request after a cursorless page. Case: the existing test "cf-rest account read methods hit their exact paths and map results" serves a cursorless `/r2/buckets` envelope and asserts the exact whole-run calls list (any second request fails `toEqual`), plus the new test's exact two-call list. Violation shown red by the temporary edit deferring the exit one iteration (one extra `/r2/buckets?cursor=` request) → exit 1, both the single-page and two-page tests fail (`red-r2-cursor-violation-termination`, `implementation/check-red-r2-cursor-violation-termination-1795885860926-1285482.log`), edit discarded, correct implementation restored. All three cases run in the same process and invocation where the decision's kept state lives.

Criterion 2's condition — "the repo type-checks with the new envelope field": no runtime value crosses calls, helpers or iterations; the condition is static and the decision cannot reachably break it without producing the type error `tsc` reports. `tsc --noEmit` analyzes the whole repo in one invocation where the kept state (the types) lives, so the command is itself the case; no violation demonstration applies (traced).

## Implementation notes

- 2026-11-29 (check.fix): Reading recorded for criterion 1's "shaped like charting proof P1": shape-only — page 1 carries `result_info.cursor`, page 2 does not, buckets accumulate across both, cursor percent-encoded into the page-2 query. The values in the stubbed envelope are synthetic and need no provenance; operator decision O2 (2026-11-29) removed any recorded-response or live-capture requirement for this leaf. This reading resolves review-B F1: F1 demanded a sourced two-page recorded pair under the pre-amendment wording B reviewed against (its entry predates the 2026-11-29 brief/design amendment), and O2's "no live capture" forbids F1's alternative (a fresh read-only capture). No code or test change results; the existing two-page case in `emdash-profile.test.ts` satisfies the criterion as amended.
- 2026-11-28: Design conflict — none found between brief and design; the design's open question (reuse `CfEnvelope` vs extend the local type) is answered by D2 with the fewer-lines/one-home reading the design instructs.
- 2026-11-28: The planning-time implementation is byte-identical across the three violation demonstrations (each temporary edit was applied on top, run, and the snapshot restored); `green-r2-cursor-restored` (exit 0, 53 pass) was the pre-commit evidence, and `green-r2-cursor-committed` (exit 0, 53 pass) is the committed-head evidence. One earlier `run-check` invocation of the same command hit the `launch-doc-rules` land hold and the tool timeout cut it before output; the rerun after the land cleared is the recorded green — a wait on the land hold, not a red.

## Open limitation

- The account's default page size is unobserved (P1 limits): the loop never sends `per_page`, so paging depends only on the cursor contract. If the API ever pages a bucket list without emitting a cursor, the loop ends early — the observed contract says it does not.
- Cursors repeating forever would loop forever by design (no repeated-cursor guard, trusting the observed contract); unproven and accepted per design.

## Human-only blockers

None. `akrogon status r2-list-cursor` shows no `Missing:` lines, `env_names` is empty, the design names no credential, and every proof is a local deterministic command.

## Docs

No agent or human doc is affected: the only written claim the change contradicts is the deleted code comment itself — `grep` over `docs/`, `README.md`, `CLAUDE.md` and the skill `SKILL.md` files for `listR2Buckets`/`result_info`/`r2/buckets` finds no claim.
