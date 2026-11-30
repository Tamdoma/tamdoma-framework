# Report: launch-doc-rules

Serial-solo run (one unit per plan.md); A implemented with no workers.

## Base, head and refresh

- Refresh at pass start: prior base `3349fa3e73`, prior head `44d39ba005` → new base `d568b9e2e0` (origin/main), new head `08312438d5` (rebase, no conflicts).
- Final base `d568b9e2e01e4f67a1754922ec037c2d741ab7b6` (AKROGON_BASE), committed head `a1eaa34974485ccc318d50ae90fbe0995f6be84a`.

## Changed files and reasons

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (a1eaa34974): deleted the preflight brand-file block (the `logo.*` / `favicon.*` filename check that refused converted sites whose logo `site-chrome.json` names is not called `logo.*`, #899), the now-dead `readdir` import, and the docstring clause narrating the deleted halt. `collectConvertFitFindings` is the one logo and favicon rule (plan D1/D2).
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (planning commit 08312438d5): AC1 brand case asserts convert-fit's `BRAND_FILE_MISSING` once per halt with no absolute brandDir, plus the positive renamed-logo pass case (plan D3).
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (planning commit 08312438d5): dropped the SKILL.md catalog row assertions e52c065536 outdated (#911); go-live-ready.md assertions kept (plan D4).

No doc update owed: plan D5 checked `subroutines/launch/launch-preflight.md` ("brand files" stays true through convert-fit) and `subroutines/convert.md` (`BRAND_FILE_MISSING` row already documents the surviving rule). No AREA.md, README or index line names the deleted behavior.

## Commands run with results

| Command | Commit | Result | Artifact |
|---|---|---|---|
| `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (criterion 1 proof) | `a1eaa34974` | 13 pass 0 fail | `implementation/check-final-c1-preflight-proof-1795885773850-1248938.log` — `check final-c1-preflight-proof: 0` |
| `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` (criterion 2 proof) | `a1eaa34974` | 1 pass 0 fail (35 filtered) | `implementation/check-final-c2-goliveready-proof-1795885774548-1249250.log` — `check final-c2-goliveready-proof: 0` |
| `akrogon verify` (setup + cheap on fresh checkout) | `a1eaa34974` | `verify leaf a1eaa34974485ccc318d50ae90fbe0995f6be84a: green` | `implementation/check-setup-1795885778218-1249853.log`, `implementation/check-cheap-1795885803423-1249853.log` |

Earlier green in-pass: `green-c1-preflight-after-fix` exit 0 on the uncommitted fix (`implementation/check-green-c1-preflight-after-fix-1795885757377-1246241.log`); superseded by the final proof on the committed head, which is the proof of record.

## Done-criteria

1. Renamed-logo pass, convert-fit's finding once for missing files — green, criterion-1 proof above.
2. `-t "go-live-ready doc"` passes — green, criterion-2 proof above; its red on main was recorded at planning (`check-base-c2-goliveready-red`).

No unverified criteria.

## Known limitations

- `test:emdash-launch` is wired into no `framework:verify` lane, so `akrogon verify` does not run these files; the criterion proofs run by their own commands (carried from plan.md).
- No paid or live run in this leaf; no grants used; no env inputs needed.
