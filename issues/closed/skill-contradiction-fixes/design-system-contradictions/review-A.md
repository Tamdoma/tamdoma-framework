# Review A: design-system-contradictions

Reviewed head: `52202e30f` on base `e612d10ee`. Branch `design-system-contradictions`.

## What I verified

- Diff scope: `git diff e612d10ee..HEAD --name-only` = 3 files (`pattern-brief-template.yaml`, `tailwind-colors.md`, `wcag-contrast.md`), all in-skill; `description:` untouched; `wcag-contrast.md` diff is the row-8 prose line only, zero table rows.
- Commits: 5 commits, one per true row, each naming its row, all `k4-policy:` (evidence-decided; no ties occurred).
- Row 1: `generate-satellite-tokens.ts:299` `info: semanticRamp(215)` — 215 in blue band, outside the file's own cyan band (170–200, :603). Post-fix: `Blue (Default Primary, Info)` header and `Info | blue-600 | blue-400`; no other skill file references cyan for Info.
- Row 2/6: `pattern-brief-template.yaml:56,59` now read "any source is valid unless discovery_answers.typography_class is …" — matches SKILL.md:261 and :263.
- Row 5: teal-600 `#0d9488` recomputed 3.7443 on white; `brand-700` comment claim 5.47 verified (5.4733 via `contrastRatio`/`parseColor`).
- Row 8: all named -700 shades recomputed ≥5.02 on white (green 5.02, amber 5.02, cyan 5.36, teal 5.47, emerald 5.48) — the replacement claim is itself correct.
- Cross-boundary rows: no skill file changed for rows 3, 4, 9–12; `wcag-contrast.md` tables untouched.
- Checks: base and head identical — `hooks:parity` 17/17, `contracts:verify` ok (same 2 pre-existing warnings), `hooks:selftest` 2196 pass, `test:token-contrast` pass. Report at `implementation/report.md` with base/head results and log paths.
- No `AREA.md` in diff; no documented behavior outside the skill changed (prose corrections inside the skill only). `src/test-files.ts` does not exist in this repo; no test files were changed in any case.
- Debate was `no` for this leaf, so no position/rebuttal artifacts expected.

## Findings

**N1 (Nit)** — `kit/quickref.md:36` still uses unqualified `typography_class` while the template now says `discovery_answers.typography_class`. Reproduction: `grep -n typography_class .claude/skills/design-create-design-system/kit/quickref.md`. Deferred: quickref is a summary view whose shorthand does not mislead a reader today (the template comment is the actionable surface), and row 6's named fix scope was the template lines; no reader breaks. Promotes to a Fix if a consumer parses `typography_class` from quickref rather than `discovery_answers`.

**N2 (Nit)** — Row-1 fix deleted the entire `### Cyan/Sky` palette block rather than re-labeling it, removing cyan shade values 50–950 from the library. Reproduction: `git show 9ceef3b64 -- .claude/skills/design-create-design-system/libraries/tailwind-colors.md`. Deferred: the block's sole semantic purpose was the `(Info)` label; `cyan-500` remains in the Data Visualization list (:196), no skill file or script consumes the removed values, and rows.md explicitly scoped cyan-500 as unrelated. Promotes to a Fix if a downstream template needs standalone cyan palettes.

## Verdict

`ready` — every done-criterion proven, checks green and identical to base, no Fix-grade defect found.

## Operator actions

None.

## Re-check after check.fix — 2026-10-05

Reviewed repair range `52202e30f..988f1eee2` (B's three repair commits + rebase onto `33d21cb7b`, which includes merged sibling `stale-and-math-facts` `010f8ebea`).

- **F1 confirmed repaired** (`7e4f57c6d`): `### Cyan/Sky` palette block restored at `tailwind-colors.md:88` without the `(Info)` label; semantic row stays `Info | blue-600 | blue-400`; `cyan-500` in the viz list (:204) intact.
- **F2 confirmed repaired** (`3c0abe9a7`): `quickref.md:36` now reads `discovery_answers.typography_class`; no unqualified occurrence remains in the skill.
- **F3 confirmed repaired** (`988f1eee2`): `implementation/teal-example-proof.ts` parses the fenced CSS via installed PostCSS + real `contrast-core`; `teal-old-on-new.log` shows expected 3.7443 vs actual 5.4733 assertion failure (old expectation fails on new text — direction 1) and the symmetric new-on-old log is retained. Classification corrected in the report; no wording assertion added.
- Rebase resolution kept sibling's recomputed table values and leaf's row-8 prose; combined line (general rule + named-family examples) is consistent.
- Leaf diff vs new base: still only the 4 in-scope files; sibling's table edits live on upstream commits, not ours.
- `bun run test:token-contrast` at `988f1eee2`: 1 pass, 0 fail.
- The merge-routed `framework:verify` red resolved as flake under concurrent-suite load (failing test passed at base inside the same command and at head standalone; head rerun fully green — see report.md).

Verdict unchanged: **ready**.
