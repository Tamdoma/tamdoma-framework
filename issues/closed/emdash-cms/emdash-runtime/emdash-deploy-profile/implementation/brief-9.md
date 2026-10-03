# Brief-9: deploy-core tests plus fixture shim

## 1. Goal

Cover the deploy-core branches and pins while keeping every existing test green. Plan D13 test slice two.

## 2. Numbered acceptance criteria

1. `createFixture` installs an executable `node_modules/.bin/wrangler` shim with mode 0755, `createRollbackClient` gains throwing stubs for the twelve new REST methods, the owned-region manifest test gains the `emdash_resources` entry in its expected object, `installLiveBringUpStubs` gains a GET branch for `/environment_variables` returning the SITE read-back, and the SITE build-environment test expects PATCH plus GET. All pre-existing tests pass with those five edits.
2. Runtime-absent and runtime-static prep render byte-identical `wrangler.jsonc` and `deploy.yaml` against `test/fixtures/static-baseline/`.
3. Emdash prep halts on missing `src/worker.ts`, passes on a no-finalizer tree writing no `_headers` and no `wrangler.jsonc`, and writes evidence without wrangler path.
4. Pattern-package wrangler equals the emdash pin file, and both pin files are equal.
5. Env template test proves all eight names are present.
6. Hermetic emdash bring_up with injected client, git fakes and spawn stubs persists read-back IDs before first render, reuses persisted IDs on rerun with no create calls, and records entry proof plus preflight plus secret names in evidence.
7. Hermetic emdash go-live with injected deps renders canonical config, records `emdash_site_url` from settings read-back, and leaves workers_dev out unless keep_enabled.

## 3. Read-first list

- Plan D2, D3, D9, D10, D12, D13 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (landed branches plus deps param)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` l.620-830 (fixture builders) plus l.538-620 (bring_up stubs pattern to copy)
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `test/deploy-core.test.ts` only, single-writer. Prerequisites: brief-1, brief-3, brief-7 landed.

- Shim content: `#!/bin/sh\nexit 0\n` plus chmod 0755. Stubs intercept spawns, the file only satisfies the existence pre-check.
- New describes append at file end: `emdash prep`, `static parity`, `pins`, `emdash bring_up`, `emdash go-live`. No existing test is edited except the two helpers.
- Hermetic bring_up: deps inject `createCfRestClient` returning a fake with preflight reads, lists returning fixed IDs, trigger audit entries, settings with EMAIL binding, plus git fakes recording calls and a `resolveTransportRemote` fake returning `{mode: "configured", name: "origin"}`. Spawn stub returns `{}` for creates, canned version for `--version`, canned dry-run output with a gzip figure under cap, and records every cmd plus cwd. Build script: temp package.json with `build: true`? No, the script must invoke `astro build` for the prep check but bring_up spawns it for real. Use a stub `bun`? Simpler: temp `node_modules/.bin/bun` shim is out of scope. Instead set build_command to `bun run build` with package script `build: "astro build"` and stub `Bun.spawn` to succeed any `bun run` invocation. The stub already intercepts all spawns, so no real build runs.
- Size check: canned dry-run stdout containing `4087.16 KiB gzip`.
- Go-live: injected settings return vars with the canonical SITE_URL, DNS stubs empty, readiness deps default with fetch stubs as in existing go-live tests.
- Fixtures use typed shapes or `satisfies`, never `as unknown` casts.
- Targeted run: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit library or schema code to fit tests. A failing meaningful test is a mismatch with output pasted. Exception: a revised brief from A.
- Do not rewrite existing tests. Append-only plus the five authorized edits: shim, throwing stubs, owned-region expected entry, environment-variables GET stub branch, PATCH-plus-GET expectation. Exception: none.
- Do not hit network, git remotes or Cloudflare. All external calls are stubbed or injected. Exception: none.
- Do not use `as unknown` casts. Use typed fixtures. Exception: none.
- Restated: this file is single-writer because parallel test edits collide, existing tests stay frozen because they certify static behavior, hermetic runs keep the suite offline, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Add the shim plus throwing stubs plus owned-region entry plus GET stub branch plus PATCH-plus-GET expectation and prove the existing suite green (AC1).
2. Add parity plus pin plus template tests red then green (AC2, AC4, AC5).
3. Add emdash prep tests red then green (AC3).
4. Add hermetic bring_up tests red then green (AC6).
5. Add hermetic go-live test red then green (AC7).
6. Run the targeted file plus changed tests, commit only this chunk.

Advisory size: about 1 file and under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted file run from section 4. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the targeted file passes, changed tests pass, and exactly the owned file is committed. Paste command results with test counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
