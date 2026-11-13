# Implementation report: reasoned-map

Seat A, implement pass, 2026-11-12. Delegated mode (`implement: subagents`), wave 1 held two units (U1 code+fixtures, U2 docs), each in its own worktree at `<store>/reasoned-map-u1`/`-u2`, both worktrees removed after cherry-pick.

Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851` (origin/main, unchanged by the post-work refresh — branch stayed current). Head: `c0a4577c39`. Branch commits: `5c78d233f` (planning-pass red tests), `4eb87eddde` (U1, cherry-picked from `2e33ee29de`), `c0a4577c39` (U2, cherry-picked from `9e1a6432de`).

## Changed files and reasons

- `.claude/skills/dev-build-redirects/schemas/{mapping-decisions,proposed-redirect-map,approved-redirect-map}.schema.json` — `reason` required on `redirect`/`merged`/`external` rows, same `allOf` block that requires `target` (D1).
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — exported `parseDocument`, new `buildFanIn` with `FanIn`/`FanInRow`/`FanInSource` types and `RULE_EMITTING` set; groups rule-emitting entries by stored target, count desc + target-asc tie-break, `live_routes` in entry order (D3).
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `materializeMappingDecisions` pre-parses the authoring file and throws one error naming every reasonless rule-emitting source before schema validation; result line spreads `buildFanIn` (D2, D4).
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` — fan-in on the success result line and inside the unresolved-halt payload (D4).
- `.claude/skills/dev-build-emdash/test/fixture/inputs/approved-redirect-map.json` — `reason` on 4 rows (schema-validated by `fixture-structure.test.ts`); `fixture-simple-banner/inputs/approved-redirect-map.json` — `reason` on 1 row (keeps every committed approved map contract-valid, D6).
- `.claude/skills/dev-build-redirects/subroutines/phases/{propose-map,review-and-freeze}.md`, `SKILL.md`, `kit/quickref.md`, `.claude/extensions/redirect-continuity/extension.md` — agent-drafts-reasoned-decisions wording, fan-in review pointer, Google site-move guidance, `excluded`-reason invariant mirrored for rule-emitting rows (D7).
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — planning-pass test commit only (4 criterion tests + reasons on schema-validated fixture data); unchanged during implement.

## Commands run with results

| Check | Exit | Log | Ran on |
|---|---|---|---|
| `reasoned-map-install` (`bun install --frozen-lockfile --backend=copyfile`) | 0 | `check-reasoned-map-install-1794524026530-2541930.log` | plan pass |
| `reasoned-map-tsc` (`bun run test:redirect-continuity:tsc`) | 0 | `check-reasoned-map-tsc-1794524029296-2542221.log` | plan pass, red tests |
| `reasoned-map-fixtures-red` (`bun run test:redirect-continuity:fixtures`) | 1 | `check-reasoned-map-fixtures-red-1794524032482-2542801.log` | plan pass, intended red (3 criterion tests) |
| `u1-tsc`, `u1-fixtures`, `u1-emdash-fixture` (worker U1) | 0,0,0 | `check-u1-tsc-1794524222520-2689475.log`, `check-u1-fixtures-1794524226655-2691500.log`, `check-u1-emdash-fixture-1794524233034-2699702.log` | u1 worktree |
| `u2-stale-wording` (worker U2; grep exit 1 = no stale wording, expected pass) | 1 | `check-u2-stale-wording-1794524191369-2661485.log` | u2 worktree |
| `reasoned-map-fixtures` (`bun run test:redirect-continuity`) | 0 | `check-reasoned-map-fixtures-1794524261888-2721726.log` | lane after U1 pick |
| `reasoned-map-emdash-fixture` (`bun test --isolate ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts`) | 0 | `check-reasoned-map-emdash-fixture-1794524278308-2742488.log` | lane head |
| `reasoned-map-criterion4` (stale-wording grep) | 0 | `check-reasoned-map-criterion4-1794524278492-2742940.log` | lane head |
| `akrogon verify` (fresh-checkout `cheap` check) | green | `verify leaf c0a4577c39406c1c79b53aeb789525bd4863abb3: green` | committed head |

Wall times (seconds, all runs): fixture suite 2.2s; tsc 1.0s; emdash fixture 54ms; verify ~3min end to end (dominated by unrelated suites; the `cheap` aggregate passed whole).

## Grant/count lines

No grants, no paid or live operations. All launches were local `akrogon run-check`/verify; no `.env` touched; `akrogon status` showed no `Missing:` names.

## Done-criteria proof mapping

1. **C1 refused/proposed/frozen/emitted** — test `reasonless rule-emitting decisions are refused with every source listed` + `an excluded row without reason or confirmation still fails at materialization` + existing `unresolved or unconfirmed exclusions never freeze` and `list inventory runs the real propose freeze emit verify chain` (now running reasoned decisions through emit+verify). Green at `reasoned-map-fixtures` on `4eb87eddde`/`c0a4577c39`.
2. **C2 fan-in numbers and live-route list** — test `proposal and freeze result lines carry the fan-in view and live-route sources` asserts `/` count 8, share_of_all 0.8, share_of_redirected 1, 8 sources with reasons, `live_routes` = `/`,`/about` on both result lines.
3. **C3 ordering + external** — test `the fan-in view lists targets largest count first and carries external targets` asserts `/a,/b,https://archive.example.com/x` positional order and external row with reason.
4. **C4 text** — `reasoned-map-criterion4` grep: zero stale wording (`operator-authored`, `infer decisions`, `invent mappings`) in the five docs; review text read for the fan-in pointer and Google guidance during the U2 diff review.

## Worker returns

- U1 (`2e33ee29de` → `4eb87eddde`): 8 owned files, all checks green, no limitations, none unverified. Earlier u1-emdash-fixture exit-1 was a bun dot-path invocation quirk, rerun green — no product cause.
- U2 (`9e1a6432de` → `c0a4577c39`): 5 owned files, stale-wording grep clean, no limitations.

## Known limitations

- Persisted maps (proposed/approved artifacts) carry no `fan_in`; the view is result-line only per design (D5). A reviewer of an old map file must rerun a CLI to see concentration.
- A consumer's stale `mapping-decisions.yaml` with reasonless rows now fails at proposal with the listing; the fix is adding reasons, no migration (D8).
- `quickref.md` and `propose-map.md` wording compresses the drafting/checkpoint flow; exact phrasing is judgment for check review.

## Unverified criteria

None.
