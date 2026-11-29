# Worker brief U1: republish.ts refresh pairs

Worktree: `/home/ivan/.akrogon/worktrees/framework/republish-refresh-ideas-u1` (created at leaf commit `17bf8051d6`, fill verified by A before spawn).
You own exactly one file: `.claude/skills/admin-satellite-republish/scripts/republish.ts`. Edit no other file.

## 1. Goal

Implement repeatable `--refresh <slug> --angle <text>` pairs on the republish CLI and library so each pair appends one pending `refresh` idea to the update-cycle entry the run opens or already holds open (plan decisions D1-D6). Done-criteria 1 and 3 of the leaf brief.

## 2. Numbered acceptance criteria

1. `republishSite(networkId, siteId, nowIso?, pairs?)` with one or more pairs opens or extends the entry holding one pending refresh idea per pair: `kind: 'refresh'`, the pair's slug and verbatim angle, `source_body_sha256` = `pageBodySha256` of `<networkArtifactRoot(networkId)>/<siteId>/04-content/pages/<slug>.md`, `rationale` = the constant `'Operator-requested rewrite through republish --refresh'`, `idea_id` = `refresh-<slug>-<first 8 hex chars of randomUUID()>`, outcome `{status:'pending'}`, `planned_slug: null`. Ideas append in pair order.
2. `republishSite` with no pairs (or pairs omitted) behaves byte-for-byte as today, including the write-free `already_open` early return.
3. Halts before any ledger write (ledger bytes unchanged): blank-after-trim angle -> `REPUBLISH_REFRESH_ANGLE_BLANK`; same slug twice in one invocation -> `REPUBLISH_REFRESH_DUPLICATE`; slug whose page file does not exist or is absent from `<site artifact root>/04-content/weave-manifest.json` `pages` -> `REPUBLISH_REFRESH_SLUG_UNKNOWN` naming the slug; slug already held by a pending refresh idea in the site's open entry -> `REPUBLISH_REFRESH_PENDING` naming the slug.
4. CLI: positional `network_id site_id`, then flags in any order: `--confirm` (required, missing -> existing `MISSING_CONFIRM`) and strict repeatable pairs `--refresh <slug> --angle <text>`. Malformed structure (dangling `--refresh` without its following `--angle <text>`, an `--angle` outside a pair, unknown tokens) exits nonzero with the existing `MISSING_INPUT`-style usage error. With pairs the stdout line carries the word `refresh` and the count (e.g. `republished site-1 -> update cycle <id> with 1 refresh idea`).
5. The already-planned tests in `.claude/hooks/tests/republish.test.ts` pass unmodified: the full file runs 25 tests, all green. You write and edit NO test. A planned test that is red once your implementation is correct is a mismatch returned to A, never a test edit.

## 3. Read-first list

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — the file you change.
- `.claude/hooks/tests/republish.test.ts` — the planned tests (read-only for you) defining exact expectations.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `UpdateIdea` refresh kind, `appendCycleIdeas`, `openUpdateCycle`, `addOpenCycleSite`.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `pageBodySha256` (line ~1514).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `manifestSlugs`/`pageHash` for the consumer contract (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — work rules.

## 4. Change list and needed interfaces

Only `republish.ts` changes:

- Export `interface RefreshPair { slug: string; angle: string }`.
- `republishSite(networkId, siteId, nowIso = new Date().toISOString(), pairs: RefreshPair[] = [])` — keep positional compatibility; existing callers pass 2-3 args.
- Input-only validation first in `republishSite` (before any ledger write): blank angle after `.trim()` -> `HALT: REPUBLISH_REFRESH_ANGLE_BLANK`; duplicate slug inside `pairs` -> `HALT: REPUBLISH_REFRESH_DUPLICATE`. Halts use the existing `halt()` helper style.
- Artifact validation (page file exists at `join(networkArtifactRoot(networkId), siteId, '04-content', 'pages', slug + '.md')` and slug appears in the sibling `weave-manifest.json` `pages` list — a missing manifest file means absent) -> `REPUBLISH_REFRESH_SLUG_UNKNOWN` naming the slug. Run it before the ledger write.
- Duplicate-pending detection runs inside the `updateNetworkLedger` mutate callback against the locked ledger (never only the pre-read): when placement is `append`, if the site's open entry holds any pending idea with `kind === 'refresh'` and the same slug -> `REPUBLISH_REFRESH_PENDING` naming the slug. The callback stays pure and synchronous: compute hashes before acquiring the lock; inside mutate only check and assemble.
- Idea building: `{ kind: 'refresh', idea_id: 'refresh-' + slug + '-' + randomUUID().slice(0, 8), slug, source_body_sha256, angle, rationale: 'Operator-requested rewrite through republish --refresh' }`.
- Write wiring per placement: `open`/`new` — the created entry's `ideas` carries the built `CycleIdea` rows directly (state open, everything else as today); `add` — same on the entry passed to `addOpenCycleSite`; `append` — `appendCycleIdeas(current, cycleId, siteId, ideas)` and outcome stays `already_open` with NO additional republish phase-log row (the existing rule that `already_open` writes no phase-log event stands; with zero pairs the mutation returns `current` unchanged exactly as today).
- `suggestions_sha256` unchanged.
- CLI block: parse flags after `site_id`; print `republished <site> -> update cycle <id> with <n> refresh idea(s)` when pairs were given (singular/plural your choice, must contain the word refresh and the count), or today's line when none; same for the already-open branch.
- Update the stale comment above `republishSite` ("idea-less open entry") to describe the conditional behavior.
- Imports: `existsSync`, `readFileSync` from `node:fs`; `join` from `node:path`; `pageBodySha256` from content-weaver-contract; `networkArtifactRoot` added to the network-paths import.

Shared test resource: none — the republish test uses its own temp roots. Prerequisite units: none. Worktree creation commit: `17bf8051d6`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are A's; a red or wrong planned test is a mismatch return. Exception: none.
- Do not change `deployedEntryPlacement`'s signature or behavior: the swap opener shares it. Exception: none.
- Do not add dependencies, files, or abstractions beyond this list (YAGNI).
- Do not touch runbook.md or SKILL.md — another unit owns them.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 17bf8051d6` and make the unit's one returned commit.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant (simpler command, configured runner, edit tool), never around a secret or `.env`; when nothing answers, return a mismatch with the denial text verbatim. No env file paths on command lines. Reason: no human answers; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; exception: a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read `republish.ts` and the planned tests in `republish.test.ts` (the seven new tests naming refresh, lines ~490-640).
3. Implement the change list above in `republish.ts` (criteria 1-4).
4. Run `bun test ./.claude/hooks/tests/republish.test.ts` — expect 25 pass 0 fail (criterion 5).
5. `bun run hooks:typecheck` if it is fast (optional); the full typecheck is A's.
6. Commit with message `feat(republish): refresh pairs append pending refresh ideas to the update-cycle entry` (or similar), one commit holding all the work.
7. Fill the section 8 report and return it with the commit id.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- Targeted tests: `bun test ./.claude/hooks/tests/republish.test.ts` (from your worktree root).
- Install: `bun install --frozen-lockfile --backend=copyfile`.
No other test commands; A runs the criterion proofs and checks.

## 8. Done-when, evidence and report

All acceptance criteria green, the republish suite passing 25/25 pasted, one commit on the worktree HEAD containing only `republish.ts` changes. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
