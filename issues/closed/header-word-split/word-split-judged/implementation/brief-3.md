# Brief 3: U3 — rubric header bullet and rules line (wave 1)

## 1. Goal

Implement plan decisions D6 and D7 of the word-split-judged leaf: state the header word-split rule exactly once in the rendered-review rubric's `header` bullet and once in the `SITE_PACKAGE_HEADER_FIT` rules line, in the checker's words. Your commit must land cleanly on its own because a later unit cites its hash as the rubric revision.

## 2. Numbered acceptance criteria

1. `bun test --timeout=30000 ./.claude/skills/design-satellite-homepage/test/` green — the rules-context occurrence-count tests require `SITE_PACKAGE_HEADER_FIT:` exactly once per printed context and a live-export match; your edit must not break either.
2. `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — the rubric token test at its line ~320 requires the tokens `broken_labels`, `label_lines`, `links`, `nav-groups` (etc.) to appear in the rubric. Your edit must keep every token. NOTE: this test file also contains committed red-at-base judge cases owned by another unit — run it and report which failures you see: the `phone header broken label` / missing-field failures are EXPECTED red in your tree and are not yours; only a token failure or an error your edit caused is yours.
3. The rubric `header` bullet states the rule in the checker's words per D6 (below), exactly once; the rules line per D7 (below), exactly once.
4. `grep -c` evidence in your report: `broken_labels` semantics text appears once in each file.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 2, the `header` bullet (~line 77) and the missing-field sentence after it.
- `.claude/skills/_shared/libraries/site-design.ts` line ~190 — the current `SITE_PACKAGE_HEADER_FIT` rules line.
- `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — the occurrence-count tests.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/plan.md` decisions D6, D7.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave): `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (the `header` bullet only), `.claude/skills/_shared/libraries/site-design.ts` (the one `SITE_PACKAGE_HEADER_FIT` line only).

Chunks that must land first: none — wave 1. Shared test resources: none. Commit A created your worktree at: 1df4cd04edb69ead3619c8ebc39187e266ba492a.

The current rubric `header` bullet (the desktop clause you edit) reads, verbatim:

> `header` (home at 360 and 390 measured `header_fit` in the phone shape, and at 1024 and 1440 in the desktop shape): at 360/390 `brand_clipped` true (the brand text clips against `clip_ancestors`), `overflow_x_px` over 0, or `toggle_visible` false (the menu toggle off screen or painted over); at 1024/1440 `form` `none` or `both` (no rendered nav, two distinct visible nav lists, or a visible toggle with a list outside its disclosure — `inline` and `collapsed` are the pass forms), `wrapped` true (the bar's links spill to a second row), `broken_labels` over 0 (a top-level nav item with a word split across lines or straddling the viewport edge), or `overflow_px` over 0 (the nav extends past its row). ...

D6 — required edit to that bullet:

- At 360/390, `broken_labels` over 0 joins `brand_clipped`/`overflow_x_px`/`toggle_visible` as a fail condition.
- `broken_labels`' description becomes width-independent, in the checker's words: a shown header text, the brand included, whose word splits across lines or straddles the viewport edge counts; a soft hyphen, `<wbr>` or `hyphens: auto` split counts; a between-word wrap is not a split; a logo-only brand has no text to split; the brand inherits `overflow-wrap: anywhere` from its text role and the package's own header CSS resets it, so a brand split is a package defect routed as a `design` finding like other package-caused evidence.
- The desktop clause's nav-item-scoped parenthetical `(a top-level nav item with a word split across lines or straddling the viewport edge)` goes — replaced by the width-independent description (write it once, not once per width).
- `label_lines` semantics and its PNG-judged discretion are UNTOUCHED. Keep the tokens `broken_labels`, `label_lines`, `links`, `rows`, `form`, `wrapped`, `overflow_px`, `overflow_x_px`, `toggle_visible`, `brand_clipped` present in the bullet.

D7 — required edit to the `SITE_PACKAGE_HEADER_FIT` line in site-design.ts:

- The refusal covers a clipped, overflowing or word-splitting phone header (brand included) at any of the four widths, and states the mechanism the same way: inheritance of `overflow-wrap: anywhere` through the text role, the package's own header CSS reset, soft hyphen/`<wbr>`/`hyphens: auto` count, a logo-only brand has no text to split, a between-word wrap is not a split.
- The rest of the line (widths enumeration, the STUB sentence) stays.
- It is one line in the source (a single-quoted or template string in one array element) — keep it one array element; length is free.
- No other rule line, no other file.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Occurrence-count and token tests already exist and must pass as-is. Exception: none.
- Do not touch `rendered-review-prep.md`, `site-design.md`, `site-design-repair.md` or any AREA.md — the plan explicitly leaves them.
- Do not add the rule anywhere else: exactly one statement in each of the two files (criterion 6 of the leaf). Rephrase surrounding clauses only as much as the edit requires.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 1df4cd04edb69ead3619c8ebc39187e266ba492a` and make the unit's one returned commit.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. These exclusions exist because no human answers your commands and other workers run beside you; the only exception is what A revises in writing.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
2. Edit the rubric `header` bullet per D6. Read the whole bullet first; keep it one bullet.
3. Edit the `SITE_PACKAGE_HEADER_FIT` line per D7.
4. Run the two commands in §7 through run-check. Iterate.
5. Commit once: both files in a single commit, message like `docs(word-split-judged): state the header word-split rule in the rubric and package rules`. Neither file is a test-matched path; no `Test-Change:` trailer needed.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
akrogon run-check --name u3-rules --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --timeout=30000 ./.claude/skills/design-satellite-homepage/test/
akrogon run-check --name u3-tokens --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
```

The second command exits nonzero in your tree because of the committed red judge cases (owned by another unit) — that is expected. Your evidence is: the token test inside it passes and no failure names the rubric edit. Read logs with `akrogon log <path>`; paste only short excerpts.

## 8. Done-when, evidence and report

Done when: the rules-context suite exits 0 cited through its `check` line, the token test passes inside the (otherwise expectedly red) verify suite, one commit holds exactly the two files, working tree clean. Report your commit hash — a later unit cites it as the rubric revision.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
