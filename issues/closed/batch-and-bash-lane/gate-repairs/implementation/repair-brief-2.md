# Repair brief R2: doc touch-ups and verbatim evidence

## 1. Goal

Repair review-B F1/F2/N2 and the review-A Notes catalog row. Docs and evidence only; no code.

## 2. Numbered acceptance criteria

1. `parallel.md` repair bullet (line ~95): "units carry `repair: {kind, items}` and no spec path. A batch handoff may mix full and repair units." becomes true wording: repair units carry `repair: {kind, items}` plus passthrough keys such as `spec_path`, and every repairs entry carries `kind` (kind-less entries are rejected). Same fix for line ~176 ("A unit may instead carry ... and no spec path"). The Repair Lane step 2 refusal list replaces retired `GATE_HANDOFF_ID_MISSING` with the boundary code `REPAIRS_ENVELOPE_INVALID` (shape failures name the field).
2. `image-coverage.md` repairs table row for `IMAGE_COVERAGE_NO_DIST` changes from `failing_checks` to `unmappable`, matching the paragraph below it.
3. `test-content-quality/SKILL.md` `phases/whole-skill-default` catalog row gains `manifest_path` in key inputs and `repairs.json` in key outputs (same runner as the validation row).
4. `.temp/gate-repairs/dispatch-commands.txt`: the five `claude --print` dispatch commands are pasted verbatim in full (replacing the `<prompt: ...>` summaries). Source: the brief-8 worker transcript at `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-gate-repairs--/2026-09-26T12-19-30-737Z_01a0dda8-0331-7133-a1cc-e87258283dac.jsonl` (grep the nested `claude --print` invocations). No other repo file changes for this criterion.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The four files named in §2 (read the live passages before editing)
- `.claude/skills/_shared/scripts/repairs-envelope.ts` and the repair usage in `batch-lane.ts` (R1 output; exact codes and CLI form for criterion 1 wording)
- Pattern to copy: the existing three-signal sentence style in `parallel.md`.

## 4. Change list and needed interfaces

- `parallel.md`: three passages (repair bullet, line ~176 sentence, Repair Lane step 2 codes). Keep the 9-arg command form exact; refusal codes after R1: `GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`, plus `REPAIRS_ENVELOPE_INVALID:<field>` for malformed envelopes.
- `image-coverage.md`: one table cell.
- `test-content-quality/SKILL.md`: one catalog row (inputs + outputs cells).
- `.temp/gate-repairs/dispatch-commands.txt`: five full command strings. If a verbatim prompt is not recoverable from the transcript, say exactly which and why instead of inventing it.

## 5. Do-not, reasons and exceptions

- Do not touch any `.ts` file (checksums were finalized in R1); reason: any hook-tree edit would stale the committed checksums. Exception: none — return a mismatch instead.
- Do not touch any other doc or test; reason: repair scope is these four files. Exception: none.
- Do not invent prompt text; reason: evidence must be verbatim or explicitly marked unrecoverable. Exception: none.
- Restated: four files only, no code, no invented evidence; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files; verify R1's codes/CLI from the live tree (do not trust this brief's copy if the tree disagrees — tree wins, note it).
2. Apply criteria 1-3.
3. Extract and paste the verbatim dispatch commands for criterion 4.
4. Grep to prove no "no spec path" claim survives in `parallel.md`, then run the §7 command.

Advisory size: 4 files, about 8 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with before/after quotes and the proving grep pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
