# brief-1: emit + judgment list (unit U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/review-findings-by-cause-u1
Creation commit (leaf HEAD): b214061df1

## 1. Goal

`gate-repairs.ts emit` accepts cause-shaped `rendered_review` findings, refuses malformed ones, and consumes the sanctions register by cause. Plan decisions D1-D5, D7 (emit side).

## 2. Acceptance criteria

- `checkFinding` validates every `kind: 'rendered_review'` finding: `cause` non-empty string; `routes` non-empty array of non-empty strings; `judgment` in `REVIEW_JUDGMENTS`. Failure text follows existing `finding[<idx>] ...` shape (`finding[0] missing cause`, `finding[0] routes must be a non-empty string array`, `finding[0] judgment outside REVIEW_JUDGMENTS: <value>`); exit 1; no envelope written. Other kinds unchanged.
- For `route === 'development-render-verify'` only, `emitRepairs` loads the sanctions register after `mapFindings` and before `writeFileSync`: `loadSanctions` + `matchSanction` via `createRequire` (same pattern `site-capture.ts` uses for `index.cjs`), spec root = `repoRoot() + '/.spec'`; `SANCTIONS_REGISTER_INVALID` propagates (exit 1, no envelope). Other routes never load it.
- Sanction match: `rule_id` = constant `'verify/finished-site-review'`; `scope` = the finding's `cause` (the existing `scope: '*'` wildcard matches any cause). A cause whose entries match: its entries leave `repairs[]` AND `operator_dispositions`; one `WARN:verify/finished-site-review:<cause>` stdout line. `scope` never matches across `rule_id`s.
- Unsanctioned operator causes keep `operator_dispositions` verbatim. Once per unsanctioned operator cause, stdout prints `OPERATOR_DECISION:<cause>:<n> pages` (n = union of `routes[]` across that cause's entries) followed by one commented YAML entry: `rule_id: verify/finished-site-review`, `scope: <cause>` pre-filled, non-empty placeholder strings for `authority`, `justification`, `date` (non-empty so the register still loads pasted unfilled). Entries no finding refers to print `UNUSED_SANCTION:verify/finished-site-review:<scope>` (entries under other rule_ids ignored).
- Prints land between `WRITTEN` and the existing halt block; nothing new enters the envelope.
- `sanctions-register/index.js` `module.exports` gains `REQUIRED_FIELDS`; `gate-repairs.ts` uses it for the commented block (single source).

## 3. Read-first list

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `emitRepairs` (~l.400+), `checkFinding` (~l.130), `mapFindings`, `checkDoc`, `createRequire` is not yet imported (import `{ createRequire } from 'node:module'`).
- `.claude/skills/_shared/libraries/sanctions-register/index.js` — `loadSanctions`, `matchSanction`, `REQUIRED_FIELDS` (export it).
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` lines 40-46 — the `createRequire`/`require` pattern for `.cjs`/`.js` libraries.
- `.claude/skills/_shared/libraries/repo-paths/index` — `repoRoot()` already imported in gate-repairs.ts.
- `ponytail.md` in this skill folder.

New file: `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts` — dependency-free, exports `REVIEW_JUDGMENTS: readonly string[]` = `['colors', 'rhythm', 'missing-action', 'shape-fit', 'status-page', 'first-screen', 'image-delivery', 'card-navigation']` with a comment that `finished-site-review.md` Step 2's table is the checklist citing this module.

## 4. Change list and interfaces

Owned paths: `.claude/skills/_shared/scripts/gate-repairs.ts`; new `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts`; `.claude/skills/_shared/libraries/sanctions-register/index.js` (one export line only). No shared test resource. No prerequisite chunks. Interface to U2: `review-judgments.ts` path/name `REVIEW_JUDGMENTS` — U2's doc cites it by name; do not rename.

- `checkFinding(f, requireItems, idx)`: add the three rendered_review checks inside `if (f.kind === 'rendered_review')`, before the existing items check's return. `emit`'s stderr carries the `gate-repairs: ` prefix automatically via `main`'s catch.
- `emitRepairs`: after `const envelope = mapFindings(...)`, when `envelope`'s route is `development-render-verify`: `loadSanctions(join(repo, '.spec'))`; collect sanctions entries; drop entries from `envelope.repairs`/`operator_dispositions` whose cause matches; emit the WARN/decision/UNUSED lines after the existing `WRITTEN` stdout write and before the halt block. Group `operator_dispositions` by `cause` for the decision lines; page count is the union of all `routes[]` in that group.
- The commented entry format (exactly): lines prefixed `# ` with `    - rule_id: "verify/finished-site-review"`-style fields — simplest compliant shape: five `# ` lines, one per REQUIRED_FIELDS field, `rule_id`/`scope` pre-filled, other fields holding a non-empty placeholder like `<operator decision record>`.

## 5. Do-not, reasons and exceptions

- Do not change `mapFindings`'s envelope contract or `batch-lane.ts`; emit's outputs feed an unchanged merge. Exception: none — a conflict is a mismatch.
- Do not validate items content, producer, or non-rendered_review kinds.
- Do not touch `.env`, never read values; register loading is the only spec read.
- A planned test wrong or staying red once your code is correct returns a mismatch with evidence, never a test edit.
- Never run `git stash` (shared stash across worktrees); work aside goes in a WIP commit, then `git reset --soft b214061df1` and one final commit before returning.
- A conflict with the brief returns a mismatch with evidence to A; the exception is a revised brief.

## 6. Ordered steps

1. Read `gate-repairs.ts` fully (523 lines).
2. Create `review-judgments.ts` with `REVIEW_JUDGMENTS`.
3. Export `REQUIRED_FIELDS` from `sanctions-register/index.js`.
4. Extend `checkFinding` for `kind: 'rendered_review'` (AC1).
5. Extend `emitRepairs`: `createRequire` import + require `sanctions-register/index.js` typed as `{ loadSanctions, matchSanction, REQUIRED_FIELDS }`; gate the register load on `doc.route === 'development-render-verify'`; apply D4's drop/print semantics after the `WRITTEN` line, before the halt block.
6. Run the two targeted commands in section 7; all tests must pass.

Advisory: ~3 files, under 25 turns.

## 7. Commands

Run in this order from the worktree root:

```bash
bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts
bun test --isolate ./.claude/skills/test-verify/test/operator-dispositions.test.ts
bun run hooks:typecheck 2>&1 | grep -i "gate-repairs\|review-judgments\|sanctions" ; true
```

(`bun install` first if `node_modules` is missing.) Typecheck is best-effort: report any gate-repairs/review-judgments errors you introduced; pre-existing errors elsewhere are not yours.

## 8. Done-when, evidence and report

Acceptance criteria 1-5 green in the targeted tests; the whole adapter file and operator-dispositions file pass; commit lands only owned paths. Report cites `akrogon run-check` for test runs per the kept-output rule, commit ID, and the four fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
