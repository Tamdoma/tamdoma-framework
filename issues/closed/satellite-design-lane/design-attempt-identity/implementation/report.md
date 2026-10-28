# Report: design-attempt-identity

Serial-solo run (plan wave held one unit). A implemented U1 directly; no workers, no sub-briefs.

## Changes

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (commit `8d960a461`):
  - `siteHandoff` id → `homepage-design-<net>-<site>-c<cycle>-r<revision>` from the unit's spec cycle/revision (D1).
  - `planHandoff(generation)` → `homepage-design-<net>-plan-<generation>`; `generation` read from `00-network/homepage-design-specs/network-plan.yaml` (absent/non-number → 1), then raised until the candidate `.spec/…/design-logs/<id>.md` holds no DONE log (D2, `planGeneration` + `planLogPathRel`).
  - `logIsDone`: DONE evidence under the same frontmatter rule pretool's log-collision reads (`result ∈ {done, partial}` or `status ∈ {success, partial}`), resolved via `resolveRepoPathField` so `.spec/` paths honor `TAMDOMA_TEST_SPEC_ROOT` (D3).
  - `network-plan.yaml` spec now carries `generation`.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (commits `5c743c5c6`, `f21a270c5`): attempt-identity tests + pretool admission fixture (stub skill, blueprint copy, seated state, copied rule schemas), per plan D6.

`pretool-skill.ts` untouched; no consumer parses id formats (plan D5 confirmed by grep).

## Proof results

| Criterion | Command | Head | Result |
|---|---|---|---|
| C1–C4 | `akrogon run-check --name c1-attempt-identity -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | 8d960a461 | green, 14 pass / 0 fail — `check c1-attempt-identity: 0 …/check-c1-attempt-identity-1793131278754-831749.log` |
| C5 | `akrogon run-check --name c5-log-collision -- bun test ./.claude/hooks/tests/pretool-skill.test.ts` | 8d960a461 | green, 47 pass / 0 fail — `check c5-log-collision: 0 …/check-c5-log-collision-1793131297993-834801.log` |
| checks | `akrogon verify` (cheap) | 8d960a461 | green — `verify cheap: 0 …/check-cheap-1793131323069-837739.log`, `verify leaf …: green` |

C1 observes the bound sequence end-to-end on one fixture: DONE `plan-1` + `plan-2` logs + legacy DONE `-site-1-1`/`-site-2-1` logs → plan handoff `…-plan-3` (`generation: 3`), outstanding rerun byte-identical, real `pretool-skill.ts` exits 0 on the plan handoff and both `-c1-r1` site handoffs. C2/C3 ride the same fixture's rerun assertions. C4 asserts the legacy `-site-1-1` spelling is never re-emitted and create/redesign/repair ids are pairwise distinct.

Implementation-era finding and fix: `readJsonIf` on `network-plan.yaml` crashed (YAML, not JSON) on the rerun — replaced with `yaml.load` (`SyntaxError: Unexpected identifier "unit"` seen in run `c1-attempt-identity`, fixed in the same commit).

## Red evidence (planning, at base 4d6c1ff7f)

- New tests red at base: plan-1 emitted against DONE plan-1 log; `-site-1-1` emitted for a legacy-to-package create (`check-c1-attempt-identity-1793131034849-666273.log`).
- Violation cases shown red, edits discarded: always-reraise plan generation → rerun id `plan-99` (`check-c2-outstanding-reraise-1793131002019-644503.log`); fixed `-c1-r1` site id → set collapsed to one id (`check-c4-reused-site-id-1793131024655-651260.log`).

## Refresh and heads

- Base (AKROGON_BASE): `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Fetch + `git rebase origin/main`: already up to date; no moves.
- Committed head: `8d960a461` (test commits `5c743c5c6`, `f21a270c5`; product `8d960a461`).

## Known limitations

- A `network-plan.yaml` with `generation` lost while its DONE logs persist restarts numbering at 1 only until the first DONE path; the `while` raise then counts past every recorded DONE generation (same fixture seeds).
- directions-revalidation owns invalid-directions admission into the plan branch; this leaf's counter composes into that branch unchanged.
- No unverified criteria; `merge_checks` deferred to merge per protocol.
