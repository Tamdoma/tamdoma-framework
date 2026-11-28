# Sub-brief 5 — list-crawl check.fix F3: preserve the crawl_list basename

## 1. Goal

Repair review finding F3 (review-B.md): `parseRunProvenance`'s `crawl_list` reader in `integrations/seo-spider/shared.ts` must return the recorded string verbatim, not trimmed.

## 2. Acceptance criteria

- The `crawlList()` reader: absent key or `null` → `null`; non-string or whitespace-only string → throws `Could not parse provenance: missing or invalid crawl_list`; otherwise `return value` verbatim (no `.trim()`). Design decision 1: "a non-empty string gives the string".
- Bug on the pre-repair head: a legal basename with a leading space (` urls.txt`) is uploaded and emitted into provenance verbatim, then the reader trims it — published `provenance.json` names ` urls.txt` while `manifest.json` names `urls.txt` (desync).
- The committed test `preserves the recorded crawl_list basename verbatim into the manifest` (currently red) turns green; the parse-contract test's whitespace-only throw stays green.

## 3. Read-first

- `integrations/seo-spider/shared.ts` — `crawlList()` inside `parseRunProvenance` (~line 344).
- `integrations/tests/seo-spider-shared.test.ts` — the committed test; locked, do not edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `integrations/seo-spider/shared.ts` only — the `crawlList` reader body.
- Must land first: nothing (sibling repair touches `pull.ts`, disjoint).
- Worker worktree created at lane HEAD `fad9918f18` — contains B's F2/F4 repairs and both new red test commits.

## 5. Do-not, reasons and exceptions

- Do not touch `pull.ts`, README, or any test file — locked.
- Do not change any other reader (`nullableString`, `requiredString`) — only `crawlList`.
- Do not weaken the whitespace-only rejection.
- Never run any `git stash` subcommand — every worktree shares one stash; to set work aside commit WIP then `git reset --soft fad9918f18` and make one returned commit.
- Return a mismatch with evidence rather than changing scope.

Restated: one line of `crawlList`; no other edits; no stash; one returned commit; mismatches go back to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. In `crawlList()`, change `return value.trim()` to `return value` (keep the `value.trim() === ''` throw).
3. Run section 7 commands; iterate to green.
4. Commit ONE commit `fix(list-crawl): preserve crawl_list basename verbatim in provenance reader` on detached HEAD.

Advisory size: 1 file, 1 line, under 10 turns.

## 7. Commands

```bash
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name f3-basename-green -- bun test --isolate integrations/tests/seo-spider-shared.test.ts -t 'preserves the recorded crawl_list basename verbatim'
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name f3-suite -- bun test --isolate integrations/tests/seo-spider-shared.test.ts
```

Both must be green (cite the `check` lines). Never run `akrogon verify`.

## 8. Done-when, evidence and report

Green commands, one clean commit. Then fill and return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
