# Review B: csp-embed-notes

Date: 2026-12-03. Phase: check.review. Verdict: **ready**.

Base: `c2340677dfa7315656de672843f18b6ce7808846`.
Reviewed head: `8ca0e66d85d6a1ce37428870992ae106dab40e05`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/csp-embed-notes`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed all 18 changed files against brief criteria 1–5, design exclusions and plan D1–D8. Initial review remained blind to A's review. No branch changes or commits made.

## Contract and criterion review

- C1: `discoverEmbedNotes` reads regular files directly under the project root, matches the planned name pattern and sorts paths. `collectContributions` consumes that discovery for both the writer and freshness recompute. Freshness also counts these notes before its missing-record decision. CLI evidence covers positive discovery, another filename contributing nothing, nested-note exclusion, sorted malformed-note failure and a note-only project needing a CSP record.
- C2: the old embed argument channel is removed from both collectors and build-entry forwarding. Writer and checker refuse the flag before reading its value. Build-entry halts `INVALID_INPUT` during parsing. The current repository scan leaves only refusal code/tests and historical recordings. No live caller still passes the flag.
- C3: the font-only `data:` branch runs before URL-origin conversion. The positive font, rejected image and malformed JSON cases exercise the real writer CLI and identify the note on failure.
- C4: the shipped blocking gate is immediately after `form-declarations`, on `build-verify` only, with all four bound inputs, 15000 ms timeout and no artifacts. Traced the real executor's binding, published-build dist selection, script launch and nonzero failure recording. The dedicated proof stubs unrelated gates, not the freshness gate, compiler or executor. It verifies both a matching compile and a dropped contributing forms input producing `CSP_STALE`. Its compiler invocation matches build-entry's current forwarding code, as the plan specifies.
- C5: setup and the guide teach the root note filename. The freshness pre-check and command leave post-build-gate, and its checklist is scoped to build-verify. The default-route checklist loses the claim. The binding, replay, one-gate-path, materialization and CSP suites have current passing evidence.

Opened the affected CSP guide and phase instructions, plus the reference index and linked skills/hooks area entries. Documented discovery and launch behavior agrees with the code. No `AREA.md`, index pointer or lesson retirement changes occur in this diff. The loss of freshness checking on default/page-assembly-finalize is explicitly excluded by the design and is not a finding.

## Verification evidence

Read the kept output through `akrogon log`. All final proof runs occurred after the final rebased commit at 22:49:36 UTC. The changed tests and their fixture/helper files have no later branch edit. Commands retain the planned files, `--isolate`, and the spine's `--timeout=300000`, without a new filter, skip or disabled runner configuration. No proof-command correction was needed.

| Criterion | Kept result | Log under `implementation/` |
|---|---|---|
| C1–C3 | `check final-compiler: 0`, 46 pass | `check-final-compiler-1796338193566-1225932.log` |
| C1 | `check final-headers-freshness: 0`, 6 pass | `check-final-headers-freshness-1796338193900-1226447.log` |
| C4 | `check final-freshness-gate: 0`, 3 pass | `check-final-freshness-gate-1796338194325-1226714.log` |
| C1/C5 | `check final-csp-spine: 0`, 20 pass | `check-final-csp-spine-1796338205767-1227925.log` |
| C5 | `check final-materialization: 0`, 17 pass | `check-final-materialization-1796338205901-1228349.log` |
| C5 | `check final-one-gate-path: 0`, 8 pass | `check-final-one-gate-path-1796338206078-1228422.log` |
| C5 | `check final-live-list: 0`, 20 pass | `check-final-live-list-1796338210950-1228815.log` |
| C5 | `check final-replay: 0`, 5 pass | `check-final-replay-1796338211077-1229826.log` |
| C5 | `check final-input-sources: 0`, 14 pass | `check-final-input-sources-1796338213969-1229913.log` |

Also read the green hook and skill typecheck logs. The earlier missing `@tailwindcss/node` diagnostic was resolved by installing the rebased dependencies, followed by the current green hook typecheck. It is not an outstanding red or a known-red waiver.

The recorded leaf verify pass `a6b37d2b-1b94-48a8-8a6a-6c32cad2721e` binds this exact head and base, exits 0, and prints `verify leaf 8ca0e66d85d6a1ce37428870992ae106dab40e05: green`. Setup and cheap both exited 0, with kept logs `check-setup-1796338257037-1233957.log` and `check-cheap-1796338279429-1233957.log`.

Read the planned wrong-name deliberate-break log: broad discovery introduces Vimeo and turns the discovery test red. Read the corrected planning gate-red log: all three cases fail because the gate is absent, rather than a fixture setup failure. Current green logs exercise the final tests. The planning report also records the natural compiler, materialization, freshness and spine reds. The test changes preserve the original behavior assertions while moving inputs to the newly required discovery boundary.

No rerun was needed: the head is unchanged, current proof is complete, and inspection found no additional concern needing a command. No covered operation or paid session launched. Existing model recordings are unchanged, and the script plumbing changes do not change their model-facing inputs or recorded property. No reusable Nit remains to record as a lesson.

## Test-Change trailers

All eight trailers are in `3dc725b140bf011cd6f9fdfa51c7ab34eb67ebf3`. Listed verbatim below, with the source judgment after each.

- `Test-Change: .claude/hooks/tests/csp-compiler.test.ts new embed-discovery/data-rule/refusal/scan cases, notes moved to project-root csp-embed-*.json, byte-equal test drops embed flags`
  Accepted against brief C1–C3 and plan D1–D3. Existing cases retain their output expectations and use the new input boundary.
- `Test-Change: .claude/hooks/tests/csp-freshness-gate.test.ts new gate-runner suite: static registry entry plus pass/CSP_STALE proofs through executeVerificationGates`
  New file, accepted against C4 and plan D4.
- `Test-Change: .claude/hooks/tests/csp-headers-freshness.test.ts embed-note counts-as-input freshness case`
  Added case, accepted against C1's required freshness input accounting. Existing cases remain.
- `Test-Change: .claude/hooks/tests/csp-spine.test.ts embed notes written into the project root, embed scratch dir and flags dropped`
  Accepted against the brief's named caller migration and plan D7. The existing spine assertions remain.
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts embed notes written into the project root, flags dropped`
  Accepted against the brief's explicit live caller migration and plan D7. This path is covered by `src/test-files.ts` through its `tests`/`fixtures` segments.
- `Test-Change: .claude/hooks/tests/csp-build-materialization.test.ts setup.md removed-flags assertion gains --embed, note-pattern assertions added`
  Accepted against the brief's explicit assertion extension, C2/C5 and plan D5. Existing assertions remain.
- `Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts verify-csp-freshness.ts joins the deferred set`
  Accepted against the explicit brief/design requirement to preserve historical transcripts while testing the new registry live.
- `Test-Change: .claude/hooks/tests/one-gate-path.test.ts criterion 6 drops the freshness assertion, retitled to variant parity`
  Accepted against the brief's explicit criterion-6 change and plan D6. The live registry scan still checks removal of the hand-run path. The remaining parity assertion stays for its owning leaf.

No subsequent implementation commit changes a test path. No test-expectation widening, planned proof removal or model-choice proxy was introduced.

## Disposition

Request `merge` with B verdict `ready`. The phase command's actual aggregation result determines the next step.

`akrogon phase csp-embed-notes merge --slot B --verdict ready` exited 0 with `recorded`. B's initial verdict is saved, awaiting A's verdict. No merge movement is claimed.
