# Review B: republish-route

Base: `3f9dc807d0169a5d8935e3ebb640a45f71e66833` (state-authority merge)
Reviewed head: `e76645a78` — `feat(republish-route): operator-gated live->built republish, deployer wiring, force-reset allowlist reconciliation`

## Verification evidence

- `bun run hooks:selftest`: 1343 pass / 0 fail (includes new `republish.test.ts` 5 tests, `site-state.test.ts` flip, `force-reset.test.ts` new refusal case).
- `bun run hooks:parity`: 13/13. `bun run contracts:verify`: ok (pre-existing backlink warnings). `bun run hooks:typecheck`: clean.
- `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`: 26/26, including the rewritten "default stage 1 deployer entrypoint" case asserting `CONNECTOR_FAILED` + `context.entrypoint` ending `run-per-site.ts` + `stage_1_running`.
- Base check: `run-fixtures.ts` at `3f9dc807d` already referenced `cf-workers-delete-mock.ts`, which was absent from base — pre-existing suite breakage; the restored file is byte-identical to `14d7dcedd` (client-link-scope). Legitimate repair, not scope creep.
- `hooks:verify-libraries` exits 1 on a pre-existing `write-content` failure (worker reports it reproduces on baseline); the regenerated coverage file is correct — `admin-satellite-republish` row present, `dev-build-astro` row change is a regeneration artifact.
- `deploy-core.ts` has no CLI dispatch (exits 0 silently); `run-per-site.ts` is the real entrypoint and halts `INVALID_HANDOFF` on the link-removal handoff — the D6 correction is right and plan.md was updated.
- `republish.ts`: explicit `live` check before `writeSiteState` (correct — self-write no-op would otherwise accept `built`), `MISSING_CONFIRM` gate, `event_type: 'republish'` entry, `site_id` pattern-conforming fixture. Deploy `PhaseLogEntry` type already declares `event_type?: string` (contracts.ts :74), so the passthrough is type-consistent.
- `canForceResetSiteState('live')` stays false: `live` has no `building` edge. Allowlist drop of `per-site-domain-purchase`/`per-site-deploy` matches the plan's mechanism (reset archives `08-audit`, which the deploy lane requires).
- No `AREA.md` files in the diff; no `issues/` files on the branch.

## Findings

- **B-F1 (Fix)** — `docs/reference-index.md` :5 now reads "71 skills". Actual count: `ls .claude/skills/*/SKILL.md | grep -v '/_'` → 79. The base count (70) was already stale; the edit propagated a still-wrong number. The plan's D7 required updating this line precisely to avoid a stale claim, so shipping a new wrong count fails the criterion's intent. Correct value: 79.

## Nits

- None beyond B-F1.

## Verdict

`fix` — one doc-line defect (B-F1); everything else verified green.
