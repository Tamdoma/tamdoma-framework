# check.fix repair brief: two repairs in apply-meta-row-edits.ts

Worktree: /home/ivan/.akrogon/worktrees/framework/meta-row-change-u3
Worktree creation commit (base of all your work): 031b5c03159691a240c5197ef7313bf32d4b6f80
Leaf: meta-row-change, check.fix round 1. You repair the two product defects `Handed to A` in review-B.md. Tests are already written and committed red; you write and edit no test, ever.

## 1. Goal

Make `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` pass 10/10 by repairing `.claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts` in exactly two ways, one commit per repair.

## 2. Acceptance criteria

1. `bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — 10 pass, 0 fail.
2. `bun run skills:typecheck` passes.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — the two failing cases: `aggregate summary (Check | Result shape) stays byte-identical while the route's rows edit` and `escaped pipes in the old summary H1 cell still match the parsed H1`. Read them whole; they are the specification.
- `.claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts` — the file you repair.
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — `splitMarkdownRow`'s escape semantics (any backslash swallows the next character, so `\|` parses to `|`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. The two repairs

### Repair 1 — aggregate summary tables carry no per-route cells (commit one)

Today `validate` throws `<route>: no Summary row` whenever a `## Summary` table exists but holds no row for the edited route. Recorded real producer mappings (`.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/meta-mapping.md` lines 101–107, `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md` lines 23–29) use an aggregate `Check | Result` summary whose rows are counts, not routes — the current script refuses to edit these mappings at all.

Repair: a `## Summary` table whose data rows match NO route of the mapping (first cell, `normalizeRouteKey`, checked against the parsed records) is an aggregate table: it carries no per-route cells, so no summary validation failure and no summary edit — the table is preserved byte-for-byte while the Quick Reference and Page-by-Page edits apply. A table where at least one data row matches a mapping route is per-route: keep today's behavior exactly (a missing row for the edited route fails the edit naming it).

### Repair 2 — the summary H1 match compares unescaped content (commit two)

Today `applyEdit` compares the raw summary cell bytes against `currentH1`, but `parseMetaMapping` unescapes `\|`. A mapping whose H1 lawfully escapes a pipe (`\|` per GFM) parses fine, yet the summary H1 cell never matches: the cell stays stale while every other write succeeds — silent drift. Proof in the failing test: three positions hold `Loose-Leaf Sencha \| Green Tea`; after the edit the summary cell must become the new H1.

Repair: compare the cell content after applying the parser's unescape rule (the same rule `splitMarkdownRow` applies: a backslash followed by any character yields that character) against `currentH1`. Implement it as one small helper used at the comparison site only. The write side needs no escaping logic: pipe values are already rejected, so a written cell never needs re-escaping.

### Commit structure

Two commits on top of the creation commit, in this order:
1. `fix(meta-row-change): treat aggregate summary tables as having no per-route cells` — only repair 1's diff. Verify the aggregate test goes green and the escaped-pipe test stays red at this point (that is the expected intermediate state).
2. `fix(meta-row-change): match summary H1 cells by unescaped content` — only repair 2's diff. Verify 10/10.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or fixture. Reason: the reproduction tests are A's committed specification; a red or wrong-looking test is a mismatch returned with evidence. Exception: none.
- Do NOT change behavior outside the two repairs: no reformatting, no refactors, no reordering, no comment additions elsewhere. Reason: each fix must be its own reviewable commit. Exception: none.
- Do NOT weaken the per-route missing-row failure. Reason: it guards against silent drift on the common table shape. Exception: the aggregate detection of repair 1, which is exactly scoped.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, squash into the two required commits.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers a seat's command; there is no exception.
- Restated: no test edits, no out-of-scope edits, no weakening, mismatches come back to A, never stash, unattended commands only — the exceptions above are the only ones.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read both failing cases and the script.
3. Implement repair 1, verify the aggregate case passes and the escaped-pipe case still fails, commit as commit one.
4. Implement repair 2, verify 10/10, commit as commit two.
5. Run the typecheck.
6. Reread section 8 and fill its report before returning. Return BOTH commit ids.

Advisory size: about 1 file and under 10 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts
bun run skills:typecheck
```

Final green evidence through `akrogon run-check --name u3-<label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line. Iterate with plain runs while red.

## 8. Done-when, evidence and report

Done when criteria 1-2 pass on your final commit, with both commit ids returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
