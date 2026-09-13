# Review A — manifest-lint

Base: e84cb611378bd537cb5c07c7fe352b8f66e02c21
Reviewed head: 29716fb37ede9e3f4b0d3f347a3ccc5384e49b30 (single commit, clean worktree)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Scope reviewed

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — three allowlist sets, `_shared` subroutine walk, helpers (`collectInputEntries`, `objectInputDefects`, `requiredOptionalConflicts`, `runnerKeyReadsFromSource`, `runnerInputKeyReads`, `discoverScriptFiles`, `runnerOwningSkills`, `runnerUndeclaredKeys`, `scanManifestLintDefects`, `scanRunnerKeyDefects`), three fixture tests + three live-scan tests.
- Four manifest retypes `object` → `path` (arch-create-analytics-config SKILL.md + analyze-requirements, _shared unit-spec-generation, write-content extract-unit-specs). Key names unchanged, descriptions say "path to" — matches D6.
- `checksums.json` regenerated; parity fixture gains `verified_inputs: []`.
- No AREA.md files in the diff — area check not applicable.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 254 pass, 0 fail.
- `AKROGON_BASE=e84cb611378bd537cb5c07c7fe352b8f66e02c21 bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run hooks:typecheck` — clean.
- `bun run hooks:selftest` — 1461 pass, 0 fail (done-criterion 3).
- Seed parity: `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` = 74 entries, exact match to `(skill-optional)` entries in `seed-a71.txt`; `KNOWN_RUNNER_KEY_DEFECTS` = 104 entries, exact match to `seed-runner-keys.txt`. Verified by script diff, not eyeball.
- Extraction spot-check: ran `RUNNER_KEY_PATTERNS` against `teardown-core.ts`; all 12 allowlisted keys extracted (receiver `value.inputs` destructured to `inputs` still matches via `value.inputs.X` reads elsewhere in file).
- `_shared` lib ownership: only `test-verify` markdown references image-slot-coverage / mockup-paragraph-coverage — matches seed owner.
- Rule 2 fixture correctly excludes variant-required and undeclared keys; `_shared` exempted from rule 2 per D4.
- Exclusions respected: no validator edits, no new test file, no debt fixes, no key renames, no `desired_state` retype.

## Findings

### Nits

- **N1 — stale checksum entry.** `checksums.json` lists `tests/harness/_scratch-manifest-lint.ts` (hash 34b0d91f…); the file does not exist in the tree. A scratch file was present when checksums were generated, then deleted before commit. Nothing consumes `hooks/checksums.json` at runtime (verified: only `checksum-utils.ts` reads a `.spec` registry; `validate-spec-path.ts` only pattern-matches the name), so no functional impact. Regenerating `checksums.json` drops the entry.

## Verdict

`nits` — all three rules enforced with negative fixtures and live-tree assertions (criterion 1), four manifests carry `type: path` (criterion 2), selftest exits 0 (criterion 3). N1 is cosmetic; the next regeneration clears it.

---

## Re-check after check.fix (round 1)

Repair head: cec4d42cbaf2f7661e2a03ca0e7cd36146c557bf (parent 29716fb37, the prior reviewed head). Repair diff only: test file + regenerated checksums.

### What the repair changed

- `collectInputEntries` now scans `variants[].optional` (new `variants.optional` section label); `requiredOptionalConflicts` treats it as optional-only on the skill side and ignores it on the subroutine side. `objectInputDefects` inherits the coverage — `type: object` in `variants[].optional` is now flagged.
- `KNOWN_OBJECT_INPUT_DEFECTS` gains `dev-lens-connector:gallery_presentation` — verified live: SKILL.md variant `connectors/publish` declares it `type: object` under `optional`.
- Object-rule fixture extended with a `variants[].optional` case (`hints`).
- `checksums.json` regenerated: the stale `_scratch-manifest-lint.ts` entry (N1) is gone; test-file hash updated.

### Verification

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 254 pass, 0 fail.
- `bun run hooks:selftest` — 1461 pass, 0 fail.
- `AKROGON_BASE=e84cb611378bd537cb5c07c7fe352b8f66e02c21 bun run hooks:parity` — 36 pass. `bun run contracts:verify` — ok.
- `bun run hooks:typecheck` — clean. Note: `ManifestVariant` declares only `required`; `variant.optional` is an undeclared field the live data carries. Test files are excluded from `tsconfig.hooks.json`, so no type error surfaces — pre-existing type-model gap, not introduced by the repair.

