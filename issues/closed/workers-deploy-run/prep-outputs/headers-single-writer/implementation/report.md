# Implementation report: headers-single-writer

Base `6badb4648` (origin/main at implement start; leaf rebased 7190ac4b6 → 6badb4648 before wave 1, clean). Head `1b3e20f3e`. Delegated run, `implement: subagents`.

## What changed and why

| Commit | Files | Why |
|---|---|---|
| `2551c71a9` | csp-compiler.test.ts, csp-headers-freshness.test.ts (new), csp-build-materialization.test.ts, csp-spine.test.ts, csp-spine stages.json, deploy-core.test.ts, write-profile.test.ts | Planned criterion tests, committed red-first at plan.synthesis with Test-Change trailers |
| `67f339397` (u1) | `csp/scripts/write-policy.ts`, new `csp/security-headers.ts` | D1-D5: whole-`_headers` render (baseline headers + workers.dev noindex rule + security.headers override/refusal), `renderHeaders`/`parseSecurityHeadersFromYaml` exports, moved sync parser, usage-comment fix |
| `fe104f83a` (u4) | setup.md, post-build-gate.md, csp-security-guide.md, SKILL.md, emit-deploy-config.md | D6: docs describe the new behavior; `HEADERS_STALE` remediation row; `dist_root` recast as the static byte-equality check |
| `9a99daefa` (A) | whole-skill-default.md | Same diff made its duplicated `csp-freshness` checklist line stale — updated to name the whole-file compare |
| `da87d4c10` (u2) | deploy-core.ts, halt-codes.ts, deploy-error.schema.json, kit/quickref.md | D7-D9: prep `dist_root` → `!emdash` byte-compare halting `HEADERS_STALE` naming both paths, `csp_headers_absent` removed, `loadAnalyticsHeaders` wrapper over `parseSecurityHeaders`, `HEADERS_STALE` in both lists (quickref row authorized mid-run — the deploy invariant test pins it) |
| `e9a38277d` (u3) | verify-csp-freshness.ts | D6 code: whole-file compare via `renderHeaders` (`HEADERS_STALE reason=missing|drift`), record checks gated on `hasCspRecord` so the compare always runs |
| `1b3e20f3e` (A) | learnings/LESSONS.md + history | Reusable lesson: `refs/stash` is shared across worktrees — a u2 worker's stash swapped with a sibling leaf's mid-run (recovered, verified clean). Guards: workers stage WIP commits, no `git stash` |

Waves: W1 = u1 (writer+parser) + u4 (docs); W2 = u2 (deploy-core) + u3 (freshness) — regrouped at implement because u2 imports u1's new module (recorded in plan.md Implementation notes).

## Proof results (per done-criterion)

All run via `akrogon run-check`; logs under `<leaf>/implementation/`.

| # | Command | Commit | Result |
|---|---------|--------|--------|
| 1+2 | `bun test .claude/hooks/tests/csp-compiler.test.ts` | `67f339397`→final `check u1-verify`/`c1c2-final` | 26/26 pass, `check c1c2-final: 0` …/check-c1c2-final-1792133332243-1563232.log (red-on-base recorded in plan.md) |
| 3 | `bun test .claude/hooks/tests/csp-headers-freshness.test.ts` | `e9a38277d`→final | 3/3 pass, `check u3-verify: 0` …/check-u3-verify-1792133109892-1326947.log |
| 4 | `bun test deploy-core.test.ts -t '_headers…'` + full file | `da87d4c10`→final | filtered 8/8 `check u2-verify: 0`; full file red under default timeout (`check c4-prep-full: 1`, unrelated load-dependent case); F1 repair reran the file under the existing package runner's timeout: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 319/319 pass, `check c4-full-30000: 0` …/check-c4-full-30000-1792133912057-2101173.log |
| 5 | `bun test write-profile.test.ts` | `1b3e20f3e` | 14/14 pass, `check c5-emdash-full: 0` …/check-c5-emdash-full-1792133310625-1532859.log |
| 6 | `bun test csp-build-materialization.test.ts` | `fe104f83a`+`9a99daefa`→final | 15/15 pass, `check u4-verify: 0`, `check c1c2-final: 0` |
| suite | `bun test csp-spine.test.ts` (full, incl. astro build fixture) | final | 20/20 pass, `check csp-spine-full: 0` …/check-csp-spine-full-1792133318149-1554625.log |

`akrogon verify` on `1b3e20f3e`: `verify cheap: 0` …/check-cheap-1792133388085-1601351.log → `verify leaf 1b3e20f3e…: green`. Correction (F1): `framework:verify:cheap` does not include `deploy-core.test.ts` or `test:cf-workers-deploy` — the earlier claim that verify ran that file was unsupported; its green evidence is `c4-full-30000` above.

## Wall times for minutes-sized commands

- `deploy-core.test.ts` full file: ~79 s (leaf), plus u2's own full run ~5 min in its worktree
- `write-profile.test.ts` full: ~25 s
- `akrogon verify` (fresh checkout, all `checks`): ~5 min wall

## check.fix repair (2026-10-16, slot A, for review-B F1–F3)

Refresh: rebased the branch onto `origin/main` `ed26213a6` (prior base `6badb4648`, prior head `1b3e20f3e`; handed-off head after repairs below). All seven leaf commits rebased clean.

- **F1 (criterion 4 full file)** — Root cause was command/timeout mismatch, not a product defect: the planned bare `bun test` applies bun's 5 s default per-test timeout, while the existing runner `test:cf-workers-deploy` uses `--timeout=30000`; the `join bring_up` case needs >5 s under load. Reran the exact file with the package runner's timeout: `akrogon run-check --name c4-full-30000 -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 319 pass / 0 fail (`check c4-full-30000: 0`). Report's verify-coverage claim corrected above.
- **F2 (deliberate-break evidence)** — Criterion 2: disabled the security.headers override merge in `renderHeaders` (`write-policy.ts`) → `bun test csp-compiler.test.ts` 25 pass / 1 fail, the override case red (`check break-override-c2: 1` …/check-break-override-c2-1792133804227-2047832.log). Criterion 3: skipped the whole-file compare in `verify-csp-freshness.ts` → `bun test csp-headers-freshness.test.ts` 0 pass / 3 fail (`check break-compare-c3: 1` …/check-break-compare-c3-1792133819158-2055446.log). Both breaks reverted (never committed); restored green on `b084d83d3`: `check c3-restored-green: 0` …/check-c3-restored-green-1792133822588-2073136.log (29 pass).
- **F3 (prose assertion)** — `556d5a003` replaces `toContain('every static build')` with `toContain('write-policy.ts')` in `csp-build-materialization.test.ts` (function-over-form; the remaining doc assertions check fixed identifiers). `Test-Change` trailer cites review-B F3. Green: `check f3-doc-test2: 0` …/check-f3-doc-test2-1792133785711-2039567.log (15 pass).

## Known limitation / environmental finding

`upload deploy config > join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` exceeds bun's default 5 s test timeout under parallel load (gitfile error `unchanged-output.ts:955` after the timeout kills its sandbox). Red under the bare `bun test` command on head, on clean `origin/main`, and inside u2's worktree; green under the configured runner's `--timeout=30000` (`c4-full-30000`) on this head. Nothing in `git diff` touches that path; the flake is pre-existing and unrelated to the leaf.

## Unverified criteria

None — all six criteria have green proofs on the committed head, including the deliberate-break recordings for criteria 2 and 3; c5 was a green-on-base regression guard by design.
