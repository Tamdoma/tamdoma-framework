# Sub-brief U4: extra_pages declarations and subroutine docs

Worktree: /home/ivan/.akrogon/worktrees/framework/loop-extra-pages-u4

## 1. Goal

Implement plan decisions D6 and D3: declare the `extra_pages` handoff input in the connector schema, SKILL.md and publish.md frontmatter, and document the publish/restyle flow changes (Steps 2, 2.5, 2.6, 2.9, 6).

## 2. Acceptance criteria

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — all 18 tests pass (the last red is your schema case: a handoff carrying `extra_pages` must pass `lens-connector-handoff.schema.json` validation).
- `bun run skills:scan` — exits 0 (skill frontmatter shape unchanged/valid).
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — 65/65 (docs text doesn't break the halt-inventory case).

## 3. Read-first list

- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `inputs` object, `additionalProperties: false`.
- `.claude/skills/dev-lens-connector/SKILL.md` — `connectors/publish` variant `optional:` inputs block (~line 62).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — frontmatter `inputs.optional`, Steps 2, 2.5, 2.6, 2.9, 6.
- `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md` — Step 2.9.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — landed `--extra-pages` parsing and halt semantics (read `publishPages`, `readExtraPages`, `parseServedPrefix`, `buildPublishMap` to document accurately).
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — landed card-link equality + `files[]` order.
- `.claude/skills/_shared/scripts/check-font-delivery.ts` — landed `--publish-dir` flag.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — add `inputs.extra_pages`: `{"type":"array","items":{"type":"object","required":["root","served_prefix","pages"],"properties":{"root":{"type":"string","minLength":1},"served_prefix":{"type":"string","minLength":1},"pages":{"type":"array","items":{"type":"string","minLength":1}}},"additionalProperties":false}}`.
- `.claude/skills/dev-lens-connector/SKILL.md` — `connectors/publish` variant `optional:` block gains `extra_pages` (`type: array`; description: loop-round-only list of `{root, served_prefix, pages}` published beside `final.html`; `served_prefix` is a non-empty relative dir with no `..`, no leading `/` or `_`; pages are relative `.html` paths under `root`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`:
  - frontmatter `inputs.optional` gains `extra_pages` with the same description.
  - Step 2: document that when `extra_pages` is present the input is serialized verbatim to `<deliverable_dir>/_lens-review/extra-pages.json` (loose working input like `gallery-presentation.json`) and `--extra-pages <path>` is appended to the generator command; when absent, `extra-pages.json` is deleted and no flag passed. State the per-round rule: the input names the complete extra set for that round — no carry-forward; an omitted input unpublishes the previous round's extra pages. Valid only for loop rounds (round > 1).
  - Step 2.5: same conditional `--extra-pages` flag on the stager command; note the stager halts before copying naming the path on missing/escaping refs, collision, or closure-only HTML (existing behavior described accurately).
  - Step 2.6: update loop-round text — the staged gallery's card links must equal the staged HTML set (minus `index.html`), `final.html` among them; `files[]` lists HTML pages in card order then the rest sorted.
  - Step 2.9: the font gate now runs `--publish-dir "<publish_dir>"` (covers every staged `.html` recursively).
  - Step 6: publish.json `files[]` carries the order Step 2.6 prints (no text change needed beyond keeping it accurate — check it).
- `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md` — Step 2.9: `--dir` → `--publish-dir`.

Match each doc's existing prose style; keep edits surgical, no rewrites of unchanged paragraphs.

## 5. Do-not, reasons and exceptions

- Do not edit any script or test — landed already; a doc change that needs a code change is a mismatch, return it with evidence.
- Do not loosen schema constraints beyond the listed shape (no `pattern` on paths — the resolver owns path validation).
- Do not document behavior that isn't landed (e.g., no round-1 support — it's a halt).
- Exceptions: none without a revised brief from A. Restatement: the do-nots exist because code and tests are locked and landed; the only way out is a mismatch return naming the conflict, the evidence, and the smallest brief correction.

## 6. Ordered steps

1. Read the schema, SKILL.md, both subroutine files, and the landed scripts.
2. Schema edit → run the extra-pages schema test to green.
3. SKILL.md + publish.md + restyle.md edits.
4. Run the section-7 commands; iterate until green.
5. Commit only your four files.

Size: ~4 files, ~8 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts`
- `bun run skills:scan`
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All 18 extra-pages tests pass; skills:scan and fixtures green; commit id returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
