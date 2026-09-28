# Brief-1: version bump + freeze 1.0.1

## 1. Goal

Cut frozen renderer 1.0.1 through the sanctioned script. Plan decisions: D1 (two-line bump), D3 (script-only generation, completeness bar).

## 2. Numbered acceptance criteria

- C1: `RENDERER_VERSION` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` is `"1.0.1"` and `renderer_version` in `.claude/skills/dev-render-satellite/modules.json` is `"1.0.1"`. `git diff` on tracked source shows only those two lines.
- C2: `renderers/1.0.1/` holds `render.js`, `modules.json` (claims `1.0.1`), `closure.json` (`renderer_version 1.0.1`, file list equals disk, every sha256 matches), `runtimes.json` (bun list includes the running `bun --version`), and all 9 `ASSET_FILES` under `assets/`.
- C3: `test/fixtures/renderer-expectations/1.0.1.json` exists with `renderer_version 1.0.1`, `recorded_with_bun` equal to running Bun, and 4 site entries. An independent re-render of all 4 sites through `renderers/1.0.1/render.js` reproduces every recorded hash (temp script, pasted output).
- C4: `git diff --exit-code` passes on `renderers/1.0.0/` and `test/fixtures/renderer-expectations/1.0.0.json` (byte-identical).
- C5: `bun test/record-expectations.ts` default still fails ONLY on the pre-existing `1.0.0` input-drift mismatch (same `got` hashes as base: dist `52700b96…`, manifest `31a2c444…`, tokens match). Paste the tail as evidence; do not chase this failure, it is owned outside this leaf.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — the one writer; read fully before running.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` lines 60-66 — the version constant.
- `.claude/skills/dev-render-satellite/modules.json` — the version line.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `verifyVersion` / `--record` flow.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff wins.
- Open the index only on a gap in this list.

## 4. Change list and needed interfaces

- `scripts/render-sites.ts`: one literal `1.0.0` → `1.0.1` on the `RENDERER_VERSION` line only.
- `modules.json`: one literal `renderer_version` → `1.0.1` only.
- Generated (by the script, never by hand): `renderers/1.0.1/**`, `test/fixtures/renderer-expectations/1.0.1.json`.
- Interface: run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` from the worktree root. It refuses to overwrite; on success it prints `froze renderer 1.0.1 -> …`.
- Chunks that must land first: none (first unit). Paths this unit owns: the files above. Shared test resource: none. Consumed output: none. Later units consume `renderers/1.0.1/render.js` and the `1.0.1` expectations file.

## 5. Do-not, reasons and exceptions

- Do not hand-edit anything under `renderers/` or `test/fixtures/renderer-expectations/`; the script seals closure hashes and hand edits break them. Exception: none, re-run the script instead (delete `1.0.1` outputs first if regenerating).
- Do not touch `renderers/1.0.0/` or `1.0.0.json`; Q43 forbids editing a frozen release. Exception: none.
- Do not change any other renderer source line; design allows only the version constant. Exception: revised brief from B.
- Do not edit test files or the enum inventory; units 2-4 own them. Exception: revised brief from B.
- Do not call the paid Anthropic API (subscription only). Exception: none.
- Restated: scope, the frozen-release ban, and the script-only rule are locked; the way past one is a mismatch return with evidence, and the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. `bun install` in the worktree, then read `freeze-renderer.ts`. (Setup.)
2. Apply the two one-line bumps. `git diff` must show exactly two changed lines on tracked files. (Files: render-sites.ts, modules.json; criterion C1.)
3. Run the freeze script from the worktree root. (Criterion C2/C3 setup.)
4. Verify C2 by inspection: list `renderers/1.0.1/`, cat `modules.json`/`closure.json`/`runtimes.json` version fields, count asset files. (Criterion C2.)
5. Write a temp script under `/tmp` (never committed) that builds a run root via `test/fixture-ctx.ts` exports, renders all 4 sites through `renderers/1.0.1/render.js` with request JSON `{site_root, site_id, site_url, seed}`, and compares dist/tokens/manifest hashes to `1.0.1.json`; paste its output, then delete it. (Criterion C3.)
6. Run the C4 `git diff --exit-code` check and the C5 default-mode run; paste both results. (Criteria C4/C5.)
7. Run the section-7 gate, `git add` only this unit's paths (never `.temp/`), commit, return the commit ID with the section-8 report.

Advisory size: about 2 edited files plus generated output, under 10 turns.

## 7. Commands

Changed-test gate (run before returning, with this exact base):

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175 bun run hooks:parity && bun run contracts:verify
```

Targeted iteration (run in the worktree):

```bash
bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
git diff --exit-code -- .claude/skills/dev-render-satellite/renderers/1.0.0 .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json
bun .claude/skills/dev-render-satellite/test/record-expectations.ts
```

B runs the full suite separately; do not run `framework:verify` or the typechecks.

## 8. Done-when, evidence and report

Done when C1–C5 hold, the gate passes, and only this unit's paths are committed. Paste the freeze output line, the C2 file/version evidence, the temp re-render output, and the C4/C5 results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
