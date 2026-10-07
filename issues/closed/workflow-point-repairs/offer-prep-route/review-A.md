# review-A: offer-prep-route (check.review, initial)

Base: `e715b9961b4aeefc8082370757541afa453219b7`
Reviewed head: `bdc0fcea29feadf50fddb35802161391de09b5b6`

## Verification evidence

- `git diff e715b9961...HEAD` — 12 files, +482/−48; reviewed in full.
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 299 pass / 0 fail (isolated run).
- `bun test ./.claude/hooks/tests/inject-context.test.ts` — 38/0; `check-offer-reservation-proof.test.ts` — 4/0; `check-context-acceptance.test.ts` — 11/0.
- `bun run hooks:parity` — 17/0; `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings).
- `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` — 4/4 fixtures.
- Live proof run 2: `PROOF: pass`, consumer revision `bdc0fcea2`, model `claude-sonnet-5-5`, session `123d840a`, offers.yaml written via `reserve-offer.ts`, `forms_source_ref` repo-relative. Run 1 `PROOF: fail` exposed and drove `bdc0fcea2`.
- Checksums verified by hand: sha256 of all three touched hook files matches `.claude/hooks/checksums.json`.
- AREA walk: `.claude/{hooks,skills,workflow}/AREA.md` name no path touched by this diff; all paths they name exist. No dead pointers from this change.
- Docs grep: no page under `docs/` or `.claude/docs/` documents the old 8-entry `data-extraction-prep` list or the removed `slug`/`no-slug` early-exit, so no stale claim survives except F1 below.
- Test-Change trailers on `018859c2a`, `cfc216ec3`, `e4315dccf`... (worker commits carry them where test files were touched) cite the route split as source — consistent with `src/test-files.ts` rule.

## Findings

### Fix

**F1 — `offer-reservation.md` command block shows unresolved repo-relative placeholders for the two fs-scanned flags.**
Source: the offer-bound run's executor reads the subroutine and invokes the shown bash literally (the proof's first live run already demonstrated an executor resolves `/.spec/...` inconsistently — it resolved `--intake` to an absolute path and failed `forms-source-ref-mismatch`). `reserve-offer.ts` `join`s `workspaceRoot`/`projectRoot` verbatim (no repo-root resolution), so a literal `/.spec/workspaces/<workspace>` writes `offers.yaml` to filesystem root `/` — permission failure or a file outside the project — and a literal `/.temp/proof-projects/...` `--project-root` is fs-scanned at the wrong path. The bullets below the block say "resolved" but the executable line contradicts them; the proof passed only because its scratch-skill prompt carries an extra instruction the real `offer-data-extraction-prep` route does not inject.
Consequence today: criterion 2's valid offer run fails or writes `offers.yaml` outside the project for an executor that follows the command block as written.
Repair: make the command block unambiguous — either resolve `--workspace-root` and `--project-root` to absolute paths in the shown invocation, or state in the block that both must be absolute paths under the repository root, matching the "resolve the script path, --workspace-root, --project-root" wording now in `run-offer-reservation-proof.ts`.

### Nits

**N1 — No validator test for `offer_slug: ''` on the plain route.** The `trim() !== ''` guard was added specifically for this state but has no pinned case; empty-string regressions would slip. Promotion evidence: a change dropping the guard turns a bound-empty-string handoff back into a refusal.

**N2 — `ownership-record.md` row keeps "development-data-extraction-prep" as the phase name.** Correct — the owner is the blueprint phase, which keeps its name while its route changed — but reads stale next to the new route name. Cosmetic only; a reader confusing phase names with routes would promote it.

**N3 — Proof prompt duplicates path-resolution policy the subroutine should own** (same root cause as F1, recorded separately so the Nit survives if F1 is repaired elsewhere). The scratch skill's "resolve …, pass --intake verbatim" sentence exists to compensate; after F1 the sentence remains harmless belt-and-suspenders.

## Operator actions

None.

## Verdict

`fix` — one defect (F1) with a realistic source and a criterion consequence.
