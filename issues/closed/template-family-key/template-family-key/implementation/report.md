# Implementation report: template-family-key

Issue #744. Each template composition file is its own family keyed by file basename; `templateType` stays a label. Delegated run (plan: 2 waves, wave 1 = U1+U3, wave 2 = U2). No grants, no paid launches, no count lines.

Base: `70dec25fc2` (origin/main, `AKROGON_BASE`, unchanged — both refreshes no-ops: branch already on it at pass start and after landing). Committed head: `dd55f1b7ac`.

## Changed files and reasons

| Commit | Files | Unit / why |
|--------|-------|------------|
| `2e85095aff` | `family-resolver.test.ts`, `image-slot-assignment.test.ts` | plan.synthesis: committed criterion tests (red on main) before product code; Test-Change trailers on both files |
| `b87fe2ae71` | `.claude/skills/_shared/scripts/family-membership.ts` | U1 (worker `template-family-key-u1`, subagent commit `4f19df4495` cherry-picked): `TemplateComposition.key`, `resolveFamilies` identities on `key`, `loadCompositions` emits stem key + comment rewrite |
| `49dc60bdf1` | `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` | U3 (worker `template-family-key-u3`, commit `59a0c7dc9d`): step-2 `<param>` parenthetical names the file-basename key; collision-suffix rule verbatim |
| `dd55f1b7ac` | `.claude/skills/_shared/scripts/image-slot-assignment.ts` | U2 (worker `template-family-key-u2`, commit `969fc7900f`): `loadDocs` template row gains `key`, `assignImageSlots` joins `templateEntities.get(t.key)`, header comment updated; `doc.templateType !== null` markers untouched |

No other files changed. All worker worktrees removed.

## Commands run and results

Worker-targeted (in worker worktrees, cited by workers):
- `check u1-family-resolver: 0` — 19 pass — `check-u1-family-resolver-1795256262345-3995108.log`
- `check u1-typecheck: 0` — clean — `check-u1-typecheck-1795256278492-4004203.log`
- `check u2-image-slots: 0` — 31 pass — `check-u2-image-slots-1795256353708-4096007.log`
- `check u2-typecheck: 0` — clean — `check-u2-typecheck-1795256369295-4100017.log`

Lane picks (each cherry-pick followed by its changed-tests run):
- `check wave1-u1-resolver: 0` — 19 pass on `b87fe2ae71` — `check-wave1-u1-resolver-1795256292667-4036444.log`
- U3 pick `49dc60bdf1`: doc-only, `git diff` one line — no test command per plan
- `check wave2-u2-image-slots: 0` — 31 pass on `dd55f1b7ac` — `check-wave2-u2-image-slots-1795256379963-4124543.log`

## Criterion proofs (on committed head `dd55f1b7ac`)

| Criterion | Command | Result | Log |
|-----------|---------|--------|-----|
| 1+3 (families keyed by basename; PAGE_IN_TWO_FAMILIES names both file keys) | `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` | `end-c1c3-family-resolver: 0`, 19 pass | `check-end-c1c3-family-resolver-1795256391823-4138789.log` |
| 2 (each member gets its own template's slots) | `bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts` | `end-c2-image-slots: 0`, 31 pass | `check-end-c2-image-slots-1795256394278-4143036.log` |
| 4 (spine/reader-consistency/build-routes/client-voice/landing replays keep keys and verdicts) | `bun test --isolate` over the five brief-named files | `end-c4-replays: 0`, 245 pass; wall time 19.7s | `check-end-c4-replays-1795256416273-4150814.log` |

Green runs during plan.synthesis rehearsal (`verify-c1c3`, `verify-c2`, `verify-c4`, `verify-emdash-offroute`) are superseded by these on-head runs.

## Checks

- `akrogon verify` on head `dd55f1b7ac`: **green** — `verify leaf dd55f1b7aca3dad577cfc7b2b23a4e17269fbcf0: green` (receipt written by the command).
- `merge_checks` (`akrogon verify --attempt <id>`): merge turn only, not run here.

## Refresh record

- Start of pass: `origin/main` = `70dec25fc2` = `AKROGON_BASE`; leaf already on it — no rebase.
- After last unit: same — no rebase needed. Base and head unchanged by refresh.

## check.fix round 1 (2026-11-21)

B verdict `fix`: F1 repaired by B in `b92b4e18e1` (page-assembly and whole-build paths open `templates/<family-key>.json`); F2 handed to A.

- **F2 repair** — before `b92b4e18e1`, after `fd2ea3da95`: criterion-3 assertion corrected to `detail.endsWith('families service service-north')`; the old `toContain('service')` passed on a lone 'service-north' detail. Shown red on a deliberate break emitting only 'service-north' (`check fix-f2-red-break: 1`, `check-fix-f2-red-break-1795256948522-175480.log`), green after revert (`check fix-f2-green: 0`, 19 pass, `check-fix-f2-green-1795256952441-176655.log`). Own commit with `Test-Change:` trailer citing criterion 3.
- Proof after repair (head `fd2ea3da95`): criteria 1+3 rerun green on the changed test file above; criterion 2 green from `end-c2-image-slots` (no input change); criterion 4 green from B's `repair-b-c4-replays: 0` on `b92b4e18e1` (245 pass, `check-repair-b-c4-replays-1795256853811-159926.log`).
- `akrogon verify` on `fd2ea3da95`: **green**.

## Known limitations and unverified criteria

- None. All four done-criteria proven on head. EmDash type buckets are deliberately untouched (locked design, off-route); its green runs were recorded in plan.md's rehearsal and the additive `key` field does not affect `.templateType` reads.
- `compute-content-batch-assignments.md` Step 1 label "(template type name, …)" kept per locked design D7; B's dissent recorded unanswered in design.md — not reopened.
