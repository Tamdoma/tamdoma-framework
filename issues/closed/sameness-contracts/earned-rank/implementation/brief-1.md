# Brief 1 — U1 arch-discover-providers: drop client-first refusals (plan D1)

## 1. Goal

Remove every client-first refusal in `build-providers.ts` so `ranking.order` is purely evidence-sorted. Plan decisions D1, D3. Leaf: earned-rank.

## 2. Numbered acceptance criteria

1. A dossier whose evidence ranks the client 3rd builds; `ranking.order` equals the evidence-sorted order (`build-providers.test.ts` "a client ranked third by its evidence builds with that order" green).
2. A client with a null criterion value still halts `CLIENT_NOT_RANKABLE`; an override missing client evidence or client value still halts (existing halt tests stay green).
3. A tie between the client and another provider builds with no halt (new tie test green).
4. `operator-ranking-losing.json` writes `providers.json` with the client mid-order; `observations-client-trails.json` writes Acme 2nd in Austin, 1st in Denver (CLI tests green).
5. `validateProviders` keeps: permutation, duplicate-name, evidence-set, evidence-sorted-order checks; rejects `order` not sorted by evidence.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `validateProviders` (~L170-230: `order[0] !== file.client.name` check and the `clientEntry`/`sorted[0]`/`sorted[1]` strictly-best check at ~L226-229), `rankGeography` (~L305-312 strictly-first halt), `rankWithOverride` (~L360-366 strictly-first halt), `compareRanked` ~L150.
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — the contract you must satisfy (do not edit it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own: `.claude/skills/arch-discover-providers/scripts/build-providers.ts` only.

Three deletions:
1. `validateProviders`: remove `if (order[0] !== file.client.name) schemaInvalid(...)` (~L185-187) and the `clientEntry`/strictly-best `if` (~L226-229). Everything else verbatim.
2. `rankGeography`: remove the `sorted[0]?.name !== clientName || sorted[1]?.google_rating?.value === clientRating.value` halt. Keep the `clientRating === null || undefined` `CLIENT_NOT_RANKABLE` halt.
3. `rankWithOverride`: remove `sorted[0]?.provider !== clientName || sorted[1]?.value === clientEntry.value` halt. Keep `missing.length > 0` and `clientEntry === undefined || typeof clientEntry.value !== 'number'` halts.

If `clientEntry`/`table` become unused after a deletion, remove the dead binding (or keep `table` only where still used). Keep all error texts of remaining checks byte-identical.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, schema or prose file — the leaf's test expectations are committed and immutable for you; a wrong or red planned test is a mismatch returned to A, not a fix.
- Do not remove `CLIENT_NOT_RANKABLE` for missing/null client values — criterion 1 keeps it.
- Do not reorder or reformat untouched code.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: product-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `build-providers.ts` sections above; apply the three deletions (criteria 1-5).
3. Run the targeted test; confirm green.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name build-providers -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`

## 8. Done-when, evidence and report

Commit only `build-providers.ts` (no Test-Change trailer needed — no test file touched). Report the commit ID, the `check build-providers:` line, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
