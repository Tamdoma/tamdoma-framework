# Worker brief 3 — go-live call site (unit U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/deployed-redirect-check-u3` (detached HEAD `7e73d3e91`, dependencies installed). All wave-1 chunks are already in this tree: the verdict module (`verify-deployed-redirects.ts`), probe hops, contracts, schemas, halt class, `old_url_check` stub.

## 1. Goal

Run the deployed-redirect check inside `runGoLive` when the handoff carries an approved redirect map, per plan decisions D9, D10, D14 in the leaf's `plan.md`. Criteria proven: brief done-criteria 5, 6, 7, 8.

## 2. Numbered acceptance criteria

The planned test at the tail of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` ("go_live runs the deployed-redirect check when the handoff carries the map") is your criterion; it currently fails with "go-live unexpectedly passed". The join-mode case and every other test in the file must stay green.

Contract (binding):

1. `parseHandoff` resolves optional string inputs `approved_redirect_map_path` and `existing_url_inventory_path` through `resolveDeployPathField`, same pattern as `registry_path` (~line 193).
2. After `assertReadyCustomDomain(customDomainReadiness)` and the `persistLiveCommit` block (so a late halt still names the live commit), when `!dryRun && confirmed && handoff.inputs.approved_redirect_map_path !== undefined`: read + JSON-parse the map file and validate it against `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json` with the repo's Ajv/`addFormats` pattern (see `readValidated` in `.claude/skills/test-verify/scripts/verify-deployed-redirects.ts`); an unreadable or invalid file throws loudly — no fallback.
3. Build requests with `buildDeployedRedirectRequests({ map, canonical_host: config.worker.canonical_host, declared_hosts })` where `declared_hosts` = `config.worker.custom_domains` minus the canonical host (normalize the comparison the way `domain-readiness.ts` normalizes hostnames — reuse its exported helper if one exists, else a plain lowercase/no-www-normalizing comparison consistent with `normalizeReadinessTarget`).
4. Second probe call through the same readiness dependencies (`readinessDependencies ?? createGoLiveReadinessDependencies(client)` — hoist this expression once above the readiness call so both calls use the identical object): `probeRoutes({ hostname: canonical, address: customDomainReadiness.verified_address (non-null — readiness passed), route_paths: [], requests: requests.map((r) => ({ url: r.url })), declared_hosts, resolveVerifiedAddress: readinessResult.resolveVerifiedAddress })`. This is the second call the test's `probe_routes_calls` sees (readiness probe was the first).
5. Feed the observations to `deployedRedirectVerdict({ map, canonical_host, declared_hosts, observations })` where each observation is `{ url: obs.path, hops: obs.hops ?? [] }` (stub and real probe both return `path` = request url).
6. On `verdict === "FAIL"`: `throw new OldUrlCheckHalt("phases/go-live", { failed_urls: <every failing URL named>, ... })` — the test asserts `error.code === "OLD_URL_CHECK_FAILED"` and `String(error.context.failed_urls)` contains `https://www.example.test/old/`. Name every failing/not-observed URL.
7. `writeFailure` serializes the verdict: when `error instanceof OldUrlCheckHalt`, the deploy-error payload gains `old_url_verdict` (same shape the log schema uses: `{ verdict, urls, map_path, inventory_path?, next_step? }`). `DeployError.old_url_verdict` already exists in contracts. Check the `shouldRestoreAfter` list — `OLD_URL_CHECK_FAILED` must NOT trigger DNS restore (domain is already live); it is not on the list today, keep it that way.
8. `writeGoLiveEvidence`: replace the `old_url_check` stub. Signature gains the verdict payload (add a parameter `oldUrlVerdict` typed per contracts `OldUrlCheckVerdict`); set `old_url_check: dryRun ? "skipped (dry run)" : (!confirmed ? "skipped (cutover not confirmed)" : (oldUrlVerdict === undefined ? "not requested" : "run"))` and `...(oldUrlVerdict === undefined ? {} : { old_url_verdict: oldUrlVerdict })`. Pass it through at the return call site.
9. `old_url_verdict.map_path` = the handoff input path; `inventory_path` = inventory input path when present; `next_step` = `submit the old URLs from ${inventory_path} to Search Console as a temporary sitemap` only when inventory path present (same text as the standalone CLI).
10. No map in handoff ⇒ exactly today's behavior: no second probe call, `old_url_check: "not requested"`, no `old_url_verdict`. Dry run / unconfirmed ⇒ no second probe call (their early return already exists).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `parseHandoff` (~L182), `writeFailure` (~L244), `runGoLive` readiness block (~L3994), `writeGoLiveEvidence` stub (~L3913), catch block (~L4055), `shouldRestoreAfter` (~L1591).
- `.claude/skills/test-verify/scripts/verify-deployed-redirects.ts` — export names and `readValidated` pattern.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `OldUrlCheckHalt` shape (`readonly verdict`, context param).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `GoLiveEvidence.old_url_verdict` type (`OldUrlCheckVerdict`), `DeployError.old_url_verdict`, `GoLiveHandoff.inputs` new fields.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the planned test (~line 12810): stub's `probe_routes_calls`, `request_hops` keyed by exact URL, fail-case assertions (`context.failed_urls`, error-file `old_url_verdict`), pass-case assertions (`old_url_check === "run"`, `next_step` text), and the absent/dry/unconfirmed/readiness-fail arms.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `oldUrlVerdict` `$def` — the shape your evidence object must validate against.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` only.

