# Review A: write-destination-inputs

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Reviewed head: `4520fad2d1338d33e470295d827fbb672895798e`. `debate: no`, so no positions/rebuttal artifacts expected.

## Verification evidence

Re-run on reviewed head in the worktree:

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 290 pass, 0 fail. New `handoff-schema-write-destination` describe: byte-identical subroutine copies, 5 fresh-workspace handoffs accepted in order, rerun with destinations present accepted, missing ordinary input refused naming `pages_root`, `..` traversal refused with the path-security error.
- `bun test ./.claude/hooks/tests/pretool-skill.test.ts` — 27 pass, 0 fail. New `pretool-skill-write-destination` describe: 5 real spawned `pretool-skill` dispatches exit 0, missing `pages_root` exits nonzero with `[tamdoma][BLOCK]` naming the key, results JSON artifact survives under `/tmp/pretool-skill-write-destination-EYft2v/write-destination-pretool-results.json`.
- `bun run hooks:verify` — exit 0 (parity 17 pass, selftest, scans).
- `bun run contracts:verify` — exit 0; only warnings are malformed `outputs_written` in untouched `test-audit-backlink-portfolio` files (pre-existing).
- `bun run test:redirect-continuity` — 26 fixtures pass.

## Criterion check

1. `contracts.ts:2` has both classes; all 6 keys carry `path_class: write-destination` and stay `required` (verified in each subroutine frontmatter). Pass.
2. Fresh-workspace order test matches extension.yaml phase order (inventory → propose → review → emit → verify); predecessors created only as ordinary inputs, destinations absent, all valid. Pass.
3. Rerun accepted; absent ordinary input refused naming `pages_root`; `.spec/../escape.json` refused by `validatePathSecurity` traversal rule. Routing at `validateManifestInput` adds only `|| input.path_class === 'write-destination'` into the existing forward path; `validateForwardPathInput` applies `workspace-artifact-root` placement only for that class, so write-destination gets security-only. No new containment policy. Pass.
4. Real `pretool-skill.ts` spawns via the `runSkill` precedent (cwd + `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` + `TAMDOMA_TEST_MODE`) assert exit 0 per handoff and refusal on missing `pages_root`; artifact file written under the temp root and the report names a concrete path. Pass.
5. `validateVerifiedInputs` (validate-handoff-schema.ts:940-1048) is listing-only: structural checks + `requiresVerification` listing; no existence re-check on inputs. Audited every other `existsSync` site reachable from dispatch (lines 781, 1098, 1168, 1407, 1506; pretool-skill log-collision; engine rules dir; context-embed spec; manifest-enforcement manifest; handoff parse) — none apply to the 6 labeled input values. Pass.
6. `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` unchanged; stale check inside the 290-pass file is green. Pass.
7. All three commands exit 0 (evidence above). Pass.

## Docs and live surface

All 5 contract docs (`input-manifests.md`, `handoff-schema.md`, `input-manifest.md`, `input-resolution.md`, `invoke-contract.md`) state the new closed set `{workspace-artifact-root, write-destination}` and security-only/no-placement semantics matching code. Grounding index (`docs/reference-index.md`) and `docs/` contain no `path_class` claims, consistent with the plan. Malformed-entry check derives the closed set from `MANIFEST_PATH_CLASSES` and the existing test assertion was updated; non-path `path_class` still rejected.

No `AREA.md` files in the diff.

## Limitations accepted as scope

Union-route production dispatch still refuses fresh destinations through unlabeled duplicate ordinary entries; plan O1 flags this as outside the locked leaf scope. Fixture-route isolation is the smallest correct way to exercise the labeled subroutine manifests (live routes union duplicates would mask the label).

## Findings

### Nits

- N1: Schema test uses a single fixed `deliverable_dir` across handoffs rather than per-name like the pretool test; harmless since no input equals it, but slightly less faithful to a real dispatch.
- N2: Report's artifact path is a per-run `mkdtemp` that goes stale; already disclosed in the report's Known limitations.

### Fixes

None.

## Verdict

ready

---

## Re-check after check.fix round 1

Reviewed repair diff `4520fad2d`..`9c8af292a` (head `9c8af292a281de89882067aa9300bb18c447df6e`). Two files: `pretool-skill.test.ts` (+12) and its `checksums.json` entry.

Peer finding F1 confirmed and resolved: `createPredecessors` now writes `approved-redirect-map.json` only for emit/verify iterations, so the review handoff dispatches with its own destination absent, and the dispatch loop asserts each phase's destination files are absent before spawn.

Evidence: `bun test ./.claude/hooks/tests/pretool-skill.test.ts` — 27 pass, 0 fail, 173 expects; sha256 of the test file matches the stored checksums.json entry. No new defects introduced by the repair.

Earlier findings stand (0 fixes, 2 nits). Verdict after repair: ready.

---

## Merge pass

Rebase: target `origin/main` = `17c2d82de9db17824adeaa42f7c846a21c4862bb` (new AKROGON_BASE). Old base `67f9c6f64`, prior reviewed head `9c8af292a281de89882067aa9300bb18c447df6e`, resolved head `9656ff4f2`. 5 commits rebased.

Conflict: `checksums.json` `tests/pretool-skill.test.ts` entry, twice (commits U4 and R1), because upstream `effort-failure-heal` changed the test file. Both resolutions written as the sha256 of the test file as it stood at that rebase step; final entry matches file sha256 `4fb46aa845d4a98d9a32306bed6b259059d029655c538625169ba96578ee906a`. Test file itself merged cleanly (context line only). Range-diff equivalent recorded above; no semantic divergence besides shifted checksums and upstream context.

Post-rebase checks on `9656ff4f2`:

- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink-portfolio warnings only)
- `bun run hooks:selftest` — 1865 pass, 0 fail across 122 files
- `test_changed` shell (`AKROGON_BASE` + parity + contracts) — exit 0
- `bun run test:redirect-continuity` — 26 fixtures pass
