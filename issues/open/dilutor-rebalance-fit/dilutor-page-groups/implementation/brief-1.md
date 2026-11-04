# Brief U1: dilutor idea contract + page grouping

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-page-groups-u1 (detached HEAD at the leaf branch; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Implement plan decisions D1 and D2 for the dilutor-page-groups leaf: a `groupCitingPages` helper in `dilutor-opener.ts` that groups a site's citing pages per over-cap URL by first-fit over filtered eligibility; `slugs` on `SwapCandidateIdea`; selector output keys carrying the group's first slug; `slugs?: string[]` on the `dilutor_refresh` `UpdateIdea` branch and in `ledger.schema.json`.

## 2. Acceptance criteria

1. `groupCitingPages` exists with the exported signature below and satisfies every case in the `describe('groupCitingPages')` block of `dilutor-opener-select.test.ts` (already written and committed on the branch): first-fit groups `{A},{B},{A}` into `[a,c]`/`[b]`; `eligible` of a returned group is the raw eligibility intersection including `replace_url`; `linked` is the union over members; `maySiteTakeUrl` rejects split pages sharing only an at-cap URL; a URL the site already carries stays takeable; a page with no takeable candidate starts its own group.
2. `SwapCandidateIdea` carries `slugs: string[]`; `selectSwapCandidates` `lists` keys are `${site_id}/${replace_url}/${slugs[0]}`. Every existing selector test in `dilutor-opener-select.test.ts` (which already passes `slugs` and asserts group-keyed map keys) passes.
3. `UpdateIdea`'s `dilutor_refresh` branch in `update-cycle.ts` allows `slugs?: string[]`.
4. `ledger.schema.json`'s `dilutor_refresh` branch in `$defs.update_idea` accepts an optional `slugs` array of unique non-empty strings (`minItems: 1`), keeping `additionalProperties: false`; grouped and legacy fixtures in `ledger-schema.test.ts` pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `SwapCandidateIdea` (~L170), `selectSwapCandidates` (~L200–315), `lists` key writes (~L299)
- `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — the `groupCitingPages` describe (~L149) and `idea()`/`keyOf` helpers are the binding contract
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `UpdateIdea` union (~L9)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `dilutor_refresh` `oneOf` branch (~L1156–1184)
- `.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts` — appended `dilutorIdea` cases
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `maySiteTakeUrl` signature
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Paths this unit owns:

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`

Chunks that must land first: none (wave 1).

Binding interfaces (the tests pin these):

```ts
export interface CitingPage {
  slug: string;
  eligible: string[];
  linked: ReadonlySet<string>;
}

export interface CitingGroup {
  slugs: string[];
  eligible: string[];          // raw per-page eligibility intersection, replace_url included
  linked: ReadonlySet<string>; // union over member pages
}

// tally is the DilutorTally type already imported in dilutor-opener.ts.
export function groupCitingPages(
  siteId: string,
  replaceUrl: string,
  pages: CitingPage[],
  tally: DilutorTally
): CitingGroup[]
```

Grouping rule (D1, verbatim binding): per-page filtered set = `eligible` minus `replaceUrl`, minus `linked`, minus URLs `maySiteTakeUrl(tally, siteId, url)` rejects. Each page in input order joins the first earlier group whose filtered intersection with it stays non-empty, else starts a new group. The returned `eligible` is the raw intersection of member `eligible` lists in first-page order; `linked` is the union over members.

`SwapCandidateIdea` gains `slugs: string[]`. In `selectSwapCandidates` the `lists` map key becomes `ideas[index].site_id + '/' + ideas[index].replace_url + '/' + ideas[index].slugs[0]` — one expression site only; nothing else in the selector changes. `SwapCandidateExhausted.idea` keeps the same type.

`UpdateIdea` `dilutor_refresh` branch becomes `{ kind: 'dilutor_refresh'; idea_id: string; replace_url: string; candidate_urls: string[]; slugs?: string[] }`.

Schema: add `"slugs": { "type": "array", "items": { "type": "string", "minLength": 1 }, "minItems": 1, "uniqueItems": true }` to the `dilutor_refresh` branch properties; keep it optional (not in `required`).

## 5. Do-not, reasons and exceptions

- Do not touch `rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts`, `update-units.ts`, `prepare-briefs.ts`, `verify-network.ts`, `assemble-page.ts` or any `.md` doc: those belong to later units U2/U3/U4/U5. Exception: a type error that cannot compile without a one-line cast stays a mismatch — return it.
- Do not write or edit tests: the planned tests already exist on the branch; a test that stays red once your code is correct is a mismatch returned with evidence.
- Do not change the selector's matching, pass-2, or counts logic: only the `lists` key expression and the interface shape change. Exception: a documented compile necessity, returned as a mismatch first.
- Do not make `slugs` required anywhere: legacy ideas without it must keep validating (schema test asserts it).
- Do not add fallback behavior, try/catch, or new files beyond what is listed.

Reasons restated: scope discipline keeps the wave-2/3 units independently testable; the selector's algorithm is already proven by existing tests; `slugs` optional is a locked compatibility decision (3a).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree (criterion: tooling runs).
2. Add `CitingPage`, `CitingGroup`, `groupCitingPages` and `slugs` to `dilutor-opener.ts`; change the `lists` key (AC1, AC2).
3. Add `slugs?` to `UpdateIdea` and the schema branch (AC3, AC4).
4. Run the commands in §7; fix until green.

Advisory size: about 3 files and under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts`
- `bun run hooks:typecheck` if it exists and is cheap — otherwise `bunx tsc --noEmit` is NOT required; rely on the two test files compiling under bun.

## 8. Done-when, evidence and report

All planned cases in both named test files pass; the selector tests pass with group-keyed keys; commit your chunk with `git commit` (message `feat(dilutor-page-groups): page grouping and slugs contract` or similar). If a commit changes an existing test file (it should not — tests are committed already), add a `Test-Change:` trailer. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