Edits (keep the diff tight):

- Import `OldUrlCheckHalt` in the halt-codes import; `import { buildDeployedRedirectRequests, deployedRedirectVerdict } from "../../test-verify/scripts/verify-deployed-redirects"` plus `import type { ... }` for its types (`DeployedRedirectObservation`, `OldUrlCheckVerdict` lives in contracts).
- `parseHandoff`: two new optional-input resolutions.
- `runGoLive`: hoisted readiness deps expression; the post-readiness check block; `writeGoLiveEvidence` signature/stub/call-site changes.
- `writeFailure`: `OldUrlCheckHalt` verdict branch.
- Map validation: read the schema JSON once at module scope or per call following how other schema files are loaded in this file (check how `deployLogSchema`/`projectDeploySchema` are imported and reuse that mechanism).

## 5. Do-not, reasons and exceptions

- Do not write or edit tests: a red or wrong planned test is a mismatch returned to A.
- Do not touch `domain-readiness.ts`, `contracts.ts`, `halt-codes.ts`, schemas, or `verify-deployed-redirects.ts`: the interfaces are integrated and proven.
- Do not run the check when `route_paths` readiness failed, when dry_run, when unconfirmed, or when the map input is absent: those arms assert zero request probes.
- Do not add `OLD_URL_CHECK_FAILED` to `shouldRestoreAfter`: the domain is live; DNS restore after a failed old-URL check would be wrong.
- Do not record `old_url_verdict` inside the error `context` blob: the schema names it a top-level property.
- Do not add retries or pin envs: the go-live path uses real DNS through the readiness probe's own resolution.
- Exception for any of the above: return a mismatch with evidence to A. Restated: exclusions stand unless A revises this brief.

## 6. Ordered steps

Advisory size: 1 file, under 16 turns.

1. Read the planned test end to end (fail + pass + absent + dry + unconfirmed + readiness-fail arms).
2. `parseHandoff` inputs.
3. `runGoLive` block + evidence plumbing + halt.
4. `writeFailure` branch.
5. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — all green (426 tests).
6. Commit `feat(deploy): run the deployed-redirect check at go-live`.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

The C6 test passes; the whole file green; `old_url_check`/`old_url_verdict` appear in evidence and the error file per the schema; commit on detached HEAD. Report: changed files and reasons, tests run with results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
