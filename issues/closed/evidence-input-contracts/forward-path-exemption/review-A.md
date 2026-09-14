# Review A: forward-path-exemption

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: 8953dc757 (worktree `issues/worktrees/forward-path-exemption`)
Diff: 2 files, +78/-4 — `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected. No AREA.md files in diff.

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 273 pass, 0 fail.
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio outputs_written shapes, unrelated).
- `bun run hooks:typecheck` — exit 0.
- `bun run hooks:selftest` — 1334 pass, 0 fail across 91 files.

## Findings against plan/brief

- D1 confirmed: `resolveInPhaseInputProvenance` now requires `candidate.shape === 'file'` before `outputPathSatisfiesDeclaredPath` (validate-handoff-schema.ts:359). File shape is exact normalized equality inside the helper; directory-descendant exemption removed. Producer-precondition exclusion unchanged (D3).
- D2 confirmed: `validateManifestInput` uses `normalizeRepoRelativePath(value) === normalizeRepoRelativePath(deliverableDir)` (:871). `normalizeRepoRelativePath` strips leading/trailing slashes over `normalizePath` (trim, unquote, backslash→slash), so `/.spec/x/`, `.spec/x/`, `.spec/x` compare equal. Descendants no longer exempt.
- D4/D5 confirmed: `validateForwardPathInput`, `absentByDecision`, `consideredOutputs`, `validateSubroutineOutputParity` (:298 still uses the directory check for output coverage), registry helpers, and `pretool-skill.ts` untouched. `shared-promotion.ts:76` is a separate unrelated caller, unchanged.
- Contract match: `handoff-schema.md:178` requires an exact earlier file-shaped producer; code now enforces exactly that plus the plan-mandated `deliverable_dir` equality exemption (brief criterion 6, needed by the shipped seo-analysis route).
- Tests: inverted directory-provenance test asserts no provenance key plus existence error (criterion 2). New tests cover criteria 1 (consumer-only route, `provenance-forward` dir confirmed absent), 3 (later producer), 4 (sibling), 5 (exact earlier file), 6 (trailing-slash and leading-slash spellings). Real fixture files on disk; no mocks of the unit under test.
- Criterion 7: `blueprint-output-declarations` suite and seo-analysis honest-dispatch test pass unchanged; `spider-findings-ingest` declares exact file `[deliverable_dir]/findings.json` before `spider-findings-triage` consumes it — verified in the subroutine frontmatter.
- Criterion 8: leaf report states no shipped-flow fixtures needed correction, with justification; consistent with the green suite.
- Report criteria: leaf-log.md lists changed files, commands with results, and the intended open limitation. No material gaps.

## Nits

- N1: New tests for criteria 3, 4, 5 overlap existing tests (`later producer does not satisfy an earlier consumer`, `different earlier file output`, `strictly earlier file output satisfies`). The brief explicitly ordered the six cases, so the duplication is per-spec; the added `resolveInPhaseInputKeys` assertions do add provenance-level coverage.

## Verdict

ready — all acceptance criteria verified with fresh command output; no defects found.

## Merge evidence (slot A)

Rebased `forward-path-exemption` onto `origin/main` `91658fd33` cleanly; head `b170f9088`. Post-rebase checks in worktree:

- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (same pre-existing warnings).
- `test_changed` with `AKROGON_BASE=91658fd3349c1e437378e48bdff2c2d041711d61` — parity 13 pass + contracts ok.
- `bun run hooks:selftest` — 1334 pass, 0 fail across 91 files.
