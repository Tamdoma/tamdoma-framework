# Design: launch-doc-rules

## Binding decisions, verbatim

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: both changes delete; no new check. Outdated expectations are changed with the decision as their reason.

## Leaf architecture

- Owned: `dev-build-emdash/scripts/launch-core.ts` (preflight logo block and import only), `dev-build-emdash/test/launch-preflight.test.ts`, `dev-build-emdash/test/launch-sequence.test.ts` (the go-live-ready doc case only).
- Consumers: `scripts/lib/convert-fit.ts` `collectConvertFitFindings` (unchanged; already checks `logo.src` under `/images/brand` and `favicon.svg|png`); `write-profile.ts` agrees with convert-fit.
- Excluded: other launch-core changes (gate-token-proof owns the prove and recovery parts; fleet-app-root moves the `.env` reader). File overlap, not a dependency.