### Earlier findings

- N1 resolved by the regenerated checksums.

### New findings

- **N2 (nit)** — `variants[].optional` is absent from `ManifestVariant` in `types/contracts.ts` while live manifests use it. The lint handles it correctly at runtime; the type just doesn't model it. Out of scope for this leaf (validator types are do-not-edit), recorded for future debt.

### Re-check verdict

`ready` — the repair closes the `variants[].optional` scan gap with a matching fixture case and verified allowlist entry; no defect introduced by the repair.

---

## Merge attempt — red checks after rebase

Rebase target: `origin/main` @ b0f134fd6eeee92c99145abf705c84e045d8ab47 (feat(portal-activation)). Rebase conflicts resolved: `checksums.json` (--theirs, then regenerated post-rebase per lesson), `learnings/LESSONS.md` same-line index conflict — kept both true entries.

Checks after rebase (AKROGON_BASE=b0f134fd6eeee92c99145abf705c84e045d8ab47):
- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok.
- `bun run hooks:selftest` — 1520 pass, 1 fail.

Failing check output:

```
(fail) input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads
error: New runner input reads undeclared by the owning skill manifest:
.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:phase_handoff_path
.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:pages
.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:composition_maps_path
.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:dist_path
.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:output_path
.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:project_path
```

Diagnosis: integration drift, not a leaf defect. Upstream commits 953d23940/c9b5275f2 (render-census-and-meta) added `_shared/libraries/render-paragraph-coverage` and extended `mockup-paragraph-coverage` after this leaf's base. Owners per prose references: render-paragraph-coverage → test-verify; mockup-paragraph-coverage → design-create-mockup + test-verify. The lint works as designed — the new debt needs cataloguing in `KNOWN_RUNNER_KEY_DEFECTS` (or a revised-brief scope call if the keys are producer-handoff reads).

---

## Re-check after check.fix (round 2)

Repair head: eeae489c09b0e6716c08e43f30aa308b464fc6aa (parent 276be6ad0, the post-rebase checksum commit). Repair diff only: 6 new `KNOWN_RUNNER_KEY_DEFECTS` entries + checksum regen.

### What the repair changed

- Allowlist gains exactly the 6 keys the failing test reported: `mockup-paragraph-coverage/coverage-core.ts:pages,phase_handoff_path` and `render-paragraph-coverage/handoff.ts:composition_maps_path,dist_path,output_path,project_path`.
- Verified live: `coverage-core.ts` reads `testVerifyHandoff.inputs.phase_handoff_path` and `producerHandoff.inputs.pages`; `handoff.ts` reads the four keys via `stringField(...inputs, 'key')`. `phase_handoff_path` on the render lib is declared by test-verify's manifest, so correctly absent from the allowlist — the two `mockup-paragraph-coverage` keys are producer-handoff reads, matching the set's documented caveat.

### Verification

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 270 pass, 0 fail.
- `bun run hooks:selftest` — 1521 pass, 0 fail.
- `AKROGON_BASE=b0f134fd6eeee92c99145abf705c84e045d8ab47 bun run hooks:parity` — 36 pass. `bun run contracts:verify` — ok. `bun run hooks:typecheck` — clean.

### Earlier findings

- Round-1 N1 resolved; N2 (type-model gap) stands as recorded debt.
- Merge-attempt failure resolved: the 6 drift keys are catalogued.

### New findings

- None. No defect introduced by the repair.

### Re-check verdict

`ready` — the repair catalogues the upstream drift exactly; checks are green on the rebased tree.

---

## Merge attempt 2 — green

Rebase target: `origin/main` @ ec550587e352ade7f7005cb3fe5e5719c9f4cff0. Clean rebase, no conflicts. Checksums regenerated post-rebase (commit b2dac69c).

Checks (AKROGON_BASE=ec550587e352ade7f7005cb3fe5e5719c9f4cff0):
- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok.
- `bun run hooks:selftest` — 1523 pass, 0 fail.
