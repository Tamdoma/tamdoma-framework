# Brief U3: group-scoped choice validity and applied resolution

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-page-groups-u3 (detached HEAD at the leaf branch; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Implement plan decision D5: `isValidChoiceFile` requires `judged_sources` slugs to equal the idea's `slugs` order-free when the idea carries a group; `resolveDilutorEntry`'s `applied` rule counts a member that never linked `replace_url` toward applied once the rest swapped. Legacy ideas without `slugs` keep today's behavior exactly.

## 2. Acceptance criteria

The planned tests on the branch are the contract:

- `update-units.test.ts`:
  - `grouped idea: judged_sources must equal the declared group` — valid choice passes; permuted `judged_sources` passes; a member missing from `judged_sources` fails; an extra slug fails.
  - `grouped idea: a never-linked member counts toward applied once the rest swapped` — `resolveDilutorEntry` returns `applied === true` and `swap.page_slugs` equal to the whole group when one member's body swapped and another's body is unchanged-without-`replace_url`.
  - Every pre-existing `isValidChoiceFile`/`ideaSlug`/`buildUpdateBlock` case keeps passing.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `choiceSourceState` ~L24, `isValidChoiceFile` ~L35, `resolveDilutorEntry` ~L75
- `.claude/skills/write-satellite-content/test/update-units.test.ts` — `GROUPED_IDEA` and the two new tests (~L115–185) are binding
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Path this unit owns:

- `.claude/skills/write-satellite-content/scripts/update-units.ts`

Must land first: U1 (`UpdateIdea` `dilutor_refresh` branch has `slugs?: string[]` — already on the branch).

Changes:

1. `isValidChoiceFile(choice, idea: { cycle_id; idea_id; candidate_urls; replace_url; slugs?: string[] }, bodyOf)`: when `idea.slugs` is present, `judged_sources` must have exactly its slugs as a set (order-free) — missing or extra member fails — in addition to today's shape and per-source state checks (unchanged for `dilutor_url: null`; non-unknown otherwise). When `slugs` is absent, today's membership-agnostic behavior stays.
2. `resolveDilutorEntry`: `applied` becomes every judged source whose current state is `swapped`, or `unchanged` while its current body does not link `replace_url` (a member that never linked it). Concretely: `choice.judged_sources.every(source => { const s = choiceSourceState(...); return s === 'swapped' || (s === 'unchanged' && !bodyHasReplaceUrl); })` — where `bodyHasReplaceUrl` reads `bodyOf(source.slug)` targets; `body === null` cannot hold `unchanged` so no extra null case is needed. `swap.page_slugs` stays `judged_sources` slugs.
   Do not change `isValidChoiceFile`'s own state predicate (still `dilutorUrl === null ? unchanged : non-unknown`) — the never-linked member satisfies `unchanged` either way.
3. Callers of `isValidChoiceFile` in `prepare-briefs.ts`/`verify-network.ts` pass the full idea object already (`{ cycle_id, idea_id, candidate_urls, replace_url }` literal built from the idea); check each call site and thread `slugs: idea.slugs` through only if the literal does not already spread the idea. `resolveDilutorEntry` already receives `entry.idea` internally — pass `idea.slugs` into its `isValidChoiceFile` invocation the same way.

## 5. Do-not, reasons and exceptions

- Do not change `choiceSourceState`'s three-state model; `swapped` must keep winning over the hash check.
- Do not relax `dilutor_url: null` validity (still `unchanged` on every source).
- Do not add a fourth state or a `never_linked` status — the locked design reads never-linked as `unchanged` in a valid-but-inert state.
- Do not touch `prepare-briefs.ts`/`verify-network.ts` logic beyond the one-line `slugs` threading if their idea literal needs it (U4 owns their behavior changes).
- Do not write or edit tests; a red planned test once your code is correct returns a mismatch.

Reasons restated: legacy validation is a locked compatibility surface (3a); `page_slugs` feeding `dilutors.json` writes must stay the judged group so a never-linked member's row is rewritten like the others.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `isValidChoiceFile` group-membership check + `slugs` on the idea param; thread `slugs` at each call site that builds a literal.
3. `resolveDilutorEntry` applied rule.
4. Run §7 until green.

Advisory size: about 1–3 files and under 10 turns.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/update-units.test.ts`

## 8. Done-when, evidence and report

All `update-units.test.ts` cases pass. Commit your chunk (`feat(dilutor-page-groups): group-scoped choice validity and applied` or similar; no test files change, no `Test-Change:` trailer). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
