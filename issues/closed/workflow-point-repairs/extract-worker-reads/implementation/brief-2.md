# Sub-brief U2: `dev-extract-batch` declares `context_paths`

## 1. Goal

Implement plan D3: `dev-extract-batch` declares `context_paths` in its `batch.reads` for create, review and repair, and its Turn 1 instruction reads every entry.

## 2. Numbered acceptance criteria

1. SKILL.md frontmatter reads:

```yaml
  reads:
    create: [spec_path, context_paths]
    review: [spec_path, path, context_paths]
    repair: [spec_path, path, context_paths]
```

2. Turn 1 instructs reading every `work.items[].spec_path`, `work.items[].path` and every entry of `work.items[].context_paths` in one parallel-read message. Rewording is allowed; the `context_paths` requirement must be explicit.
3. No other frontmatter key, allowed-tools list, or Turn text changes.

## 3. Read-first list

- `.claude/skills/dev-extract-batch/SKILL.md` — 76 lines; frontmatter :21-24, Turn 1 at :54
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — the gate consuming `reads`
- `.claude/skills/_shared/scripts/context-build.ts` :285-292 — the dispatch-side `batch-missing-read` check
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-extract-batch/SKILL.md` only.

Interface: `context_paths` is a list-valued read key; `check-batch-reads` requires key presence and on-disk existence of each element; `context-build.ts` requires key presence at render/dispatch.

Must land first: nothing (the checker already handles list values). Blocks: U4's negative tests go green only after this lands.

## 5. Do-not, reasons and exceptions

- Do not add `context_paths` to `batch.inject` or any other key — reads declare worker-side file reads, not injected bodies; exception: none.
- Do not touch other batch skills' `reads` — design names dev-extract-batch only; exception: none.
- Do not change `allowed-tools`, `model`, `effort`, or unit/repair subroutine mappings — out of scope; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read SKILL.md fully.
2. Edit the `reads:` frontmatter block per criterion 1.
3. Edit Turn 1 per criterion 2.
4. Run the Commands section; commit.

Advisory size: 1 file, under 5 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Frontmatter and Turn 1 updated; commands pass. Green evidence for the new reads lands with U4's test file on the lane (your worktree can confirm `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — the existing dev-extract cases will FAIL after your edit because the fixture units lack `context_paths`; that expected red is U4's scope, note it in the report).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
