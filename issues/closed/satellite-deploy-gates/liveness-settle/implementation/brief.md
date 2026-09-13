# Implementation brief: liveness-settle

## 1. Goal

Implement plan.md D1-D8: DNS settle inside one shared `checkLiveness`, configurable attempts, `liveness_check_required` removed, distinct settle halt code. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/liveness-settle`.

## 2. Acceptance criteria

1. `checkLiveness` polls `lookup(domain)` (system resolver) until success or `liveness_settle_timeout_sec` (default 1800) elapses; first `fetch` runs only after a successful lookup; timeout halts `LIVENESS_SETTLE_TIMEOUT`.
2. `liveness_check_attempts` (default 60) and `liveness_settle_timeout_sec` (default 1800) exist in `NetworkConfig.infrastructure` and the JSON schema; `liveness_check_required` is gone from contracts, schema, both examples, fixture — zero repo hits.
3. One `checkLiveness` serves satellite and pitch; `checkPitchLiveness` and the duplicate `titleFromHtml` in deploy-core.ts are deleted.
4. `deploy-error.schema.json` enum regenerated to include `LIVENESS_SETTLE_TIMEOUT`.
5. Tests: settle success after failures, settle timeout (fetch never called), configured attempts honored, satellite + pitch e2e through the shared loop, settle-timeout e2e asserting `deploy_error.json` `error_code` and ledger `phase_log` error.

## 3. Read-first

- `subroutines/validation/liveness/index.ts` — file being rewritten.
- `scripts/deploy-core.ts` — call sites ~:341, :376, :410; `checkPitchLiveness` ~:247-268; `titleFromHtml` ~:243; `pitchLiveUrl` :66.
- `scripts/libraries/contracts.ts` :19-22; `scripts/libraries/halt-codes.ts`; `scripts/libraries/generate-schemas.ts`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` :571-585; `examples/satellite-network-config.example.json` :120-122; `examples/satellite-network-config.local-qa.example.json` :123-125.
- `test/_helpers/site-fixture.ts` :73-75; `test/subroutines/validation/liveness.test.ts`; `test/deploy-core.test.ts` (fetch-stub pattern :37-50, pitch subfolder test :175).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — `node:dns/promises` precedent.
- Skill folder `ponytail.md`.

## 4. Change list and interfaces

**`scripts/libraries/halt-codes.ts`**: add `"LIVENESS_SETTLE_TIMEOUT"` next to the liveness codes.

**`scripts/libraries/contracts.ts`**: in `NetworkConfig.infrastructure` replace `liveness_check_required?: boolean;` with `liveness_check_attempts?: number;` and `liveness_settle_timeout_sec?: number;`.

**Schema JSON**: replace the `liveness_check_required` block with `"liveness_check_attempts": {"type":"integer","minimum":1,"default":60}` and `"liveness_settle_timeout_sec": {"type":"integer","minimum":0,"default":1800}`.

**Examples**: delete the `liveness_check_required` line in each (keep JSON valid).

**`test/_helpers/site-fixture.ts`**: replace `liveness_check_required: true,` with `liveness_check_attempts: 2,` and `liveness_settle_timeout_sec: 5,`.

**`subroutines/validation/liveness/index.ts`** — rewrite:

```ts
import { lookup } from "node:dns/promises";
import { DeployLog, NetworkConfig } from "../../../scripts/libraries/contracts";
import { halt } from "../../../scripts/libraries/halt-codes";

const SETTLE_POLL_SECONDS = 5;

export type LivenessInput = {
  domain: string;
  url: string;
  config: NetworkConfig;
  skipLiveness?: boolean;
  dryRun?: boolean;
};

export type LivenessDeps = {
  lookup?: (hostname: string) => Promise<unknown[]>;
  sleep?: (ms: number) => Promise<void>;
};
```

