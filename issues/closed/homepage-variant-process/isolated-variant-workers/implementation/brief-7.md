# Brief 7 (check.fix r1): restore repair-mode worker instructions + nit fixes

## 1. Goal

Fix review findings A-F1 (= B-F1, blocking) and nits A-N1/N2/N3 + B-N1/N2 without weakening criteria. After this, repair units keep their merged-sibling behavior under the new reads-driven Work text.

## 2. Numbered acceptance criteria

1. `design-variant-batch/SKILL.md` Turn 1 is mode-aware: a unit with a `repair` field reads the `batch.reads.repair` keys, else the `create` keys (strings + every list entry, skip null). The no-re-read rule covers create units only; repair units Read their revised `spec_path` (no brief is injected for them). (F1)
2. Turn 2 restores the repair sentence: for a repair unit, read the existing artifact at `path`, change only what `repair.items` flags, write to `output_path`. Mirrors `design-compose-batch` wording. (F1)
3. The never-read ban excepts the named on-demand motion reference as well as `work.items`-named paths (no self-contradiction). (A-N3)
4. `kit/contracts.md` per-variant checklist carries a content-first line reworded to staged `asset_paths` (builder-visible), complementing assembler `asset_map` validation. (A-N1)
5. Inject loop resolves leading-slash `spec_path` values repo-relative (aligned with `check-batch-reads.ts`); shared helper + handoff resolution untouched. Proven by a render with a leading-slash `spec_path` copying the fixture brief. (A-N2)
6. `.claude/skills/AREA.md` inject-context parenthetical adds unit briefs; fixture `manifest.yaml` gains a one-line comment that its `blueprint:` value is intentionally unresolvable (key presence only). (B-N1/N2)

## 3. Read-first list

- `.claude/skills/design-variant-batch/SKILL.md` (Work section)
- `.claude/skills/design-compose-batch/SKILL.md` (copy its mode-aware Turn wording)
- `.claude/skills/_shared/scripts/inject-context.ts` (inject loop)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (`resolveUnderRepo`)
- `.claude/skills/design-create-mockup/kit/contracts.md` (per-variant checklist)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files (6, all small):
- EDIT `design-variant-batch/SKILL.md` Work only (criteria 1-3). Frontmatter (`repairs:`, `reads.repair`, model/effort) untouched.
- EDIT `kit/contracts.md` checklist: add `- [ ] Content-first asset use (when the brief stages assets): sections reference their staged `asset_paths`, `prominence: "primary"` assets have dominant placement, portrait assets in portrait containers, proof screenshots shown as authentic images` (criterion 4).
- EDIT `inject-context.ts` inject loop only: if the `spec_path` value starts with `/` (and is not already under the repo root / an existing absolute path), resolve it under the repo root before `existsSync` (criterion 5). Keep the unit/key/path error shape.
- EDIT `.claude/skills/AREA.md` one phrase (keep ≤40 lines, same 4 sections) + fixture `manifest.yaml` one comment line (criterion 6).

Reference wordings: base repair sentence was "For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`." Compose-batch Turn 1: "Read every path named by the `batch.reads` keys for each unit's mode ... Mode per item: `repair` field present -> repair; `review_only: true` -> review; else create ... `path` is read only for review and repair units; for create units it is the future output, not an input."

## 5. Do-not, reasons and exceptions

- Do not touch `batch.repairs`, `reads.repair`, model/effort, or any sibling-owned step/line: this repair restores sibling behavior in shared Work prose only; exception is a revised brief from B.
- Do not change inject behavior for repair/review skipping, headings, or error shape: only the leading-slash resolution is in scope; exception is a revised brief.
- Do not weaken any assertion or checklist line (no deletions to go green): return a mismatch with evidence instead.
- Do not run the full suite: section 7 plus the render/grep proofs only; B reruns blocking checks.
- Restated: exclusions protect sibling surface and assertion strength; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Batch Work (criteria 1-3): rewrite Turn 1 mode-aware + Turn 2 repair sentence + ban exception, mirroring compose-batch. Verify by reading the section aloud against each criterion.
2. Contracts checklist (criterion 4): add the content-first line in checklist position (after the Lens-safe/assets lines, before font note).
3. Inject loop (criterion 5): derive the proof first (craft a leading-slash `spec_path` handoff copy in /tmp pointing at the real brief path; confirm current exit 1 = red), then fix, re-render (exit 0 + own marker = green). Delete the /tmp handoff after.
4. AREA phrase + manifest comment (criterion 6). Verify AREA still has exactly Commands, Key files, Non-obvious patterns, See also as second-level sections.
5. Reprove F1 behavior end to end: render one create handoff (own brief injected, Turn-1 text consistent) and describe the repair path in the report (reads.repair keys → read path + revised brief → change flagged only).
6. Run section 7 command.

Advisory size: about 5 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-6 pass with pasted render output (leading-slash red→green) and section-7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
