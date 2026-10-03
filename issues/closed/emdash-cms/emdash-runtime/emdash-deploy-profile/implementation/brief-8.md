# Brief-8: emdash fixtures plus profile tests

## 1. Goal

Cover the profile library, runner and new REST methods with fixtures plus red-green tests. Plan D13 test slice one.

## 2. Numbered acceptance criteria

1. `test/fixtures/emdash-project/` holds a starter tree, good plus bad receipt and dist configs, subscription captures for full, missing-workers and missing-images plans, sender subdomain captures for ok, missing and disabled, an empty-secret case, and a dry-run output sample. Each test copies fixtures into a temp root and never mutates the committed tree.
2. Renderer tests prove production bindings, always-on EMAIL, cron, placement, flags, observability and vars, drill contrast with no send_email plus empty crons plus workers_dev true, drill output passing with drill bindings and halting with required bindings, and `INVALID_CONFIG` on each missing resource id.
3. Checker tests prove halts on bad configPath, missing main file, missing `src/worker.ts` and missing binding, plus a passing proof with exact shape.
4. Account resolve tests prove sender plus names return, registry default names, and empty-sender halt.
5. Preflight tests prove every halt with its code: both paid plans missing, 403 naming Billing Read, empty sender, sender missing plus disabled, empty secret, six missing-permission cases, and wrong wrangler version, plus one full pass.
6. Runner tests prove project-local spawn path plus cwd, missing-binary halt before spawn, secretPut stdin plus redaction, and exportToFile placeholder plus file write.
7. New REST method tests prove exact method plus URL plus mapping for all twelve via fetch stubs. The test file imports no `deploy-core`.

## 3. Read-first list

- Plan D5, D6, D7, D8, D12, D13 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (landed API)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` l.480-560 (fetch stub plus spawn stub patterns to copy)
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `test/fixtures/emdash-project/` and `test/emdash-profile.test.ts` only. Prerequisites: brief-1, brief-3, brief-4, brief-6 landed.

- Fixture main value: `dist/server/entry.mjs`, present as a file in the good tree. Receipt configPath good value `dist/server/wrangler.json`, bad value `dist/other/wrangler.json`.
- Subscription entries follow plan D6 literal field rules. Sender entries are `{subdomain, enabled}`.
- Spawn stubs capture the full input (cmd array, cwd, stdin, env keys) and return canned stdout plus exit code. Capture the real `Bun.spawn` at module top before stubbing.
- Fetch stubs return canned Cloudflare envelopes per URL plus method. The 10000-code case uses a fake client throwing the shaped `DeployHalt` since transport never surfaces codes otherwise.
- Fixtures use typed shapes or `satisfies`, never `as unknown` casts. Copy helper: recursive copy of the committed dir into `mkdtemp` roots.
- Targeted run: `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit library code to fit tests. A failing meaningful test is a mismatch with output pasted. Exception: a revised brief from A.
- Do not import deploy-core. The typechecked surface stays small by design. Exception: none.
- Do not mutate committed fixtures from tests. Copies keep parallel runs hermetic. Exception: none.
- Do not use `as unknown` casts or zero-test-green path forms. Use typed fixtures and the `./` prefix. Exception: none.
- Restated: tests judge code because the library units own behavior, imports stay narrow because typecheck cost grows with the program, fixtures stay pristine because mutation breaks reruns, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Write the fixture tree (AC1).
2. Write renderer tests red then green (AC2).
3. Write checker plus account tests red then green (AC3, AC4).
4. Write preflight tests red then green (AC5).
5. Write runner plus REST tests red then green (AC6, AC7).
6. Run the targeted file plus changed tests, commit only this chunk.

Advisory size: about 2 paths and under 20 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted file run from section 4. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the targeted file passes, changed tests pass, and exactly the two owned paths are committed. Paste command results with test counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
