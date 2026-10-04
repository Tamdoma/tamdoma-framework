# Brief W3-U8: package.json wiring

## 1. Goal

Apply every I3 proposal from the landed units to `package.json`, keeping the leaf's owned scripts wired and the chain consistent, under plan D8. Leaf artifacts: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/pkg-proposals-*.md`.

## 2. Numbered acceptance criteria

1. Every proposal in `pkg-proposals-mockup.md`, `-wsc.md`, `-arch.md`, `-tcq.md`, `-design.md`, `-audit.md`, `-admin.md` is applied or explicitly declined with a one-line reason appended to `.../implementation/wiring-applied.md`. A proposal is declined only when its target no longer exists or it contradicts D8.
2. `framework:verify:core`'s chain names only scripts that still exist in `package.json`; every removed check's chain segment is dropped; every kept/adopted script stays or is added.
3. `bun run framework:verify:core` exits 0 in your worktree (it is the leaf's whole core run; root-state guard wrapper not required here).
4. `git diff AKROGON_BASE -- package.json` touches only script lines — no dependency, name, or unrelated changes.
5. A one-line-per-script map of `framework:verify:core` membership before/after is appended to `wiring-applied.md` for the report's old→new proof mapping.

## 3. Read-first list

- `package.json` `scripts` block (lines ~90-160).
- All `pkg-proposals-*.md` under the leaf implementation dir.
- `.claude/skills/AREA.md` (documents fixture wiring convention — update the Commands/Key files lines only if a script it names was removed).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns `package.json` (scripts block only) and `.claude/skills/AREA.md` if AC3 note applies. Nothing else.
- Proposals may include: removal of deleted checks' `test:*` lines and chain segments; wiring of surviving unwired files (e.g. `data-led-pr-campaign` `.test.mjs`, `verify-offer-tracking.ts`, `verify-invariant-adherence-fixtures.ts`); renames.
- Shared-owned scripts (`skills:typecheck`, `test:redirect-continuity`, `test:ahrefs-client`, `test:content-prep-live-plan`, `test:motion-coverage`, `test:index-urls-runner`) stay in the chain untouched — their steps belong to other leaves.
- Wave 3. Requires U1–U7 landed (proposals exist).

## 5. Do-not, reasons and exceptions

- Do not edit any skill folder, test file, or other leaf-owned script — your surface is `package.json` scripts + possibly AREA.md.
- Do not remove a script another leaf might own: when a proposal's target is ambiguous, decline it in `wiring-applied.md` rather than guess.
- Do not reorder or reformat unrelated script lines.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Read every proposal file; build the apply list.
2. Snapshot current `framework:verify:core` membership (AC5).
3. Apply edits surgically — one script line or chain segment per change.
4. `node -e "JSON.parse(require('fs').readFileSync('package.json'))"` sanity, then `bun run framework:verify:core` (AC3); fix only chain/script wiring, never unit code.
5. Write `wiring-applied.md` with per-proposal applied/declined + before/after chain map.
6. Commit `package.json` (+ AREA.md if touched). Return commit ID.

Advisory size: 1 file, mechanical. Under ~20 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus `bun run framework:verify:core` as AC3 proof.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; `wiring-applied.md` written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
