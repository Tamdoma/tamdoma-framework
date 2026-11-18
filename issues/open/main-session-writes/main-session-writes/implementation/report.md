# Implementation report: main-session-writes

Leaf #661. Delegated run: one wave, three workers (U1–U3) at `/home/ivan/.akrogon/worktrees/framework/main-session-writes-u{1,2,3}`, each created detached at lane HEAD `926334d2b6`, all landed by cherry-pick, worktrees removed. Base `5dd899868d` (AKROGON_BASE). Committed head `7381cd8bb4`. No refresh moved the branch (origin/main unchanged across both fetches).

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — new `declaredOutputWindowKeysForPath(normalizedPath, now)` returning live covering window keys; the scan was factored into `liveDeclaredOutputWindowKeys` shared with `anyLiveDeclaredOutputWindow` (D1).
- `.claude/hooks/infrastructure/hook-state.ts` — re-export of the new lookup.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — admission split: worker keeps any-live-window; main admitted only when every covering window's dispatch skill passes `isInlineSkill`, windows with no resolvable dispatch record refuse (D2); header comment updated.
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `readAuthoringDecisions` extracted; absent authoring file materializes `{version: "1.0.0", decisions: []}` through the same normalize/validate/write pipeline; present-but-invalid still throws (D3).
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — first-run sentence.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — user/ plan path in step 5 and the handoff, discovery reads the pack-root `promotion.yaml` and lists site packs, `consumers:` append and YAML block deleted, diagram line updated (D4).

## Worker returns (folded)

- U1 `8b110fdfc5` → lane `3b672647fe`: 32/32 `declared-output-window.test.ts` green incl. new case; `hooks:typecheck` clean.
- U2 `22384dd4de` → lane `0512aac8f0`: 63/63 redirect-continuity fixtures green incl. new case; typecheck clean.
- U3 `3e7ff61a4a` → lane `7381cd8bb4`: 12/12 `blueprint-checkpoint-cadence.test.ts` green incl. three new cases.

## Commands and proofs (all on head `7381cd8bb4` unless named)

| Command | Label | Commit | Result |
|---|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts` | `check u1-window-tests: 0 .../check-u1-window-tests-1794993974111-3703815.log` | `3b672647fe` | green, 32 pass — C1/C2 |
| `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | `check u2-propose-fixtures: 0 .../check-u2-propose-fixtures-1794993982190-3708696.log` | `0512aac8f0` | green, 63 pass — C3 |
| `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` | `check u3-blueprint-docs: 0 .../check-u3-blueprint-docs-1794993984572-3710158.log` | `7381cd8bb4` | green, 12 pass — C4-doc/C5 |
| `bun test --isolate ./.claude/hooks/tests/validate-orchestrator-work.test.ts` | `check c4-verdict-final: 0 .../check-c4-verdict-final-1794994004817-3720327.log` | `7381cd8bb4` | green, 3 pass — C4 verdict |
| `akrogon verify` | receipt | `7381cd8bb4` | `verify leaf 7381cd8bb4...: green` |

Criterion map: C1/C2 proven by the new window-admission case (red at base, green at head); C3 by the absent-authoring case (red on ENOENT at base, green at head); C4 by the blueprint section case plus the user-lane write verdict; C5 by the discovery/finalize section cases (red at base, green at head). Red evidence and deliberate-break logs recorded in `plan.md`.

Wall time (minutes-sized): `verify-redirect-continuity-fixtures.ts` ~8 min; `akrogon verify` ~10 min.

## Known limitations and unverified criteria

- A stale `mapping-decisions.json` is always regenerated from the authoring YAML (design reading; plan D3 note).
- `verify-redirect-continuity-fixtures.ts` runs as one suite; no slice command exists.
- No unverified criteria.

## Grants / blockers

- None. No `Missing:` lines on `akrogon status`; no live or paid operations.

## check.fix — review-B F1 (2026-11-18)

Handed to A: the C5 discovery test judged the blueprint section with an English-keyword regex (`/root[^\n]*`promotion\.yaml`/`), a proxy for the model-authored instruction. Correction: the blueprint now names the literal record path `.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml` (criterion 5's value has a named literal source, so it is no model-choice reading) and the test asserts that literal path.

- Before/after commits: `7381cd8bb4` → `6ed5cc714` `test(#661): discovery asserts the literal root promotion path (review F1)`.
- Corrected expectation shown red on the reviewed head before the blueprint change: `check f1-corrected-red: 1 .../check-f1-corrected-red-1794994310041-3815250.log` (`deliverable-discovery` lacked the literal path).
- Green after the blueprint change on `6ed5cc714`: `check f1-corrected-green: 0 .../check-f1-corrected-green-1794994318703-3815487.log` (12 pass).
- `akrogon verify` receipt on `6ed5cc714`: green.
- `plan.md` C5 proof account corrected the same day. Other criterion proofs unchanged (repair touched only the blueprint and its test).
- Refresh ran twice; origin/main unchanged, base `5dd899868d`, head `6ed5cc714`. Prior reviewed base `5dd899868d`, prior reviewed head `7381cd8bb4`; handed-off base `5dd899868d`, head `6ed5cc714`.
