# Intake: bun-1-5-0-runtimes

## Scope

Main is green on Bun 1.5.0, the version this machine runs.

## Provenance

- Operator: door message 2026-12-24 (door t4vv)
- GitHub: Tamdoma/tamdoma-framework#1091 (issues/seeds/1091-check-site-design-save-check-tests-fail.md)

## Source: operator door message 2026-12-24

approve 1.5 and make it work

## Source: Tamdoma/tamdoma-framework#1091

# check-site-design save-check tests fail on main: 21 of 57 in check-site-design.test.ts and check-site-design-reachability.test.ts get exit 1 where 0 is expected

Source: Tamdoma/tamdoma-framework#1091
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1091

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On origin/main `6c2704d3f8c9ff0850cad0b84ddb9109bb4debc7`, run on 2026-12-21:

```
bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts
```

exits 1 with 36 pass / 21 fail. Every failing test asserts `expect(result.status).toBe(0)` on the `check-site-design.ts` save check and receives 1, for example:

```
(fail) check-site-design rendered reachability > a chrome.html footer link to the contact route makes the same site pass
(fail) check-site-design render coverage > the committed packages pass the save check silently
(fail) check-site-design render coverage > the committed packages pass under their seeded static specs
(fail) check-site-design pinned renderer prepare > resolution order: upgrade file over build record over RENDERER_VERSION
(fail) check-site-design design constraint > the hue interval wraps 0/360: inside passes, outside fails
(fail) check-site-design client-link own-block rule > a slot alone in its own block passes with other footer text in sibling blocks
```

The other failing titles are in render coverage (sticky/static pinning, spec agreement, nav_links, split-name form, client-link footer, rank site, details.site-nav-group) and pinned renderer prepare (1.12.0 vs 1.15.0).

The same 21 titles fail on leaf head `c8786fd83d0be214f19b1329141c0485e40402f2` (leaf frozen-drip-docs, a docs-only diff of three Markdown files), and its land run `5a13bd94-fb76-446a-b587-79e5ac636b44` exited red on them in `test:lane-shared` (`framework:verify` exit 1). The retry on the head and the run on the base gave the same result.

## Location

`.claude/skills/_shared/scripts/check-site-design.test.ts` and `.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`, which spawn `bun .claude/skills/_shared/scripts/check-site-design.ts <siteRoot>`; merge suite lane `test:lane-shared`.

## Reproduction

Run the command above at origin/main `6c2704d3f8`. Seen on every run so far (head narrow rerun, base run, land run). Kept logs: `issues/chart/legacy-ledger-drip/direct/check-site-design-base-1797876682136-293280.log` (base) and `issues/open/legacy-ledger-drip/frozen-drip-docs/implementation/check-verify-1797876561371-110952.log` (land run).

## Expected behavior

The committed test packages pass the save check (exit 0) and the suite is green on main.

## Urgency

Any leaf landing on framework now exits red in `test:lane-shared`. Leaf frozen-drip-docs (#1090) is stopped `failed` with main red until this is green. Workaround: Not provided.

## Suspected cause

No supported hypothesis. The check's own output for a failing staged site was not read; that output is the evidence needed next. The cause is not in the leaf's docs-only diff, since the base fails the same titles.
Whose view: agent.
Files read: `.claude/skills/_shared/scripts/check-site-design.test.ts` (imports, `runCheck` spawning `check-site-design.ts`).
Not inspected: `check-site-design.ts` output, recent changes to the renderer versions or site packages the tests stage, and whether the tests depend on the run date.
Related reports: none found (repo Tamdoma/tamdoma-framework, `--author @me` since 2026-12-19, and keyword "check-site-design", states all, limit 10; #546, #609, #1019 concern other save-check rules and are closed).

## Agent findings

- The 21 red save checks come from `render-sites.ts`, which refuses a Bun version that is not in the frozen renderer's `runtimes.json`. The list ends at 1.4.5.
- The two red signal tests in `run-with-root-state-guard.test.ts` come from their own helper. Bun 1.5.0 exits with code 13 when a script waits only on a promise that never settles. The helper used that wait to stay alive, so it was gone before the signal came. With a timer instead, the runner re-raises SIGTERM and SIGINT on both 1.5.0 and 1.4.5.
- `fixtures/agent-ledger/lock-holder.ts` stays alive the same way. Its tests still pass on 1.5.0, but the holder is dead while they run.
- No other tracked script waits like that.
