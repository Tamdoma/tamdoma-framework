# Review A — selection-active-set (check.review, initial)

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `5706d077f` (branch `selection-active-set`, worktree `issues/worktrees/selection-active-set`)
Scope: full initial diff (93 files), judged against plan.md D1–D12 + implementation notes, design.md S1–S6, brief done-criteria, implementation/report.md.

## Verification evidence (run on reviewed head)

- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (2 pre-existing warnings, unrelated skill).
- `bun run hooks:typecheck` — clean.
- `bun run hooks:selftest` — 2224 pass, 0 fail / 148 files (includes `selection-fields.test.ts`, `selection-import.test.ts`, handoff-resolver selection cases, replay clearing test). ~113 s.
- `verify-variant-plan.ts --self-test` — 18/18 incl. `pass-count-1`, `pass-count-12`, `fail-count-0`.
- `verify-fixtures.test.ts` (mockup-paragraph-coverage) — 30/30 incl. `active-set/variant-100`, `selected-only`, `selected-missing`, `declared-missing-stray`.
- `verify-connector-fixtures.ts` — 59/59 incl. all selection publish/freshness cases.
- `check-review-summary.ts --self-test` — all pass incl. single-variant `not_applicable` accepted/rejected.
- `review-variants.mjs --self-test` — hangs >60 s; reproduced identically on `8a1b50816^` (pre-U1) → pre-existing environment behavior, not this diff. Recorded in report.md.

## Doc/behavior surface checked

- `local-business-website.md` Phase 4b-r documents the selection machine (select/import CLIs, single writer, free N, active-set reads, re-entry clearing); `chosen_variant_path` retargeted to `selected_artifact_path`.
- `INDEX.md` (mockup-paragraph-coverage) step 7 documents active-set pairing, `missing` halts, `assignments_path`/`state_path` overrides.
- `skill-dependencies.yaml` `chosen_variant_path` note matches resolver ordering (explicit → selection record → glob).
- `dev-lens-connector` SKILL.md + `publish.md` state "staged set = active set", matching `intendedHtmlFiles`/`galleryVariantFiles` behavior (nested imported paths included — verified via lane fix).
- `variant-assembler.md` Step 2 reads the active set, `missing: true` fails by name.
- `state-workspace.schema.yaml` + template carry the three fields; `hook-state-checkpoint.ts` clears them on re-entry (replay test proves it).
- `validate-selection-fields.ts` wired before `validateOrchestratorWork` in `index.ts` (orchestrator-path allowance cannot bypass it); pretool fork block on `select-mockup.ts` present.
- `resolveChosenVariant` ordering: explicit value → `selected_artifact_path` → glob candidates. Plan ordering honored.
- `pairMockups` regex widened to `variant-\d+-` — fixes `variant-100` failure present at base (fixture `active-set/variant-100` proves it).
- `check-review-evidence.ts` re-hashes staged selected artifact vs `selected_artifact_hash` and deps vs summary `files[]`; accepts non-`variant-*` staged HTML when a selection exists.
- AREA.md files in diff: none.

## Findings

### Nits

- **N1 — `select` accepts non-HTML in-dir files.** `runSelect` admits any existing file under the variants dir (e.g. `_variant-assignments.yaml`, a `.md` brief) as the selected artifact; publish would then stage a non-HTML "artifact". Reproduction requires the operator naming a non-design file; no current flow reaches it (the orchestrator relays a real artifact path). Deferred: no realistic source today. Promotes to Fix if a caller path selects non-HTML or a publish breaks on one.
- **N2 — fork-block regex over-matches.** `/select-mockup\.ts/` in `pretool-bash-astro-init.ts` refuses any forked command containing the string, including read-only invocations (`cat`, `echo`). Deliberately conservative; no worker flow is known to need the name in Bash. Promotes if a real worker is blocked on a legitimate command.
- **N3 — orphan `imported/<slug>-<hash8>/` on admit failure.** `stageImport` renames into `imported/` before `admitSelected`; a state-write failure leaves the snapshot dir. Harmless (a later run reuses or overwrites it; readers only see `variants[]`/selection) and the window is narrow. Promotes if an orphan is observed blocking a rerun.
- **N4 — coverage name gate on operator artifacts.** `pairMockups` halts `PAIRING_UNMATCHED_FILE` for a selected artifact not matching `variant-\d+-*.html`. The blueprint orders coverage before selection, so no live path hits this; a post-selection coverage re-run on an operator-named pick would halt. Defensible boundary; promote only if a real flow re-runs coverage after an operator selection.

## Verdict

**nits** — every done-criterion has passing evidence, all `checks` commands pass on the reviewed head, and no finding carries a realistic source with a consequence today.
