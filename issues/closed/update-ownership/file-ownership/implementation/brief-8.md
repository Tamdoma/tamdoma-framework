# Brief 8: migrate existing fixtures, SKILL check, C15 (plan steps 6-7)

## 1. Goal

Migrate every existing fixture from `ownedTops`/`unionTops` to `ownedFiles`, rewrite the two behavior-changed fixtures per locked design, verify the SKILL stop wording, and prove C15. Plan criteria C14, C15 and notes N3, N4, N5. Outcome: all twelve existing fixture files exit 0 singly.

## 2. Numbered acceptance criteria

- M1: `rg -n "ownedTops|unionTops" .claude/skills/admin-factory-update/` returns no match. Every former call site now uses `ownedFiles(dir, installed, incoming)` with identical arguments. Paste the rg output.
- M2: `lifecycle-first-adoption.fixtures.ts` rewritten per N3: diverged case completes exit 0 on the first run (shipped-tuple adoption) via `runRunnerWithGenesis(dir, [], pair.oldReleaseSha)`; plain `runRunner` exits 1 here because the synthetic chain cannot reach production genesis (measured). Asserts replacement, marker, commit delta, and the kept no-retirement-on-adoption assertion; the exit-2, seed-line, and `--overwrite` expectations are gone. The clean case keeps plain `runRunner` (lazy provenance: zero diffs means no walk). File exits 0.
- M3: `check-mode.fixtures.ts` clean-check asserts D11 prefixes (`write: docs/keep.md`, `local-edit: docs/keep.md`) instead of diff-stat wording; paused-merge case untouched. File exits 0.
- M4: `collisions`, `install`, `lifecycle-clean`, `lifecycle-edits`, `lifecycle-noop`, `lifecycle-retired`, `refusals`, `transition-five`, `transition-single`, `untouched` each exit 0 singly with migration-only edits, except behavior repairs the locked design mandates (report each with its decision ID; N5 covers dirty-marker: no edit needed). Known design-mandated repairs (measured by brief 1): `lifecycle-retired` consumer-deleted case now exits 0 per table row absent|present|absent=nothing and C2; `install` recovery-line assert must match the D9 pipeline and its marker-absent-after-failed-install assert must go (marker is protected).
- M5: `.claude/skills/admin-factory-update/SKILL.md` line 32 verified against actual stop output: read the line, run a stopped fixture if needed, and report changed or unchanged with pasted evidence. Expected: unchanged (seed line kept).
- M6: C15 rg proof pasted: no `MARKER_EXCLUDE`, `ownedTops`, `unionTops`, `owned.join(" ")`, `FACTORY_UPDATE_RELEASE_GENESIS` in `.claude/skills/admin-factory-update/`, and every `ls-tree --name-only` in U carries `-r`.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`ownedFiles` signature from brief 2)
- `.claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts` and `check-mode.fixtures.ts` (the two rewrites)
- `.claude/skills/admin-factory-update/SKILL.md` line 32
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C14, C15, N3-N5
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Edit in `.claude/skills/admin-factory-update/test/`: every `*.fixtures.ts` file that references `ownedTops` or `unionTops` (grep first; `check-mode` and `refusals` have none): swap import and call to `ownedFiles` with identical `(dir, installed, incoming)` arguments. Rewrite the two N3/N4 fixtures. SKILL.md only if M5 proves a wording drift.

Notes: transition files resolve the live runner path locally and clone the live checkout at old bases; they are slow (600s timeouts) and exercise the abort exception plus legacy forwards. `ownedFiles` argument order matches `ownedTops`. Keep `topOf` imports where still used.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, package.json, or new fixtures (other briefs own them; a failure caused by those files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not weaken assertions to get green (migration-only edits plus design-mandated behavior repairs). Exception: none.
- Do not rewrite transition flows (migrate their ownership calls only; flow changes need a revised brief). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because shared files belong to other briefs and transition flows are out of scope; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Grep `ownedTops|unionTops` across the skill dir; read the two rewrite targets and SKILL.md line 32 (all criteria).
2. Swap every ownership call site to `ownedFiles` (M1, M4).
3. Rewrite first-adoption diverged per N3; run the file (M2).
4. Rewrite check-mode clean-check asserts per N3/N4 (D11 prefixes); run the file (M3).
5. Run each remaining M4 file singly; transition files last (slow). Paste ok lines. A failure traceable to U/harness behavior (not fixture code) is a mismatch with pasted output, not a fixture edit; if it looks environmental or pre-existing, record it as unverified with full evidence instead of repairing around it.
6. Perform the M5 SKILL check with pasted evidence.
7. Run the M1/M6 rg checks; paste outputs.
8. Run section 7 commands.
- Advisory: ~12 files, under 24 turns (mechanical swaps plus two rewrites plus slow transition runs); beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/check-mode.fixtures.ts
bun .claude/skills/admin-factory-update/test/collisions.fixtures.ts
bun .claude/skills/admin-factory-update/test/install.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-clean.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-noop.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-retired.fixtures.ts
bun .claude/skills/admin-factory-update/test/refusals.fixtures.ts
bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts
bun .claude/skills/admin-factory-update/test/transition-single.fixtures.ts
bun .claude/skills/admin-factory-update/test/transition-five.fixtures.ts
```

## 8. Done-when, evidence and report

Done when M1 rg is clean, all twelve files exit 0 singly (or carry explicit unverified-with-evidence entries), M5 reported with evidence, M6 pasted, and section 7 run. List every behavior repair with its decision ID separately from mechanical swaps.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
