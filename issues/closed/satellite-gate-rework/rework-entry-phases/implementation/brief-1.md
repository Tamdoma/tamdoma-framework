# Worker brief U1: satellite-network-v2 entry phases (blueprint + prose)

Worktree: /home/ivan/.akrogon/worktrees/framework/rework-entry-phases-u1 (detached HEAD 85daff729)

## 1. Goal

Plan decisions D1 and D2: `satellite-network-v2` declares the four rework entry phases so an operator at `network-human-gate` can re-enter the blueprint earlier through the existing `enter-blueprint.ts --at` mechanism. No code changes; the entry machinery already exists and is pinned by tests.

## 2. Acceptance criteria

- `entry_phases` in the blueprint frontmatter is exactly `[content-review, network-photo-gate, network-build, review-prep]` (that order).
- The `## Entry` prose names the flag form (`--at <phase>` on `enter-blueprint.ts` or `/admin-select-blueprint`), names the four declared entries, and keeps the `network_id` binding requirement.
- `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` → 4 pass 0 fail.
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` → all PASS, including `blueprint-v2-entry-phases` with `entries=content-review,network-photo-gate,network-build,review-prep`.

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — the file to edit (frontmatter line 10 `entry_phases: [review-prep]`, `## Entry` prose ~line 92).
- `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — the committed test contract.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — `validateEntryPhases` spawns the real CLI per declared entry.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**Owns:** `.claude/workspaces/seo/blueprints/satellite-network-v2.md` only.

- Frontmatter: `entry_phases: [review-prep]` → `entry_phases: [content-review, network-photo-gate, network-build, review-prep]`.
- `## Entry` prose: replace the "returning operators may enter at `review-prep`" sentence with text that names all four entries, keeps the `--at` flag + `/admin-select-blueprint` wording and the `network_id` binding fact. One to two sentences, no new sections.

No dependency on other units. No shared test resource beyond the read-only blueprint file.

## 5. Do-not

- Do not edit any test file — planned tests are committed; a red test after your correct change returns as a mismatch, never a test fix.
- Do not touch `enter-blueprint.ts`, `phase-actor.ts`, `hook-state-checkpoint.ts` — framework behavior is intentionally unchanged (plan D5).
- Do not edit the runbook or photo-gate files — other units own them.
- Do not add new phases, bindings, or frontmatter keys.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit frontmatter `entry_phases` (criterion 1).
3. Edit `## Entry` prose (criterion 2).
4. Run the two commands in section 7; both must pass.
5. Commit only `.claude/workspaces/seo/blueprints/satellite-network-v2.md` on the detached HEAD with a message like `feat(satellite-network): declare rework entry phases on satellite-network-v2`.

Advisory size: 1 file, under 12 turns.

## 7. Commands

Keep output only through `akrogon run-check`:

- `akrogon run-check --name u1-entry-phases -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts`
- `akrogon run-check --name u1-blueprint-script -- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
