# Brief U1 — bare-name exemption in the network-text collector

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/exempt-bare-names-u1`
Created at commit: `8734387aae32381a7a94b72a517c5eb06bd40493` (leaf HEAD; no chunks must land first, wave 1 of 1, no shared test resource, no consumed worker output)
Paths this unit owns: `.claude/skills/_shared/libraries/network-text/index.ts` only

## 1. Goal

Implement plan decisions D1 and D2: the network-text collector exempts any text unit (table cell, sentence or bullet lead-in) whose whole normalized text equals the dossier client name or a recorded dossier provider name, on every page kind. A sentence containing the name among other words still counts as copy.

## 2. Numbered acceptance criteria

1. `bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes in your worktree (it is red on the base commit — that is the red-before proof, already recorded; your change turns it green).
2. `bun test --test-name-pattern "client name among other words" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes (it passes before and must still pass — a substring exemption would break it).
3. `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` passes unchanged.
4. You write and edit no test file. Any test that is wrong or stays red once your code is correct is a mismatch returned to the plan author.

## 3. Read-first list

- `.claude/skills/_shared/libraries/network-text/index.ts` — `collectSite`'s unit-collection loop around line 834, where `exempt` is set per unit.
- `.claude/skills/_shared/libraries/sentence-normalize.ts` — `normalizeSentence`, already imported in network-text.
- The ponytail rules at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Reference for the shape: the existing `exemptNorms` set construction a few lines above the loop (same file).

## 4. Change list and needed interfaces

One edit in `collectSite`:

Before the manifest page loop (or at any point before it inside `collectSite` — your choice of the laziest correct spot; the dossier is already a parameter), compute:

```ts
const bareNameNorms = new Set(
  [dossier.client.name, ...dossier.geographies.flatMap((g) => g.providers.map((p) => p.name))]
    .map(normalizeSentence)
    .filter((norm) => norm !== '')
);
```

Then change the unit exemption expression at line ~837 from

```ts
exempt: unit.kind !== 'cell' && (exemptNorms.has(norm)
  || isDossierRow({ norm, olOrd: unit.olOrd, liOrd: unit.liOrd }, dataRows)),
```

to

```ts
exempt: bareNameNorms.has(norm) || (unit.kind !== 'cell' && (exemptNorms.has(norm)
  || isDossierRow({ norm, olOrd: unit.olOrd, liOrd: unit.liOrd }, dataRows))),
```

Binding constraints:

- The `unit.kind !== 'cell'` guard must stay on `exemptNorms`/`isDossierRow` exactly as shown (design correction 2026-11-25): headings, titles and bindings in cells are not newly exempt; only bare dossier names newly exempt cells.
- `bareNameNorms` applies to every unit kind without a kind guard — that is the point of the change.
- The set covers the dossier's client name and every provider name of every geography (not only the site's geography).
- `ProvidersDossier` and its `geographies[].providers[].name` types already exist; inspect them in `write-satellite-content/scripts/content-weaver-contract.ts` if needed. `normalizeSentence` is already imported.
- Do not add comments restating what the code says; a one-line comment referencing the leaf (exempt-bare-names) near the set is acceptable if it adds the why, matching neighboring style.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, any other file, or the leaf plan — return a mismatch with evidence to the plan author instead of changing scope or interfaces; the exception is a revised brief authorizing that change.
- Do not touch `exemptNorms`, `pageMarks`, `isDossierRow`, `rankedDataRows` or the cell guard placement — the design keeps them exactly; changing them fails criterion 3 (ranked-row behavior unchanged).
- Do not use substring/containment matching anywhere — whole normalized equality only; a substring exemption hides real copy repeats (criterion 2).
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 8734387aae32381a7a94b72a517c5eb06bd40493` and make the unit's one returned commit.
- Restated: no test edits, no scope changes, no substring logic, no git stash — each because it either breaks a locked decision or corrupts a sibling's work; the only exception is a revised brief from the plan author.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree (needed once for node_modules).
2. Run the acceptance command for criterion 1 once to observe its red state (sanity; already recorded, do not record again).
3. Read `collectSite` and apply the edit.
4. Run all three acceptance commands; all green.
5. Commit your one change with message `fix(network-text): exempt bare dossier business names across every unit kind` (or equivalent), no Test-Change trailer needed (you touch no test file).
6. Reread section 8 and fill the report.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test --test-name-pattern "client name among other words" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`

Keep output through `akrogon run-check --name u1-<label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines. Run nothing else: no `akrogon verify`, no other suites.

## 8. Done-when, evidence and report

Done when all three commands are green on your committed diff and the diff touches only `index.ts`. Paste command results (short excerpts) with their `check <label>: <exit> <path>` citations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
