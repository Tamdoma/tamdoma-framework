# Implementation report: media-identity

Base: `96edc7a12` (origin/main after refresh; pre-refresh base was `916a0e59b`, identical diff).
Head: `350fc0ccc` — test commit `d63be08eb`, U1 `bb491cc4e`, U2 `350fc0ccc`.
Mode: delegated, one wave of two workers (disjoint owned paths, no shared test resource); worker worktrees removed.

## Refresh

`git fetch origin` + `git rebase origin/main` before the first unit: prior head `8e9fd26bd` → `d63be08eb` (test commit replayed), prior base `916a0e59b` → new base `96edc7a12`. No conflicts.

## Changed files and reasons

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` (U1, worker commit `62ce68a` → lane `bb491cc4e`): `if (bytes === null) continue;` in the reviewed CUSTOM-fill branch became `throw new Error('SITE_MEDIA_DERIVATIVE_MISSING:' + page + ':' + sectionId + ':' + decl.slot + ':' + decl.fill)` — criterion 3's named failure with page, section, slot and source path.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` (U2, worker commit `61bfcab` → lane `350fc0ccc`): `containedIdentity` resolves a reviewed `source_identity` to the provenance-bound `delivered_path` via (a) verbatim, (b) spec-root-relative under `bundleRoot`, (c) project-root-relative under `bundleRoot`; `reviewedAssigned` holds contained identities inside the `bundleRoot` block (closure); lookup uses the contained identity while failures keep the verbatim name; the verbatim identity is aliased `{ ...planned, identity: assigned.source_identity }` so `map.entries` and `rewriteDataFiles` resolve it to the shared destination (dedupe/rewrite).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`: `entries` key bullet names the verbatim reviewed `media_path` key form (plan D5).
- `.claude/hooks/tests/site-media-publisher.test.ts` and `.claude/hooks/tests/image-slot-assignment.test.ts`: planned criterion tests committed red-first in `d63be08eb` (plan.synthesis).

## Commands run (all through akrogon run-check)

- `check u1-red: 1 …/check-u1-red-*.log` — worker baseline, silent drop confirmed.
- `check u1-green: 0 …/check-u1-green-1792269878487-4158992.log` — 23 pass / 0 fail on `image-slot-assignment.test.ts` in the u1 worktree.
- `check u2-red: 1 …/check-u2-red-*.log` — worker baseline, 3 fails at the verbatim lookup.
- `check u2-green: 0 …/check-u2-green-1792269921583-4181898.log` — 29 pass / 0 fail on `site-media-publisher.test.ts` in the u2 worktree.
- Lane-head criterion proofs:
  - C1: `check c1-good-case: 0 …/check-c1-good-case-1792269951411-8289.log` — real producer output keeps the bundle file in closure, publishes `/media/photos/home/hero.webp`, rewrites data.
  - C2: `check c2-named-failures: 0 …/check-c2-named-failures-1792269954189-9195.log` — outside-bundle and recorded-hash cases fail by name; two shared-basename paths each publish exact bytes.
  - C3: `check c3-missing-bytes: 0 …/check-c3-missing-bytes-1792269954384-9293.log` — `SITE_MEDIA_DERIVATIVE_MISSING:gone:comp-hero:hero:/.spec/…gone.jpg`.
  - C4: `check c4-guard: 0 …/check-c4-guard-1792269955275-9487.log` — full `image-slot-assignment.test.ts`, 23 pass; template/unfilled guard holds.
  - Regression: `check publisher-file: 0 …/check-publisher-file-1792269960291-10683.log` — 29 pass / 0 fail.
- `akrogon verify` → `verify cheap: 0 …/check-cheap-1792269991967-12764.log`; `verify leaf 350fc0ccc: green`.

## Proof records

| Criterion | Command | Commit | Result |
|-----------|---------|--------|--------|
| C1 | `bun test --test-name-pattern 'keeps its bundle file in closure' ./.claude/hooks/tests/site-media-publisher.test.ts` | `350fc0ccc` | pass |
| C2 | `bun test --test-name-pattern 'repo-relative' ./.claude/hooks/tests/site-media-publisher.test.ts` | `350fc0ccc` | pass (2) |
| C3 | `bun test --test-name-pattern 'missing bytes' ./.claude/hooks/tests/image-slot-assignment.test.ts` | `350fc0ccc` | pass |
| C4 | `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` | `350fc0ccc` | pass (23) |
| cheap (checks) | configured `checks.cheap` via `akrogon verify` | `350fc0ccc` | exit 0 |

All commands seconds-scale; none slow, no wall-time table needed.

## Known limitations

- A repo-relative path landing on a staged-but-unprovenanced bundle file still fails `SITE_MEDIA_DERIVATIVE_MISSING` by name — intended: provenance stays the only membership authority (design rule 4).
- Existing manifests written with `delivered_path`-form identities keep working unchanged (`source_identity === delivered_path` → alias no-op).

## Unverified criteria

None.
