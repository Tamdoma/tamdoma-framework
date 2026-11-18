# Implementation report: finalize-single-writer

Serial-solo run (every plan wave held one unit); A implemented all three units in the leaf worktree. Base `f6d78babaa` → head `dfc655671f`. Refresh: `origin/main` unchanged, no rebase movement; `AKROGON_BASE` still `f6d78baba`.

## Changes

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — the keep-set assembly block replaced by a read-only preflight: unstamped keep-set evidence (file-name keyed, never the draft's `slug` field) is sorted into manifest units (`selectedPageSlugs` match), retained-with-drafts, and retained-missing-draft groups; one `EVIDENCE_UNSTAMPED` halt fires before `loadSite`, `sync` or any write, printing the resolved nine-positional `batch-lane.ts rewrite` command for manifest units, `assemble-page.ts <spec> <body>` per retained slug with both drafts, and the missing paths plus restore/update-cycle route otherwise. `assembleMain` import deleted; `networkControlRoot`/`rootSpecDir` imported for the round-dir and log-dir arguments.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `content-writing` added to `entry_phases` and to the Entry paragraph's list in the same edit.
- `.claude/skills/write-satellite-content/subroutines/phases/finalize.md` — new `## EVIDENCE_UNSTAMPED recovery` section: enter at `content-writing`, create the printed round dir + `objective.md`, run the printed rewrite command, dispatch emitted handoffs; retained drafts take the printed assemble command; missing drafts take restore or update-cycle.
- `.claude/skills/write-satellite-batch/SKILL.md` — the `FINALIZE_MANIFEST_SCHEMA_INVALID` sentence now names the `EVIDENCE_UNSTAMPED` halt before any write.
- One code adjustment over the plan: assemble-group lines carry the `site/slug` label so the halt names every affected page (C2's naming requirement); the command itself is unchanged after the label.

## Done-criterion proofs

| Criterion | Proof command | Result |
|---|---|---|
| 1+3 halt + rewrite recovery, filename-keyed | `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` | green on `dfc655671f` — `check c1-halt-recovery: 0` log `check-c1-halt-recovery-1794959455340-2356304.log` (16 pass incl. both new tests; red-before recorded at `check-c1-halt-recovery-1794959321176-2205723.log`) |
| 2 retained groups | same file run | green on `dfc655671f`, same log |
| 4 content-writing entry | `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` | green on `dfc655671f` — `check c4-entry: 0` log `check-c4-entry-1794959458275-2358434.log` (7 pass; red-before `check-c4-entry-1794959324122-2209090.log`) |
| 4 blueprint validator | `bun ./.claude/workflow/scripts/test-satellite-network-blueprint.ts` | green on `dfc655671f` — `check c4-blueprint: 0` log `check-c4-blueprint-1794959459391-2358795.log` |
| 5 rework-content-review | `bun test ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` | green — `check c5-satellite: 0` log `check-c5-satellite-1794959463712-2359770.log` (3 pass) |
| 5 finalize suite | `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` | green — same c1-halt-recovery run above |
| 5 client-voice-spine | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` | green — `check c5-voice: 0` log `check-c5-voice-1794959483128-2364701.log` (188 pass, ~13s) |
| 5 expected-work | `bun test ./.claude/skills/write-satellite-content/test/expected-work.test.ts` | green — `check c5-expected: 0` log `check-c5-expected-1794959467631-2361034.log` (7 pass) |
| 5 content-batch-negative | `bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts` | green — `check c5-negative: 0` log `check-c5-negative-1794959468562-2362221.log` (5 pass) |

`akrogon verify` on committed head `dfc655671f`: `verify cheap: 0`, leaf green — log `check-cheap-1794959520797-2377274.log`.

## Grants and commands

No grants in `readiness.yaml`; no paid or live operation ran. All kept output via `akrogon run-check` lines above; `akrogon verify` exempt. No env variables required (`env_names: []`, no `Missing:` lines). Wall times: all runs seconds except client-voice-spine (~13s) and `akrogon verify` (~6min).

## Known limitations

- The printed rewrite `objective.md` inside the new round dir is created by the recovery step (finalize writes nothing on the halt), as documented in `finalize.md`; a network with no prior `content-handoffs/round-*` prints `round-1` under the same rule.
- `runbook.md:116` keeps its already-incomplete `entry_phases` enumeration (missing `network-plan` at base); not this leaf's owned file — recorded in plan.md D5 for review.
- No unverified criteria.

## check.fix (2026-11-18): F1 printed-command recovery

B's F1: the retained-page case built `specPath`/`bodyPath` itself instead of consuming the printed command. Fix committed as `27fee32e0a` (test only, `Test-Change` trailer): the halt's `assemble-page.ts` line is located in stderr and its final two tokens feed the existing `runMain(assembleMain, …)` call. Product bytes unchanged from `dfc655671f`.

Red proven by deliberately swapping the printed `specPath`/`bodyPath` order in `finalize-network.ts`, running the file (`check-f1-break-1794959812376-2497488.log`: the case failed `ASSEMBLY_INPUT_INVALID`, exit 1), then reverting.

- `check f1-halt-recovery: 0` — `check-f1-halt-recovery-1794959839029-2503535.log` (same file, 16 pass, 0 fail; supersedes the earlier run's record for this test)
- `check f1-break: 1` — `check-f1-break-1794959812376-2497488.log` (deliberate-swap red, intentionally failing)
- `verify cheap: 0` — `check-cheap-1794959870340-2505579.log`, leaf `27fee32e0a` green
