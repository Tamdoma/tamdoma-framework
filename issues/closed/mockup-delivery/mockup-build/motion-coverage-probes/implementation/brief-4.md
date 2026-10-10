# Brief 4 — F3 repair: real-page judgment runs with product probe evidence (criterion 10)

## 1. Goal

Repair B finding F3 (review-B.md, reviewed head 88206dc74): criterion 10 is unverified because the judging child judged hand-written records via a synthetic skill. New end state: two committed real fixture pages (known-acceptable + unreachable-content, realistic variant scale) with committed probe maps; the judging child reads the SHIPPED `rendered-variant-review.md` probe/judge instructions, generates the probe record with the PRODUCT probe over the staged page, verifies artifact binding, and judges per the shipped P1 bullets; the replay test asserts page→probe→verdict provenance. (Plan D9 as refined by the 2026-10-08 check.fix note; design Taken: model-judged accept/reject on real pages at target size.)

## 2. Acceptance criteria

1. `pages/acceptable.html` (hero + reveal + working accordion/drawer, real copy, realistic variant scale, 2 mapped items) and `pages/unacceptable.html` (same scale; hero visible + required pricing content never reachable, e.g. display:none ancestor + disconnected control) exist with `maps/acceptable-map.json` / `maps/unacceptable-map.json` (schema `motion-probe-map-v1`, artifact path = page filename, sha256 = sha256 of committed page bytes).
2. Running the product probe CLI locally over each page+map yields: acceptable record all items `visible` with clean `reduced_motion`/`js_off` loads; unacceptable record with the pricing item `not_visible` in its reachable state and loads (pre-verified BEFORE any live run; paste both outputs).
3. `skill/proof-motion-judge/SKILL.md` (allowed-tools `[Read, Bash, Write]`, positional args `<page> <map> <record-out> <verdict-out>`, consumer-relative) instructs: Read shipped `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` Step 1.5 + Step 2 P1 bullets; run the product probe via Bash (`bun .claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs --serve <page-dir> --map <map> --url-path <page-file> --out <record>`, exact argv spelled from args); verify `record.artifact.sha256` equals `sha256sum` of the page file and stop loudly on mismatch; judge per the shipped P1 bullets only; write `verdict.json`; reply the verdict word.
4. `scripts/record.ts` stages pages+maps (no hand-written records) into `motion-judge.lane/<case>/`, launches the same 2 live sessions (model claude-sonnet-5-5, effort medium, skipPermissions:false, same consumer + capture hygiene), copies the lane-generated `record.json` into `recordings/<case>/probe-record.json`, and meta gains page/map/record paths + page sha. Both fresh recordings judge as expected (acceptable/unacceptable).
5. Replay test extends (keeps every existing assertion): committed page+map exist; map artifact sha == sha256(committed page bytes); committed `probe-record.json` schema/artifact equals map artifact and covers every mapped id; child transcript contains the literal production-doc path `rendered-variant-review.md` and the literal probe argv `kit/scripts/lib/motion-probe.mjs` (literal commands/paths, not prose assertions). `bun test motion-probe-judgment.test.ts` green; `generate-checksums.ts` rerun with the new/changed `.ts` in the same commit.
6. `records/` hand-written inputs deleted (source: B finding F3 — synthetic inputs do not discharge criterion 10); fixture README rewritten for the real-page flow incl. "regenerate map sha when page bytes change".

Fallback (Bash-denied only, with evidence): if the forked child is denied Bash at runtime (paste the denial), record.ts pre-generates both lane records with the product CLI over the staged pages before launch, the skill judges the generated record + binding check moves fully into the replay test, and the brief report records the denial + fallback. Do not use the fallback without pasted denial evidence.

## 3. Read-first list

- `plan.md` D9 + 2026-10-08 check.fix note; `review-B.md` F3 verbatim; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Current `hooks/tests/fixtures/motion-probe-judgment/{scripts/record.ts,skill/proof-motion-judge/SKILL.md,records/*.json,README.md}` + `hooks/tests/motion-probe-judgment.test.ts` (all in your worktree HEAD, which includes B's F1/F2 repair commits)
- `kit/scripts/lib/motion-probe.mjs` CLI contract (`--serve/--map/--url-path/--out`, `assertMapBinding`) and `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, argv)
- Shipped `test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` Step 1.5 + Step 2 P1 (the instructions the skill must cite, never duplicate)
- Existing `test/variant-review-fixtures/probe/*.html` as markup patterns (small); scale up to variant size with real copy

## 4. Change list and needed interfaces

- Owns: `hooks/tests/fixtures/motion-probe-judgment/**` (pages/, maps/ new; records/ deleted; skill, record.ts, recordings/, README rewritten), `hooks/tests/motion-probe-judgment.test.ts`, `hooks/checksums.json` (regen only). No other paths.
- No prerequisite chunks (single finding, single wave). No shared test resource with another worker (sole unit). Consumer lane `.temp/proof-34b/consumer-motion-judge` + live `claude` are this unit's alone.
- Probe CLI (already on lane): `bun <repo>/.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs --serve <dir> --map <map.json> --url-path <file> --out <record.json>`; map artifact.path must equal `--url-path`; sha = file bytes sha256. Child runs it with cwd=consumer root; spell paths consumer-relative.
- Keep 2 mapped items per page (each item costs ~1-2 min of probe loads; 30-min session-trace bound per case).

## 5. Do-not, reasons and exceptions

- Do not hand-write or hand-patch any probe record or recording — recapture via record.ts; violated provenance is the defect being repaired. Exception: none.
- Do not duplicate judgment rules into the skill — it cites the shipped P1 bullets; embedded rules reintroduce the synthetic-instruction defect. Exception: a revised brief from A.
- Do not touch `.claude/skills/`, `kit/`, or any file outside the owned paths — F1/F2 repairs are landed; touching them reopens settled findings. Exception: none; return a mismatch instead.
- Do not weaken any existing replay assertion or the model/effort/skipPermissions pins. Exception: none.
- Do not mock the probe, the browser, or `claude` — real pages, real probe, real child, or a blocked mismatch with the exact error.
- Restated: no hand-written records; no embedded judgment rules; owned paths only; no weakened assertions; nothing mocked. A scope/interface change needs a revised brief from A — return a mismatch with evidence instead.

## 6. Ordered steps

1. Write pages+maps; compute map shas from committed bytes. Run the product probe CLI locally over both; confirm criterion-2 shapes (acceptable all-clean, unacceptable unreachable). This is the fail-fast gate before live runs.
2. Rewrite the skill + record.ts lane flow (stage pages/maps; copy back probe-record.json; meta paths+sha). Delete `records/`.
3. Test commit: pages, maps, extended replay test (red: no probe-record.json yet — show the failing output).
4. Run record.ts end-to-end (2 live sessions); on verdict mismatch, fix the PAGE (ambiguous reachability), never the verdict. Extend README.
5. Replay test green; regen checksums; fix commit with all capture outputs.
6. `bun run hooks:parity && bun run contracts:verify`.

Advisory: ~10 files + 2 live sessions (dominant wall time); under 50 turns.

## 7. Commands

`bun install` first (worktree has no node_modules). Then: product probe CLI per step 1; `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts`; `bun .claude/hooks/scripts/generate-checksums.ts`; changed-test gate `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=01f44f41d15b7fbd22e5726208a6c3e16d6678c0`. A runs criterion proof + full checks separately.

## 8. Done-when, evidence and report

All six criteria pass with pasted outputs (local probe outputs, record.ts session lines, replay green, checksums diff note). Both commits carry `Test-Change:` trailers per fixture/test path (deletions cite B finding F3).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
