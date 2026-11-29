# Implementation report: republish-refresh-ideas

Slot A implement pass, 2026-11-28. Delegated run (config `implement: subagents`), one wave with two workers (U1 product, U2 docs) plus one A-side test correction.

## Base and head

- Opening refresh: base `b111a972c6` (AKROGON_BASE), leaf test commit rebased `17bf8051d6`.
- Closing refresh: base moved to `1ff8da8f28` (`1ff8da8f28fdd653648576d221fcc6b6fc4bba21`), branch rebased cleanly; upstream `b111a972c6..1ff8da8f28` touches nothing in the leaf's proof dependency closure (no satellite-network workspace, write-satellite-content, admin-satellite-republish, hooks infrastructure, repo-paths or lockfile changes), so the green proofs stand for the rebased head.
- Final head: `940fff64c2` (leaf branch, 4 commits over the base).
- `akrogon verify` receipt: `verify leaf 940fff64c217c120206add7ea8b59c0d38843990: green` — setup 0, cheap 0, fresh checkout.

## Changed files and reasons

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` (U1, commit `fa434b1511` after rebase): `RefreshPair` export; `pairs` parameter on `republishSite`; blank-angle (`REPUBLISH_REFRESH_ANGLE_BLANK`) and within-invocation duplicate (`REPUBLISH_REFRESH_DUPLICATE`) validation first; artifact validation (`REPUBLISH_REFRESH_SLUG_UNKNOWN`) and `pageBodySha256` hashing ahead of the lock in `refreshIdeaFor`; duplicate-pending detection (`REPUBLISH_REFRESH_PENDING`) inside the locked mutate callback against the locked ledger; `appendCycleIdeas` on the append placement (outcome stays `already_open`, no extra phase-log row); ideas carried directly on created entries for open/new/add; strict CLI parsing of repeatable `--refresh <slug> --angle <text>` pairs; stdout report carries the refresh count.
- `.claude/hooks/tests/republish.test.ts` (committed at planning `8edf0b2576`; A correction `8435e621dd`): planned criterion tests, plus the one allowed expectation correction — the `no-page` variant uses `page-absent` because `writeFixture` resets only the control root and earlier tests' artifact files survive in the shared temp root, so a reused slug never halts under any conforming implementation (worker U1's mismatch, verified by A: full run red on exactly this variant, green in isolation).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (committed at planning): the C2 acceptance case inside the live republish-and-swap describe.
- `.claude/workspaces/seo/satellite-network/runbook.md` and `.claude/skills/admin-satellite-republish/SKILL.md` (U2, commit `940fff64c2` after rebase): command row and new Rework row naming the route (optional citations/topic-facts refresh, republish with refresh pairs, plain entry with no `--at`, angle adds no facts); SKILL frontmatter, Input and step 3 document the pairs and the four halt codes.

## Worker returns, folded

- U1 (`pi -p`, worktree `republish-refresh-ideas-u1`, creation commit `17bf8051d6`): commit `678394fa82` cherry-picked. Returned one mismatch — the `no-page` planned-test variant was wrong for the fixture's shared artifact root — verified by A and resolved by the single expectation correction above; U1 edited no test, correct per protocol. Its runs: full suite 24 pass 1 fail pre-correction (`check-u1-full-check-1795903894156-1743004.log`), isolated variant green (`check-slug-unknown-isolated-1795903833295-1680642.log`), typecheck 0 (`check-typecheck-1795903806918-1651435.log`).
- U2 (`pi -p`, worktree `republish-refresh-ideas-u2`): commit `e2ca60a5e7` cherry-picked; diff limited to the two owned doc files, no tests (docs-only unit). Both worktrees removed after landing.

## Commands run and proof results

| Command | Commit | Result | Log |
|---|---|---|---|
| `akrogon run-check --name lane-after-u1 -- bun test ./.claude/hooks/tests/republish.test.ts` | cherry-pick intermediate | 25 pass 0 fail | `check-lane-after-u1-1795903925709-1788820.log` |
| `akrogon run-check --name republish-criteria -- bun test ./.claude/hooks/tests/republish.test.ts` (C1, C3, C4 proof) | `fb1952bc27` pre-rebase, inputs unchanged since | 25 pass 0 fail | `check-republish-criteria-1795905140218-2692913.log` |
| `akrogon run-check --name prep-refresh-accepts -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (C2 proof) | `fb1952bc27` pre-rebase, inputs unchanged since | 64 pass 0 fail | `check-prep-refresh-accepts-1795905152852-2694331.log` |
| `akrogon verify` (configured checks: setup, cheap) | `940fff64c2` | green | `check-setup-1795905183175-2697997.log`, `check-cheap-1795905218501-2697997.log` |

One operational note: two `run-check` invocations waited on `framework/photo-anatomy-crop` land (repo-wide land lock, not a failure — the rule's wait case); both proofs ran green after the land run finished. Wall time: each proof seconds; verify minutes (~5.5 min for setup+cheap).

## Done-criteria mapping

1. Refresh idea written on open/append placements with angle, hash, schema-valid ledger — proven by the republish suite green (open-placement and append-placement cases assert kind, slug, verbatim angle, non-blank rationale, `refresh-<slug>-<8hex>` id, `pageBodySha256` equality, pending outcome, `validateLedger`).
2. Accepted by prepare-briefs — proven by the prepare-briefs suite green: the C2 case asserts the republish-written idea stays `pending` after `runPrep` exit 0, its hash equals `pageBodySha256` of the page file, the `site-1/page-a` `review_only` unit emits, and the brief carries the idea with its angle.
3. Named-code halts with ledger bytes unchanged — proven by the republish suite green (`REPUBLISH_REFRESH_SLUG_UNKNOWN` both variants, `REPUBLISH_REFRESH_ANGLE_BLANK` library and CLI, `REPUBLISH_REFRESH_PENDING` plus a different-slug append continuing, `REPUBLISH_REFRESH_DUPLICATE`; each byte-compares the ledger).
4. No `--refresh` behaves as today — the 17 pre-existing republish tests pass unchanged in the same suite run.
5. Runbook Rework row and angle-adds-no-facts — docs landed in `940fff64c2`; proof is the reviewing seat's read.

## Known limitations

- A body edited concurrently with the republish run makes the written hash stale (same race every hash-bound idea producer accepts); recorded in plan.md D3.
- A race where the open entry closes between pre-read and lock halts `REPUBLISH_BASELINE_MISSING` instead of re-opening; the operator retry succeeds (U1 report).
- C2 asserts acceptance through emission, not the full content-writing walk; the walk is the consumers' existing tested behavior.

## Unverified criteria

None — C1-C4 have green proofs above; C5 is the reviewing seat's read by design.
