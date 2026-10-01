# Brief U4: leaf tests

## 1. Goal

Implement plan D9 and D10. One new test file proves done-criteria 1 to 3 at the real registered extension plus discovery doc plus repo scan.

## 2. Numbered acceptance criteria

1. For workspaces `website` and `acme` crossed with clients `acme` and `globex-corp`, the test loads the real `journey-strategy-buildout` manifest via `readExtensionRegistry` and proves the producer `strategy_output_path` plus all five `strategy_path` contributions resolve to one concrete path per cell with no placeholder left. Expected per cell: `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client>/distilled/`.
2. Unresolved `[client_slug]`, `<client_slug>`, and `[workspace]` in a strategy path are rejected (throw or AMBIGUOUS/MISSING, never RESOLVED with literal).
3. Discovery section asserts all nine `<strategy_path>/` rows exist with Read, precedence plus `SOURCE.md` staleness text exists, and no `<business_data_path>/strategy/` row exists.
4. Scan section walks `.claude/` outside `.claude/hooks/tests/fixtures/` and outside its own file, and fails on any `.spec/shared/business/strategy` or `<business_data_path>/strategy/` hit. Literals are built from joined parts so the test does not self-match.
5. File runs under `bun run hooks:selftest` with no new fixture dir needed.

## 3. Read-first list

- `.claude/hooks/infrastructure/extension-registry.ts` (`readExtensionRegistry`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` (`draft`, `interpolatePattern`)
- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/hooks/tests/extension-verify-gates.test.ts` (registry read pattern)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `handoff-resolver.test.ts` draft call shape with `workspace`, `manifest`, `dependencyRegistry`, plus `check-satellite-live-replay.test.ts` header note for joinable marker parts.

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Paths owned: `.claude/hooks/tests/strategy-output-relocation.test.ts`, `.claude/hooks/checksums.json` (surgical entry for the new test file only).

Chunks that must land first: U1, U2, U3. This unit asserts their outputs.

Shared test resource: none. Uses the real registry plus real docs, no fixtures.

Needed calls:

```ts
readExtensionRegistry(repoRoot)
draft({ skillName, mode, workspace, clientSlug, manifest, dependencyRegistry, blueprintPhases: [], ... })
```

Matrix: `[website, acme] x [acme, globex-corp]`. Resolve each of the six templates with the U1 mechanism and assert equality plus concreteness (no `[`, `]`, `<`, `>` in strategy values).

Surgical checksum: add only the new test file entry via exported `generateChecksum`. No full regen.

## 5. Do-not, reasons and exceptions

- Do not edit resolver, extension, skill, or discovery files; those landed in U1-U3. Reason: this unit only asserts. Exception: revised brief from A.
- Do not write literal old paths in the test body; build them from parts. Reason: the scan must not self-match (2026-09-27 lesson). Exception: none.
- Do not add fixture dirs under `.claude/`; the scan excludes only `tests/fixtures/` and the test must not widen exclusions. Reason: criterion 3 scope. Exception: none.
- Do not weaken criteria or skip a matrix cell. Reason: brief requires two by two. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.

Restated: test file plus its checksum only, no literals, no fixtures, full matrix, mismatch goes back to A.

## 6. Ordered steps

1. Read the U1 resolver behavior plus U2 manifest plus U3 guide from the landed lane (AC1-AC4).
2. Write the 2x2 registry plus draft agreement tests first and watch them fail before the fix is present if run at base, green on the landed lane (AC1).
3. Add unresolved rejection cases for the three placeholder forms (AC2).
4. Add discovery content assertions for nine rows plus precedence plus staleness plus absence (AC3).
5. Add the `.claude/` scan with joined literals and exclusions (AC4).
6. Run the Commands section plus the single-file selftest invocation for evidence (AC5).

Advisory size: about 2 files and under 10 turns.

## 7. Commands

```bash
AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root. This is the only suite command for this unit. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold and the Commands section passes, plus a pasted single-file run of the new test.

Report links each done-criterion to its test name and evidence path. No end-to-end artifact needed; no browser or runtime behavior is under test.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair round 1 addendum (2026-10-01)

Extended by `brief-5.md` for review-B F1 and F2. Two committed regressions are added (existing-plus-overlay client agreement; concrete overlay without `client_slug`). All prior criteria stand unchanged.
