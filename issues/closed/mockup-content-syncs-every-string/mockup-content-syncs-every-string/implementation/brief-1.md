# Brief 1: U1 parser (closure-proof.ts)

## 1. Goal

The applied-annotations parser accepts a mockup `replacements` list, refuses the mockup single pair, keeps the built-site single pair, and checks every listed literal against edit evidence. Plan decisions D1, D2, D3.

- D1. A round is a mockup round when its `touched_files` holds a rendered surface (`.html`/`.htm`). In a mockup round an `applied_content` entry needs `replacements: [{replaced_text, applied_text}]`, non-empty, with non-blank strings. A mockup entry with no `replacements` is refused at parse with `LENS_CLOSURE_PROOF_INVALID`; the detail names `replacements` and says to rerun refine. A built-site round (no rendered surface) keeps its required single `applied_text`, parse path unchanged. The round decides, not the entry's evidence.
- D2. Each `replacements[i].applied_text` equals a `present` member, and each `replacements[i].replaced_text` lies inside some `absent` literal (substring). Error details name the index, e.g. `replacements[10].applied_text`.
- D3. Parsed entry type gains `replacements?: Replacement[]` beside `applied_text?: string`. Export `interface Replacement { replaced_text: string; applied_text: string }`. `REQUIRED_FIELD_BY_DISPOSITION` keeps only `needs_operator: 'reason'`. The content claim is a discriminated union `{kind:'built_site'; appliedText} | {kind:'mockup'; replacements}`.

## 2. Acceptance criteria

1. `bun test ./integrations/tests/lens-closure-proof.test.ts` passes, including describe `Lens closure mockup replacements (11-string hand manifest)` and the built-site regression cases. These are planned tests committed on the branch; you do not edit them.
2. `bun run hooks:typecheck` exits 0.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-syncs-every-string/mockup-content-syncs-every-string/plan-sketch.patch`, the second `diff --git` block (`integrations/lens/closure-proof.ts`). It is the planning sketch that turned every case green. Start from it.
- `integrations/lens/closure-proof.ts` (`parseEntry`, `parseEditEvidence`, `verifyEditEvidence`).
- `integrations/tests/lens-closure-proof.test.ts` (read only).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

- Owned path: `integrations/lens/closure-proof.ts` only.
- Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 0a80daf92a5659e0ebcabc2d37632d9b0628dd8b.
- Apply the closure-proof block of the sketch: `git apply --include='integrations/lens/closure-proof.ts' <plan-sketch.patch path>`, then review it against D1–D3 and tidy only if needed.

## 5. Do-not

- Do not edit any test or fixture. A planned test red once your code is correct is a mismatch you return with evidence. Exception: a revised brief from A.
- Do not touch other files (`verify-refine-fixtures.ts` and prose belong to other workers). Exception: a revised brief.
- No single-pair fallback for mockup rounds (design: fail loud, no old-shape fallback).
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, and before returning `git reset --soft <creation commit>` and make one commit for the unit.
- Never stop processes by pattern (`pkill -f`, `killall`).

Reasons restated: tests are locked after planning; scope belongs to other units; the design forbids fallback; the stash is shared. Exceptions only via a revised brief from A.

## 6. Steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Apply the sketch block to `closure-proof.ts` (D1–D3).
3. Run the commands in section 7; fix until green.
4. Commit once: `feat(lens): mockup applied_content records every replacement` (no co-author line).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-closure -- bun test ./integrations/tests/lens-closure-proof.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Report

Paste the `check <label>: <exit> <path>` lines. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
