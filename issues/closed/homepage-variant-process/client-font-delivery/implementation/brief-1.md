# Brief 1: font input check script and fixtures

## 1. Goal

Create `.claude/skills/_shared/scripts/check-font-delivery.ts` with `--dir` and `--self-test` modes plus its fixtures. Covers plan D3, D4, D5 and notes N1, N2, N3, N5.

## 2. Numbered acceptance criteria

1. `--dir <dir>` reads every top-level `variant-*.html`, plus `final.html` and `_font-delivery.json` when present, and exits 0 when all notes pass.
2. A `local` entry with a missing file, a disallowed extension, or empty `license_evidence` prints `FONT_INPUT_MISSING family=<f> input=<license|files> owner=<o>` and exits non-zero.
3. A `provider-embed` entry with missing `embed_url`, empty license, or `access.status` other than `granted` prints `FONT_INPUT_MISSING` with `input=license` (license gap) or `input=kit-access` (url or status gap) and exits non-zero.
4. `google` and `system` entries need nothing more and pass.
5. An HTML file whose CSS names a font its note does not list prints `FONT_NOTE_STALE file=<file> family=<family>` and exits non-zero. Generic families are excluded.
6. `--self-test` passes these cases: all four sources passing; local missing file; local empty license; `.otf` file; provider missing `embed_url`; provider `access.status: missing`; nested path `fonts/brand/x.woff2` passing in both a variant-shaped folder and a component-shaped folder with the same `files[].path`; repaired variant adding a font with a missing file; `final.html` stale font; empty `fonts` list passing.
7. No network calls exist in the script. Kit access is judged from recorded `access.status` only.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `.claude/skills/_shared/scripts/check-batch-reads.ts` (copy its arg-parse, exit-code, and stderr style)
- Leaf `plan.md` Interfaces, Decisions, and Implementation notes sections
- Leaf `design.md` Interfaces section (note schema)

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Create in the worktree:

- `.claude/skills/_shared/scripts/check-font-delivery.ts` — dependency-free bun TS.
- `.claude/skills/_shared/scripts/fixtures/font-delivery/<case>/` — one dir per criterion-6 case, each case verifiable by grep in its named dir.

Needed shapes (copied from the design):

- Note: `{assets_root: string, fonts: FontEntry[]}`. HTML notes come from `<script type="application/json" id="font-delivery">`.
- Entry: `{family, roles[], faces[{weight_min, weight_max, style}], variable_axes[], language_coverage[], source, files[{path, weight_min, weight_max, style}], embed_url|null, license_evidence, access{status, evidence, owner}, chosen_by}`.
- `source` is `local|provider-embed|google|system`. `access.status` is `granted|missing|not-needed`. `access.owner` is `client|operator`.
- Resolution (N1): HTML note files resolve as `<dir-of-HTML>/<assets_root>/<path>`; `_font-delivery.json` note files resolve as `<dir-of-JSON>/<assets_root>/<path>`.
- Allowed local extensions: `.woff2`, `.woff`, `.ttf` (N3: anything else reports `input=files`).
- Generic families excluded from staleness: `serif, sans-serif, monospace, cursive, fantasy, system-ui, ui-serif, ui-sans-serif, ui-monospace`.
- Staleness scan (N5): `<style>` blocks plus `style=""` attributes; split `font-family` on commas; strip quotes and whitespace; every remaining non-generic name must appear in the note's families.
- Exact output lines: `FONT_INPUT_MISSING family=<family> input=<license|kit-access|files> owner=<client|operator>` and `FONT_NOTE_STALE file=<file> family=<family>`. `file` is the HTML basename.

## 5. Do-not, reasons and exceptions

- Do not touch `package.json` (brief 3 owns the `test:font-inputs` wiring). Reason: one writer per file per worker avoids conflicting edits. Exception: none.
- Do not probe kits over the network. Reason: the recorded status is the gate by design. Exception: none.
- Do not change the note schema or output line formats. Reason: brief 2 and the doc briefs depend on them verbatim. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Do not invent extra CLI flags. Reason: unrequested surface. Exception: none.

Restated: reasons are single-writer files, the no-network gate, verbatim cross-worker contracts, and no unrequested surface. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: about 2 deliverables (script plus fixture tree), under 16 turns.

1. Fixtures first (criterion 6): create one dir per case with minimal HTML notes, `_font-delivery.json` where the case needs it, and real small font files (a few bytes) where presence must pass. Derive the expected pass or fail line per case before writing the script.
2. Script `--dir` mode (criteria 1-5, 7): arg parse, note readers, D5 gates, N5 staleness scan, exact output lines, exit 1 on any gap else 0. Show red first: run `--dir` against a failing fixture with a stub that exits 0, then implement until it reports correctly.
3. Script `--self-test` mode (criterion 6): run each fixture dir through the same check function in-process, assert pass or fail plus the expected output substring, print `[PASS]`/`[FAIL]` per case, exit 1 on any mismatch.
4. Self-review: `bun --print` smoke run of both modes, confirm no `fetch` or network import in the file.

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Feature checks used inside the steps: `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir <fixture>` and `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`.

## 8. Done-when, evidence and report

Done when all seven criteria hold, both feature commands print the expected lines, and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