`checkLiveness(input, deps = {})`: `skipLiveness` → `{skipped:true, reason:"operator requested liveness follow-up"}`; `dryRun` → existing synthetic 200 result; then settle: deadline `Date.now() + (config.infrastructure.liveness_settle_timeout_sec ?? 1800)*1000`, loop `lookupHost(domain)` (default `(h) => lookup(h, {all:true})`, errors and empty arrays count as unresolved) → return on success, else if `deadline - Date.now() <= 0` halt `LIVENESS_SETTLE_TIMEOUT` phase `"validation/liveness"` context `{domain, timeout_seconds}`, else `sleep(min(SETTLE_POLL_SECONDS*1000, remaining))` with `deps.sleep ?? Bun.sleep`. Then the existing probe loop with `attempts = config.infrastructure.liveness_check_attempts ?? 60`, same timeout/backoff reads, same halts, same return shape.

**`scripts/deploy-core.ts`**: satellite call sites → `checkLiveness({ domain: run.domain, url: `https://${run.domain}/`, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun })`; pitch → `checkLiveness({ domain: run.domain, url: pitchLiveUrl(run.domain, run.targetPath), config: run.config })`. Delete `checkPitchLiveness` and the file-level `titleFromHtml`.

**`test/subroutines/validation/liveness.test.ts`**: port the two existing tests to the new signature (inject `lookup` resolving + `sleep: async () => {}`); add settle-success (lookup rejects twice then resolves, fetch called once), settle-timeout (`liveness_settle_timeout_sec: 0`, lookup rejects, expect `LIVENESS_SETTLE_TIMEOUT`, fetch spy uncalled), configured-attempts (`liveness_check_attempts: 2`, fetch always throws, `LIVENESS_CHECK_FAILED`, fetch called exactly twice).

**`test/deploy-core.test.ts`**: add `mock` to the bun:test import; file-level mutable `let lookupImpl` defaulting to resolve `[{address:"203.0.113.1",family:4}]`, reset in `beforeEach`; hoisted `mock.module("node:dns/promises", () => ({ lookup: (h: string, o?: unknown) => lookupImpl(h, o) }))` (only `lookup` is imported by the module graph). New test: `lookupImpl` rejects → `runPerSiteDeploy` rejects `LIVENESS_SETTLE_TIMEOUT`, `09-deploy/deploy_error.json` `error_code === "LIVENESS_SETTLE_TIMEOUT"`, ledger `phase_log` last entry `error === "LIVENESS_SETTLE_TIMEOUT"`. Existing pitch-subfolder test already asserts the pitch URL is fetched — it now proves the shared loop; leave it.

**Docs**: `subroutines/validation/liveness.md` — describe settle-then-probe and the new code; `kit/quickref.md` — add `LIVENESS_SETTLE_TIMEOUT` to the code list, name the two new config keys in the config line; `SKILL.md` subroutine table row — mention DNS settle.

**Regenerate**: `bun run skills:generate-schemas` updates `data/deploy-error.schema.json`.

## 5. Do-not

- Do not add settle as a separate deploy-core call or export; it lives inside `checkLiveness` (D1) so skip/dry-run short-circuit it for free.
- Do not add new keys to the examples; defaults carry (D7).
- Do not touch `dev-cf-workers-deploy`, ledger, preflight, or post-deploy code — out of leaf scope.
- Do not weaken or skip existing tests; a conflicting requirement is a mismatch — return it with evidence instead of changing scope.

Reasons restated: settle placement keeps flag semantics correct; minimal diffs keep review surface small; mismatches come back to B, not silent scope changes.

## 6. Ordered steps

1. Write the three new liveness.test.ts cases + port existing two; run `bun test ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` — red (new signature doesn't exist).
2. Rewrite `liveness/index.ts`; rerun — green.
3. halt-codes.ts, contracts.ts, schema, examples, fixture edits.
4. deploy-core.ts edits; add the `mock.module` + settle-timeout e2e to deploy-core.test.ts; run `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — green.
5. `bun run skills:generate-schemas`; confirm enum diff adds only `LIVENESS_SETTLE_TIMEOUT`.
6. Doc edits (liveness.md, quickref.md, SKILL.md).
7. `grep -rn liveness_check_required .` — zero hits.

Advisory size: ~11 files, under 45 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6`. Per-step red/green uses `bun test` on the touched test files as named in section 6.

## 8. Done-when, evidence and report

All criteria green with pasted command output; `bun test ./.claude/skills/dev-cf-pages-deploy/test/` passes; changed-test command passes; grep shows zero `liveness_check_required`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
