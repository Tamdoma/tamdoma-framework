# Repair brief — F7: the variety unit completes through the outcome evaluator (check.fix)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-f7`
Owns: `.claude/skills/_shared/scripts/unit-outcomes.ts`, `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`.

## 1. Goal

Review-B F7: `unit-outcomes.ts` classifies every `test-rendered-satellite-batch` unit as `rendered-review`, which requires a `SiteReview` artifact — a valid `VarietyFindings` is rejected, so `homepage-variety` stays `unresolved` forever. Also the request manifest's `spec_path` must be the repo-rooted path the emitted handoff carries (unit-outcomes fingerprints `spec_path` under the repo root; `08-review/variety-spec.json` resolves to nothing on read-back, voiding a recorded completion).

## 2. Numbered acceptance criteria

- C1. A `test-rendered-satellite-batch` unit with `unit_type === 'homepage-variety'` gets a new kind `'rendered-variety'` (add it to `UnitKind`); site units keep `'rendered-review'`.
- C2. `domainCheck` for `'rendered-variety'`: artifact exists, parses via `parseVarietyFindings` (from `_shared/libraries/satellite-review-records` — `_shared/scripts` may import `_shared/libraries`), and every `findings.capture_manifest_hashes[site]` equals the current sha256 of `<network_root>/<site>/08-review/capture/manifest.json` (network_root = `dirname(dirname(dirname(resolveDeclaredPath(artifactPath))))`, mirroring `parseReviewArtifact`).
- C3. `inputRevisionFor`/`revisionsMatch` bind variety completion to live capture bytes: give the `rendered` parameter's `peerHashes` a live `Record<site, liveSha256>` for variety (ownHash can be null — the bindings live in peer_hashes). A changed peer capture manifest must void `record.current` (`record.current === false` → `unfinishedUnits` re-lists the unit) and make a re-evaluated attempt `unresolved` via C2's hash mismatch.
- C4. `prepare-rendered-review.ts`: `varietyUnit`'s `spec_path` becomes `seo/satellite-network/<networkId>/08-review/variety-spec.json` (the same `${manifestRel}/…` form `unitFor` emits for sites). `varietyEmitUnit` and the `unit_type === 'homepage-variety'` emit branch can then collapse to returning the unit — keep whichever minimal edit produces emit === request.
- C5. `artifactPath`/`domainCheck`'s rendered-review-null-artifact guard: `'rendered-variety'` also requires its artifact path non-null (join the existing kind list at line ~315).

Planned tests (already in the lane diff; `variety-prep completes its variety unit and invalidates changed peer captures` and `variety-prep emits the homepage-variety unit…` are red on your worktree):

- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "variety-prep"` — all six prep cases green.
- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "prep "` — pre-existing prep regression cases green.
- Any existing unit-outcomes/batch-lane suite: check `.claude/hooks/tests/batch-scripts.test.ts`, `batch-lane-*.test.ts` — run `bun test .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts .claude/hooks/tests/batch-lane-rewrite.test.ts .claude/hooks/tests/batch-size-fit.test.ts` and keep them green.

## 3. Read-first list

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `UnitKind` (line 18), `kindFor` (285), `parseReviewArtifact`/`ParsedReview` (240–266), `domainCheck` (303–326), `inputRevisionFor` (273–283), the `kind === 'rendered-review'` artifactPath branch (~445), `revisionsMatch` (585–601).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `varietyUnit`/`varietyEmitUnit` (~315–340), the emit map (~558–575), `manifestRel` (~440).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `parseVarietyArtifact(artifactPath)`: `{ findings: VarietyFindings | null; liveHashes: Record<string, string | null> }` — parse via `parseVarietyFindings`; for each `findings.sites` member read `<root>/<site>/08-review/capture/manifest.json` bytes → sha256 (live; null when missing).
- `domainCheck` `'rendered-variety'`: `findings !== null` and every `findings.capture_manifest_hashes[s] === liveHashes[s]`.
- `inputRevisionFor`/`revisionsMatch`: mirror the `ParsedReview` plumbing — give `parseVarietyArtifact`'s result `{ ownHash: null, peerHashes: liveHashes }`-equivalent so `input_revision` records live manifest hashes; `revisionsMatch` re-parses for kind `'rendered-variety'` the same way it re-parses `'rendered-review'`.
- `evaluateUnits` line ~445: `kind === 'rendered-review'` → include `'rendered-variety'` in the `reviewArtifactPath` branch (its unit `path` already ends `.json`).

## 5. Do-not, reasons and exceptions

- Do not add a path fallback for the old outdir-relative spec_path — B's handoff says correct the contract at its source.
- Do not give the variety kind a `p2`/`compared_with` requirement — variety binds through `capture_manifest_hashes`, not SiteReview fields.
- Do not write or edit tests; do not touch `verify-rendered-review.ts` (sibling repair). Conflicts return a mismatch.

## 6. Ordered steps

1. `UnitKind` + `kindFor` (C1).
2. `parseVarietyArtifact` + `domainCheck` branch (C2, C5).
3. `inputRevisionFor`/`revisionsMatch`/`evaluateUnits` wiring (C3).
4. `prepare-rendered-review.ts` spec_path correction (C4).
5. Run all commands (§7).

Advisory: 2 files, under ~18 turns.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`:

- `--name f7-prep`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "variety-prep"`
- `--name f7-prep-regress`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "prep "`
- `--name f7-outcomes`: `bun test .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts .claude/hooks/tests/batch-lane-rewrite.test.ts .claude/hooks/tests/batch-size-fit.test.ts`

## 8. Done-when, evidence and report

All commands green; the completion/invalidation case passes end-to-end.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
