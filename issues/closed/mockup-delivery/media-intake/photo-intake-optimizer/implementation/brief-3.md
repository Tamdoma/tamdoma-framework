# Brief-3: U2 approval gate (wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/photo-intake-optimizer-u2`
Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/media-intake/photo-intake-optimizer/plan.md`

## 1. Goal

Build the info-gathering approval gate: currentness validator, triage sync for
unsupported uploads, checkpoint refusal, blueprint step text. Binding decisions:
D2, D6, D7, D8, D9. Proves C3-refusal, C4, C5-hold.

## 2. Numbered acceptance criteria

- AC1 (C4): approving info-gathering in each of the four blueprints refuses with a
  message naming the missing, stale (membership, source hash, recipe version, or
  output hash), or failed result, and passes on a current result or an explicit
  no-photo result for an empty applicable intake. Proven through the real
  `resolveCheckpointGate({action: 'approve'})` path, one case per blueprint.
- AC2 (C3-refusal): a run killed midway (stale staging present, map not current)
  leaves the previous revision in place and approval refuses the unfinished one.
- AC3 (C5-hold): excluded entries with open triage problems hold approval; each
  problem names its path and the fix `export as JPEG`; answering fix or proceed
  releases the hold per problem. An unsupported-only pool never passes as an
  empty-intake success.
- AC4: one deliberate break (e.g. accept a stale recipe version) turns the test
  red, then revert; no mutation score.

## 3. Read-first list

- Leaf `plan.md` decisions D2, D6, D7, D8, D9.
- U1's landed `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (import
  `RECIPE_VERSION`, path constants, map types; reuse, do not redefine).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`approveCheckpoint`;
  the D9 hunk goes before the gate clears).
- `.claude/hooks/infrastructure/residue-triage.ts` (`buildTriageProblems`,
  `residueDisposition`, `recordAnswer`; reuse for D8).
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (triage-in-test precedent).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/hooks/validation/validate-photo-intake.ts` (new): currentness check
  (D6), pass/fail rules (D7), idempotent triage sync per map revision (D8, stable
  problem id per excluded source path).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (D9 hunk only: consult
  the validator before clearing the gate, only when gated phase is
  `info-gathering` in one of the four blueprints; return the existing invalid-gate
  shape so the message surfaces via `checkpoint-resolution-blocked`).
- The four blueprints (info-gathering step text only):
  `.claude/workspaces/website/blueprints/local-business-website.md`,
  `.claude/workspaces/website/blueprints/national-brand-website.md`,
  `.claude/workspaces/website/blueprints/ecommerce-website.md`,
  `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- `.claude/hooks/tests/validate-photo-intake.test.ts` (new).

Chunks landing first: U1 (map format and optimizer). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the optimizer, write gate, consumer docs, or spine: sibling units
  own those paths. Exception: none.
- Do not redefine the map shape or recipe version: import U1's contract. Two
  definitions drift. Exception: return a mismatch with evidence instead.
- Do not change checkpoint behavior for any other phase or blueprint: the refusal
  is scoped to info-gathering in the four blueprints. Exception: a revised brief.
- Do not record operator answers yourself: only the operator's per-problem answer
  creates acceptance (residue-triage contract). Exception: none.
- Restated: stay inside the owned paths because parallel units share the lane;
  return a mismatch with evidence rather than changing scope or locked decisions;
  only a revised brief from A authorizes such a change.

## 6. Ordered steps

1. Test file: write AC1-AC3 cases first against the real approval path, watch them fail.
2. Validator module: currentness, pass/fail, triage sync.
3. Checkpoint hunk: D9 consult before gate clear (AC1-AC3 green).
4. Blueprint step text in all four files (same text).
5. Deliberate-break check (AC4), then revert.
6. Run the section 7 command.

Advisory size: about 7 files, under 20 turns; the four blueprint edits are one repeated step.

## 7. Commands

Run from the worktree root only:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus targeted proof during development:
`bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts`.
A runs full criterion proof and every `checks` command separately; do not run them.

## 8. Done-when, evidence and report

Done when AC1-AC4 pass and the section 7 command is green. Commit only the owned
paths. New test file needs no cited source and no trailer. Return the commit ID
with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
