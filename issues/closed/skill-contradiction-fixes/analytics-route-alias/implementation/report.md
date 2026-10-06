# Implementation report: analytics-route-alias (C9)

Verdict: **look-alike** — no file changes. Lane HEAD `e612d10ee` equals base `e612d10ee`; worktree clean.

## Row record

Row C9: `default` and `plan` routes of `.claude/skills/arch-create-analytics-config/SKILL.md:160-171` list identical subroutines.

```yaml
  default:
    - prep/analyze-requirements
    - decisions/container-type
    - api/fetch-docs
    - planning/generate-desired-state
    - output/write-deliverables
  plan:
    - prep/analyze-requirements
    - decisions/container-type
    - api/fetch-docs
    - planning/generate-desired-state
    - output/write-deliverables
```

Both lists byte-identical; identical lists cannot state conflicting steps.

## Evidence

Full citations in `implementation/row-record.md`. Summary:

- E1: lists identical (quoted above).
- E2: no implicit default — `resolveRouteEntries` (`subroutine-registry.ts:155-166`) is exact-key; `inject-context.ts:9-11` "No implicit default route"; `context-build.ts:143-152,199` fails hard on missing/unknown route.
- E3: all four `analytics-config` blueprint phases dispatch `route: plan` (advertising-landing-page.md:94-98; ecommerce:122-126; local-business:124-128; national-brand:122-126).
- E4: every `route: default` blueprint phase names another skill; zero for arch-create-analytics-config.
- E5: `analytics-config-contracts.test.ts` asserts `execute`, `preflight`, `offer-import-*` routes only; nothing requires `default` present or absent.
- E6/E7: created identical in `e4c2ee9ef` (routes map authored with `default` required on all 41 routed skills, named routes mined from blueprint dispatches); blueprints have dispatched `route: plan` since `8803fbefb`.
- E8: missed-caller hunt by the second agent: none found.

## Second agent

Accepted as look-alike, recorded in `row-record.md` `## Second-agent verdict` (worker sa-2, transcript `2026-10-05T16-56-58-166Z_01a10cff-4436-706f-b356-750484987119.jsonl`). No typed rejection; no judge or count rule needed.

## K11 note

`default` is unreachable (exact-key lookup, no caller) but kept per dead-text retention — whether intended alias or dead convention is moot for behavior since the lists are identical.

## Changed files and reasons

None. Look-alike row: brief requires no file changes.

## Commands run

| Command | Result | Wall time |
|---|---|---|
| `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` | pass, 1 test | <1s |
| `bun run hooks:parity` | pass, 17 tests | ~1s |
| `bun run contracts:verify` | ok (3 pre-existing warns, malformed outputs_written in test-audit-backlink-portfolio) | ~2s |
| `bun run test:consent-jurisdiction` | PASS, all fixtures | ~2s |
| `bun run test:analytics-selftest-aggregation` | pass, 4 tests | ~2s |
| `bun run test:offer-tracking` | PASS, 8 events 0 ignored; fixture halts expected | ~3s |
| `bun run hooks:selftest` | pass, 2196 tests / 146 files | 117s |
| `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` | pass, 3 tests | <1s |

All commands run at HEAD `e612d10ee`, which is also the base; the diff is empty so head and base results coincide.

## Done-criteria

1. C9 recorded as look-alike with both route lists quoted, contracts-test and blueprint-dispatch evidence, and the accepting second agent — satisfied by `row-record.md` plus this report.
2. Look-alike → no file changes — `git status --porcelain` empty, no commits made.

## Workers

- sa-1 (brief-1, proposer): evidence record, worktree `analytics-route-alias-u1`, removed.
- sa-2 (brief-2, second agent): accept verdict, worktree `analytics-route-alias-u2`, removed.

## Known limitations

Whether `default` is an intended alias or dead convention text cannot be distinguished from call sites; behaviorally moot (identical lists), recorded for K11. `contracts:verify` prints 3 pre-existing warnings on `test-audit-backlink-portfolio` outputs_written shape — out of scope, not a failure.

## Blocker (resolved by operator)

- Name/ID: `requireNonEmpty` gate at `akrogon/src/phase.ts:311-314,229` — `check.review` requires a non-empty `origin/main...HEAD` diff.
- Resolution: operator advanced the leaf past `check.review` directly to `merge`; B ran merge review `review-B.md` (rebases head to `47c35cf94`, all leaf checks pass).

## Merge check failure — red on base (check.fix finding)

Merge check `bun run framework:verify` failed at head `47c35cf94` (= origin/main, leaf diff empty). B recorded failing commands: `skills:typecheck`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network`, `test:satellite-content`, `test:emdash-kit` (exit 2 at merge).

Base-run rule executed: detached worktree `$TMPDIR/base-wicd` at `47c35cf94`, `bun install` (599 packages), `bun run framework:verify` → **exit 1, red on base**. Log: `$TMPDIR/base-framework-verify.log` (leaf TMPDIR `/tmp/akrogon-1000/analytics-route-alia-7fab0d2bfe18/`). Worktree removed after the run.

Base failing names and tail: `test:cf-workers-deploy` — `(fail) pinned Wrangler bundles the copied review wrapper and CSP contract` (timed out after 5000ms), `(fail) review wrapper bypasses non-HTML and injects both widget scripts exactly once` (timed out after 5000ms, ran 58s); `344 pass, 2 fail`, `Exited with code 1`. All other commands B listed as failed passed on base: `skills:typecheck` (Done in 1.75s), `test:render-satellite` (145 pass/0 fail), `test:renderer-colour` (PASS), `test:renderer-expectations` (PASS), `test:audit-satellite-network` (14 pass/0 fail), `test:satellite-content` (258 pass/0 fail), `test:emdash-kit` (116 pass/0 fail).

Interpretation: `framework:verify` is red at the leaf's base SHA regardless of the leaf (leaf diff is empty). The failing set differs between B's run and the base run — the suite is flaky/environment-sensitive under parallel load (the base run's two `test:cf-workers-deploy` failures are timeouts, and B's run came from the merge slot's own environment). Per the base-run rule, a red base ends the pass `failed`; the leaf cannot fix `main`'s suite inside its owned surfaces.

## Unverified criteria

None — both done-criteria satisfied; merge blocked by base-red `framework:verify`.
