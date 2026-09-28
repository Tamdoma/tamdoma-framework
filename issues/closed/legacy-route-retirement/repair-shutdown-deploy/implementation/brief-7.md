# Brief U7: Offline shutdown proof

## 1. Goal

Deliver the offline end-to-end proof for both contracts with negatives plus the package script. Implements plan D12, steps 15 to 16. Covers C1 through C6 as the leaf artifact.

## 2. Numbered acceptance criteria

AC1. `shutdown-core.ts` keeps the work copy when `dry_run` is true and names it `shutdown-<site_id>-`. That is the only change to that file.
AC2. New `test/shutdown-proof.ts` runs both fixtures (`teardown-fixture` as 0.4.0, `shutdown-proof/network-0-3-0`) through stage 1, cooldown refusal, stage 2 to archived, plus abort restore on fresh copies, through real teardown and real deploy entries with real parsers, asserting links gone, text kept, tag-stripped equality, receipt hash equals work copy hash, source untouched, hosting and account preserved, and ledger states.
AC3. The proof covers four negatives: tampered dist yields `SHUTDOWN_BASELINE_MISMATCH` evidence, bogus mode through direct run-per-site call yields `SHUTDOWN_UNKNOWN_MODE`, plan `9.9.9` yields `LINK_PLAN_SCHEMA_UNSUPPORTED`, slug missing from sitemap yields `LINK_TARGET_UNRESOLVED`.
AC4. The proof prints its OS temp root and exits nonzero naming the first failure.
AC5. `package.json` gains `test:satellite-shutdown-proof` plus a `framework:verify:core` entry after `test:satellite-network-decommission`.
AC6. The proof passes end to end. Paste the tail output plus the root path.
AC7. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D12 plus C5 plus Concrete verification
- Landed `scripts/shutdown-core.ts` mkdtemp and finally lines
- Landed `scripts/link-resolution.ts` for import by the proof checks
- Landed `scripts/teardown-core.ts` for the `runTeardown` import and handoff inputs with `dry_run`, `confirm`, `now`
- `test/run-fixtures.ts` helper patterns for reset, handoff, and halt expectation to copy
- Both fixture network layouts plus `../../_shared/libraries/tree-hash.ts`
- `package.json` scripts
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U1 to U5 (dispatch, `dry_run` forward, fixtures with `site-1` ids, receipts with `CF_TEST_*` names, worker names, null build record hash).
Paths this unit owns (no other unit touches them):
- `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` (new)
- `package.json` (two precise edits)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (sequential follow-up to landed U4: retention plus prefix change only)
Shared test resource or consumed output: none.

Proof spec. Root is `mkdtemp` under the OS temp directory, printed as `PROOF_ROOT <path>`. Set `process.env.TMPDIR` to a `tmp` dir under the root before invoking teardown or deploy so work copies land inside the proof output. Env carries fixture mode, `CF_TEST_*` placeholders, and the four kept peer mock entrypoints plus a browser log path. Never set the deployer override. Per fixture copy: record pre-run dist, content, and persona hashes plus receipt JSON. Run stage 1 with confirm, fixture now, and `dry_run` true. Assert ledger cooldown with ready timestamp and snapshot manifest. Resolve routes with the production resolver. Glob one `shutdown-<site>-*` work copy per site. Per route assert listed client hrefs absent, anchor text present, tag-stripped text equal to the original, one dilutor href surviving, and work copy tree hash equal to the post receipt hash. Assert live dist, content, and persona hashes unchanged, receipt hosting and account fields plus null build record hash preserved, `link_removed` true with parsable timestamp, null deployment id. Refuse early stage 2, archive after the later now, restore abort on a fresh copy with latest work copy hash equal to snapshot dist hash and receipt false with null timestamp. Negatives per AC3, with the bogus mode case spawning real `run-per-site.ts` and the tamper case asserting `deploy_error.json` carries the baseline code. Throw on first failure with check name and evidence, print `SHUTDOWN_PROOF PASS` at the end. Package script is `bun .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`. Shutdown-core follow-up: change the mkdtemp prefix to `shutdown-<site_id>-` with the id sanitized to alphanumerics and dashes, and skip the finally removal when the dry run flag is true. Read the landed variable names before editing.

## 5. Do-not, reasons and exceptions

DN1. Do not touch other scripts, fixtures, run-fixtures, or docs. Reason: other units own them. Exception: none.
DN2. Do not mock upload, auth, or quota beyond dry run plus the boundary mocks. Reason: the proof must drive real code paths. Exception: none.
DN3. Do not weaken checks. Reason: first-failure throw with evidence is the artifact. Exception: none.
DN4. Do not add dependencies. Reason: reuse the repo helpers. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and artifact strength. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Shutdown-core follow-up for AC1.
S2. Proof skeleton with roots, env, copies, and stage 1 for AC2 and AC4.
S3. Per-site assertions for AC2.
S4. Cooldown, stage 2, and abort restore for AC2.
S5. Negatives for AC3.
S6. Package edits for AC5, then the full proof run for AC6 with pasted tail and root.
S7. Run the section 7 command for AC7 and paste output, then commit only the three owned paths with message `repair-shutdown-deploy u7: offline shutdown proof`.

Advisory size: 3 paths with one large new script, under 28 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. The S6 proof run is this unit's targeted verification with pasted output, not the full suite.

## 8. Done-when, evidence and report

Done when AC1 to AC7 hold. Evidence is the proof tail with root path, the section 7 output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
