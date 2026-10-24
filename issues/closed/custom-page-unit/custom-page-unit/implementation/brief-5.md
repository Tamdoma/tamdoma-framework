# Sub-brief U5: rebuild refine inputs + rebind review plants

## 1. Goal

Make the website fixture's downstream capture inputs consistent with the re-recorded `website/happy/` so the serial captures in the next wave succeed on their single allowed run: rebuild `website/inputs/refine/` from the new recorded homepage, keep `inputs/repair/` valid, and rebind the website `REVIEW_PLANTS` `find` literals to the new recorded page text. Plan decisions D7(b), R1.

## 2. Acceptance criteria

- `website/inputs/refine/variant-01-plain.html` rebuilt so every body paragraph matches real text in the new `website/happy/` recording's `core-pages/homepage.md` (the mockup-paragraph-coverage gate matches variant paragraphs against the page body before `<!-- METADATA -->`); keep the existing HTML skeleton and `data-section` structure style.
- `annotations.json` keeps both annotations `hb-a1` (whole-line replace) and `hb-a2` (extends a line inside a longer passage). **Keep each `comment` verbatim** — `inputs/repair/findings.json` and `gate-log.md` quote hb-a1's replacement literal, so preserving it keeps the repair inputs valid unchanged. Rebind only `target.exact`/`prefix`/`suffix` to strings that exist verbatim in the rebuilt variant.
- `summary.json` re-hashed: its `sha256` equals `sha256(variant-01-plain.html)` (`check-refine-freshness.ts` compares).
- `_variant-assignments.yaml` unchanged unless the variant id/path changed (they should not).
- `inputs/repair/` (`findings.json`, `gate-handoff.json`, `gate-log.md`) left as-is if the quoted literal still equals hb-a1's comment replacement; if you find a real mismatch, return it as a mismatch with evidence rather than guessing.
- `review-plants.ts` `website` block: all seven plants keep `kind`, `file`, `replace`, `expect` and their defect semantics; only `find` strings are rebound to verbatim text in the new recorded files (`deliverables/writing/pages/hollow-brook/…` under `website/happy/artifacts/workspaces/website/`). `applyReviewPlants` throws when `find` is absent — verify each bound string exists byte-for-byte in the recorded file. `acceptable_file`/`acceptable_section` stay unless the file/section no longer exists.
- No other lane's plants change; no test file changes (note: `review-plants.ts` is a fixture script under `tests/fixtures/` — it is in your scope exactly as bounded above; carry a Test-Change trailer for it).

## 3. Read-first list

- `website/inputs/refine/` (all four files), `website/inputs/repair/` (all three)
- `website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/` — new recorded page markdown (the rebind source)
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` website block (lines ~83–140) + `applyReviewPlants` in the same file
- `git show d88c2786c -- .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/refine/` — how the last rebuild was done (lane worktree HEAD is ≥ this commit, `git show` works)
- `website/README.md` lines ~26–30 (the documented recipe)
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts` — what the coverage gate matches (read only if the paragraph-matching rule is unclear from README)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only: `website/inputs/refine/{variant-01-plain.html,annotations.json,summary.json}`, `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` (website block `find` literals only). `inputs/repair/*` only if §2's check shows a real mismatch (then mismatch-return first).
- Chunks that must land first: already landed — U4's `website/happy/` recording is in this worktree's HEAD.
- Owned paths: the files above. Nothing else.

## 5. Do-not

- Do not run any capture — captures are paid and bounded; this brief edits inputs only.
- Do not edit `website/happy/` or any recording/test; do not touch non-website lanes' plants.
- Do not change plant defect semantics (kind, replace, expect) — only the `find` binding.
- Do not change annotation `comment` text (see §2 — it is the repair chain's pinned literal).
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restating: four owned files, rebind-only edits, no captures.

## 6. Ordered steps

1. Read the recorded new `core-pages/homepage.md` (hero/body text), the current variant HTML, annotations, summary, and the website plants.
2. Rebuild `variant-01-plain.html` from the new homepage text, preserving the skeleton and `data-section` structure.
3. Rebind `hb-a1`/`hb-a2` `exact`/`prefix`/`suffix` to verbatim strings in the new variant; keep `comment`s.
4. Update `summary.json` sha256 (`sha256sum variant-01-plain.html`).
5. Rebind each website plant `find`: for each `file`, read the new recorded file and pick a verbatim `find` string that keeps the plant's intent (e.g., `sense` finds a real one-on-one sentence in `service-pages/sports-injury.md`; `unsupported_claim`/`source_context`/`approved_defect` bind real homepage text; `repeated_passage` binds a `### `-heading in `core-pages/contact.md`; `brief_miss` binds a real list in sports-injury). Keep `replace`/`expect` where they still express the same defect on the new text; adjust `replace` text only where the defect wording depended on the old sentence — report any such case.
6. Verify every `find` literal with a grep (`grep -F`) against the recorded file — `applyReviewPlants` will throw on a miss.
7. Commit (message `test(custom-page-unit): rebuild refine inputs and rebind review plants on new happy recording`, trailer `Test-Change: <each changed file> rebuilt/rebound to the recaptured happy recording (same mechanism as d88c2786c); defect semantics and annotation comments preserved`).

## 7. Commands

No test commands — these are capture inputs; the single allowed capture runs in the next wave. Mechanical verification only:
- `grep -F '<find string>'` per plant against the recorded files (use `akrogon run-check --name u5-plant-binds -- sh -c '...'` with real greps if you want a kept log, or just report the grep results in your report).
- `sha256sum .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/refine/variant-01-plain.html` and confirm `summary.json` carries it.

## 8. Done-when

§2 items all hold, every `find` is grep-verified, sha256 matches, commit made; report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results, or none>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
