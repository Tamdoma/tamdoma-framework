# Slot B review: verify-lanes

Date: 2026-10-08. Phase: check.review (initial, blind).
Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`.
Reviewed head: `3d66c040bcdc52573cd2b8a2fbe9c50c0c336514`.
Verdict: **fix**.

## Findings

### F1 — Fix: C4 lacks the captured full-run exit status

Source: the actual `bun run framework:verify` run in `implementation/full-verify.log`, and the report's C4 account. The report explicitly says exit 0 was “established from the log” by counting failure lines and observing lane Done lines. Neither the raw log nor the other implementation artifacts retain the invoking process's terminal exit status. The guard runs outside those lane summaries and can fail after every lane completes (`.claude/hooks/scripts/run-with-root-state-guard.ts` compares the sentinel before exiting with the child status). Consequently the recorded evidence does not establish the public command's successful terminal result, although the lane output is green.

Gap: brief criterion 4 requires the exit status, and plan C4 explicitly requires keeping it before any reporting pipeline. This is material verification evidence, not a demand for wording or a timing ceiling.

Repair: recover and record the actual command/harness terminal result from the original invocation if retained. Do not substitute grep-derived success. If it cannot be recovered, A must provide a complete live-run record under the plan's evidence rules. Also reconcile runtime provenance: the report records Bun 1.4.2, while the raw log at lines 2, 34, 4806 and 4807 identifies the executed tests as `v1.4.3-canary.1 (bd599f5af)`. Record both launcher and child versions if they actually differed. No failed suite or speed regression is claimed by this finding.

### F2 — Fix: C5's fixed-write enumeration is incomplete

Source: the live package scripts actually run the omitted writers. `test:render-satellite` runs the entire `dev-render-satellite/test/` directory. In that directory, `run-render-sites.test.ts:24,75-77` creates and destructively replaces fixed `.temp/render-sites-tests/<case>` roots through `render-fixture-run.ts`; lines 285-286 also write `.temp/render-sites-tests/upgrade.json`. `render-frozen-tight-list.test.ts:26,129-133,184` creates and deletes fixed `.temp/frozen-tight-list/`. These are not mkdtemp or PID scratch. Neither path appears in the render lane enumeration, which lists only `.temp/variant-geometry/`.

Rest also has omitted fixed writes. `package.json` routes `test:content-quality` to `test-content-quality/test/run-fixtures.ts`, whose lines 17,23-30 create `.temp/test-content-quality/<case>/` and generated manifests. `test:token-contrast` invokes `design-create-design-system/scripts/verify-token-contrast.ts --self-test`, whose line 229 uses `.temp/token-contrast/`. `test:offer-tracking` invokes `arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test`, whose line 407 uses `.temp/offer-tracking-selftest/`. These paths are missing from rest's list as well. These examples establish that the claimed full enumeration was not completed, rather than merely suggesting more coverage.

Consequence today: the submitted overlap comparison does not compare all fixed writers in the five live lanes, so its disjointness conclusion is unsupported for the omitted paths. No actual collision is claimed. Gap: brief criterion 5 explicitly requires every fixed write path to be listed, and plan D7 requires expanding reachable leaves and sweeping directly invoked files.

Repair: complete the per-lane fixed-write inventory from actual invoked scripts and test directories, then repeat the cross-lane comparison including destructive operations. Grouping descendants under a fixed root is sufficient. Keep unique scratch excluded. Fix any real collision in its suite if discovered.

## Verification evidence

- Read brief, plan, design, implementation report, raw full-run log, timing ranking, and overlap inventory before judging the diff. Debate is disabled, so no positions/rebuttal artifacts are expected. No peer review was read.
- Clean reviewed worktree. Diff has four files only: package scripts, two hook test files, and their two checksum entries. No AREA.md is changed, so the changed-AREA path-list requirement does not apply.
- Independent base/current manifest comparison: base core has 131 members, rest has exactly the ordered base list minus the four heavies (127). Public and fast wrappers are byte-identical. Traversal and test-changed composition filtering accept the added rest alias.
- Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` completed successfully with no dependency changes.
- Concern-driven focused proof: `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/workflow/scripts/run-test-changed.test.ts` completed with exit 0, **39 pass, 0 fail, 152 assertions**, 2.33 seconds. This verifies C1-C3 and the affected guard/selection consumers.
- Existing full-run evidence includes successful parity, selftest, contracts, all five core lanes and terminal core Done (515.30s). Report records 637s wall versus about 31 minutes. Required parity/contracts/test/test_changed/selftest checks are covered by the reported final-head checks and full-run output. No broad rerun or second timing run was needed for the code review. F1 concerns the missing public terminal result, not a red check.
- No source defect found in the lane wiring or new tests. No operator-only actions and no Nits.

## Documentation and test-change sources

Opened affected behavior's live documentation: `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md`, and `.claude/skills/AREA.md`. The skill area's claim that fixtures are wired into core remains true transitively through rest. No documented public behavior changed.

Test path rule inspected in the installed lifecycle repository's `src/test-files.ts`. Trailers in base..HEAD:

- `6b62756a3`: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts added lane-union, parallel-reporting and emdash cases; no existing expectation changed`. Admissible: the diff adds tests only, sourced to brief C1-C3.
- `3d66c040b`: `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts core runner assertion now pins the parallel lanes shape per brief What section; no other expectation changed`. Admissible: the old sequential/no-parallel assertions contradict the brief's literal parallel core. Exact-token self-invocation assertions preserve the public-wrapper exclusion while allowing the requested rest alias, which the previous substring assertion rejected.

No commits made during review. Code and plan/design unchanged.

## 2026-10-08 check.repair

Reviewed both initial reviews at head `3d66c040bcdc52573cd2b8a2fbe9c50c0c336514`. A has no Fixes or Nits. B's F1 and F2 remain open. No operator actions.

### F1 recovery attempt

Inspected only implementation tool-call records relevant to the full run in A's recorded session:
`/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-verify-lanes--/2026-10-08T14-22-45-101Z_01a11be5-276d-72a0-babd-7b505127398f.jsonl`.

- Launch record `ff30c837` backgrounds `nohup bun run framework:verify > <leaf>/implementation/full-verify.log 2>&1 &` and prints `$!`. It never captures that command's exit status. Follow-up records poll `kill -0` and inspect log output. The launch tool's own successful return cannot establish the background command's terminal status. No `wait` or exit-status sidecar was recorded.
- Launch result `b4cd04ad` records revision `3d66c040bcdc52573cd2b8a2fbe9c50c0c336514`, launcher `bun --version` = `1.4.2`, start `2026-10-08T14:40:02Z`, and PID 1637214. Thus the reported launcher version is supported. Raw log lines 2/34/4806/4807 independently show child tests using `1.4.3-canary.1 (bd599f5af)`.
- Poll result `45deef78` still says running at `14:50:16Z`. End measurement result `4d64c210` records `14:50:47Z`, not the report's `14:50:39Z`. A file's last-write timestamp is not the invoking process's exit time. The transcript cannot restore the required exact terminal result or exact wall duration.

No new timing run was started by B. A's replacement should keep the actual command status immediately after a foreground whole invocation, start/end timestamps, runtime provenance, load and agent counts, then generate the ranking from that run. Retain the original sample separately as incomplete evidence rather than presenting its inferred status as measured.

### F2 scope check

The omissions go beyond the five examples in the initial finding. Additional invoked fixed-write roots include `.temp/satellite-tokens/` (`design-create-design-system/scripts/generate-satellite-tokens.ts:491`), `.temp/cast-satellite-status-report/` (`cast-satellite-status-report/test/run-fixtures.ts:17`), `.temp/cast-draft-changelog-fixtures/` and `.temp/cast-draft-changelog/` (`cast-draft-changelog/test/run-fixtures.ts:15-16,558-564`), `.temp/dev-cf-domain-purchase/` (`dev-cf-domain-purchase/test/run-fixtures.ts:50`), `.temp/fixtures/lens-connector/` (`dev-lens-connector/scripts/verify-connector-fixtures.ts:55,514`), and `.temp/satellite-network-blueprint-hash/` (`.claude/workflow/scripts/test-satellite-network-blueprint.ts:637`). All skill paths here are relative to `.claude/skills/` unless fully prefixed. Rest browser runners also have suite-local build/output paths, such as `dev-build-astro/test/lead-trigger/test-results/` (`run.js:169,204`).

A complete repair needs U3's whole manifest-derived inventory across all 127 rest members and the four heavy test trees, resolving actual writers and cleanup targets, excluding unique scratch and non-executed helpers. Adding only the initial examples would preserve the same acceptance gap. This exceeds this repair pass's scope, so no incomplete replacement inventory is labelled repaired.

### Handed to A

- F1: required live run. Original terminal status and precise wall duration are not recoverable from the retained transcript, so C4 needs a complete replacement run record. Preserve and explain launcher/child version provenance.
- F2: work too large for this pass. Complete the omitted U3 fixed-write enumeration across the full five-lane closure and rerun its cross-lane comparison, using the initial finding and additional source pointers above as starting evidence.

### Repairs and verification

No Fix was repaired, no repair commit was made, and no code, plan, design or implementation artifact was changed. The worktree remains at the reviewed head and clean. Prior C1-C3/guard/selection proof remains 39 pass, 0 fail. No post-repair checks were run because no repair was applied. C4 and C5 remain explicitly unverified pending A's handed work. A must run the plan's final checks after completing that work. No merge checks were run.

Requested phase: `check.fix`, because both Fixes are handed to A. No claim of readiness or completion.

## 2026-10-08 check.review after check.fix

Prior reviewed head and current head: `3d66c040bcdc52573cd2b8a2fbe9c50c0c336514`. Repair code diff is empty. Re-check scope: replacement C4 evidence and expanded C5 inventory only. Verdict: **ready**. No open Fixes, Nits or operator actions.

- F1 resolved. Original session tool-call record `c38b3a05` shows a shell wrapper running one foreground `bun run framework:verify`, immediately saving `$?` to `run2-exit.status`, then recording end epoch. The wrapper itself is backgrounded, but the measured command is foreground within it and its own terminal status is retained. Read-back: status 0, start epoch 1791472367, end epoch 1791473050, difference 683 seconds. Exact command interval is 15:12:47Z–15:24:10Z. The report's 15:24:17Z end load measurement was taken after completion and is separate from the epoch-based wall duration. Original incomplete run is retained separately. Launcher/child Bun version provenance is explained. The raw log ends with successful render and core completion. Independently parsed all 141 top-level Done times and compared them with the regenerated descending ranking: every name and numeric time matches. No nonzero fail summaries or script exit markers. Thus C4 has direct terminal evidence rather than inferred status, and measures 11m23s versus the about 31-minute baseline.
- F2 resolved. Expanded inventory now includes both omitted render roots (`render-sites-tests`, `frozen-tight-list`), all initial rest examples (`test-content-quality`, `token-contrast`, `offer-tracking-selftest`), and the subsequent scope-check roots. It covers suite-local outputs, transient audit writes, cleanup operations and import execution boundaries. Rechecked the original writer declarations against the source and repo-wide heavy-root references. `record-expectations.ts` is imported by the render aggregation test but its writing main is guarded by `import.meta.main`, so its three rest-owned output roots are not concurrent render writes. Audit's synthetic directory has no SKILL.md and fails the skill scanner's registration filters, so that transient root does not add a scan interaction. Enumerated heavy fixed roots and rest fixed roots are disjoint, with common parents limited to directory creation. Replacement full run is green, providing the plan's beside-only proof.

No test rerun: repairs changed only evidence artifacts, head and code remain unchanged, and the complete replacement run plus reported post-repair checks provide verification. C1–C3 retain the earlier 39-pass focused proof and are exercised by the replacement hooks:selftest. No new Test-Change trailers. No documented behavior changed, no AREA.md change, no lesson Nit to record. Worktree clean. No commits made in review.

Requested phase: merge with verdict ready.

## 2026-10-08 merge, solo attempt 88467b92-ff7f-42aa-b284-48cb8db4d2ed

Fetched origin and rebased onto `40637f8cc24b6c5008ba6cbd490f5551100d36fc`. Prior reviewed head: `3d66c040bcdc52573cd2b8a2fbe9c50c0c336514`. Resolved head: `9699a52ae1bdb47ee5064f6f4049b0ca2ae97024`. Refreshed AKROGON_BASE: rebase target. Only conflict was checksums manifest context after main sorted and made it deterministic. Kept main's entire manifest and leaf's verify-aliases hash, then the remaining commits applied. Tests and package behavior unchanged by conflict resolution. No outstanding worktree changes.

Range diff before checks:

```text
1:  6b62756a3 ! 1:  0f43eba33 test(hooks): assert verify lane split in verify-aliases
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    -     "tests/validate-orchestrator-work.test.ts": "9d6daa990520b03c7622757017fc6d8682ad30cc8af15ce7ff1ec51b2c1cb2fd",
    -     "tests/validate-paragraph-rhythm.test.ts": "32fdfb14654e7734c524878d4ce276c7f5a3dbbc050ff08615dc5a1faf1f401e",
    -     "tests/validate-spec-path.test.ts": "7f0ecfa8687adbfadc237ed8eb112e6631ba683baeeaa4e4180c41796c3f21a0",
    +     "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    +     "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    +     "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
     -    "tests/verify-aliases.test.ts": "93e67847223c41fb8b3db4452810fd9b8ce8d1337a68569ccd277722d3fc0a57",
     +    "tests/verify-aliases.test.ts": "e77ab4b7de0a8194e7cb0cfccadc7e9f0a77b37c714861e22b94472ada9d54fd",
          "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
          "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
    -     "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    +     "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
     
      ## .claude/hooks/tests/verify-aliases.test.ts ##
     @@ .claude/hooks/tests/verify-aliases.test.ts: function setDiff(left: Set<string>, right: Set<string>): string[] {
2:  764de03fb = 2:  4c707a61c feat(verify): split framework:verify:core into five lanes
3:  3d66c040b ! 3:  9699a52ae test(hooks): allow parallel lanes in framework core graph assertion
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    -     "tests/resolve-gate.test.ts": "f82710b0e11dfa3bedbf575b8b3d7c8b9dee2222685ba4570d1173872e0617f1",
          "tests/rule-path.test.ts": "547a8478ef395c12f5c11d3777de7554d09badee3e2fc1077eb77244402753f1",
    +     "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
          "tests/run-manifest-validator.test.ts": "b32e139151a6e3c19b28cedcb9ccb65c39e125d18a6c604c5e52a16e62827756",
     -    "tests/run-with-root-state-guard.test.ts": "02926bbc5d98b74d4b465f420617c08947559a6406f42eec8557c4d235a63177",
     +    "tests/run-with-root-state-guard.test.ts": "7c3747e90c0e44f55f92526b54b6bd6a401d202918bcc9d34537e2a9478caf35",
```

### Merge check evidence

Tested head: `9699a52ae1bdb47ee5064f6f4049b0ca2ae97024`, target/base `40637f8cc24b6c5008ba6cbd490f5551100d36fc`. All five configured checks, then the configured full merge check, ran in order with captured subprocess status. Exact commands and log paths: `merge-88467b92/results.json`.

- parity: exit 0, 1.89 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/parity.log`.
- contracts: exit 0, 5.69 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/contracts.log`.
- test: exit 0, 7.45 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/test.log`.
- test_changed: exit 0, 7.36 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/test_changed.log`.
- selftest: exit 0, 154.7 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/selftest.log`.
- merge_verify: exit 0, 685.4 seconds; `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-lanes/merge-88467b92/merge_verify.log`.

Standalone hooks:selftest: 2542 pass, 6 todo, 0 fail. Full verify: exit 0, 685.40 seconds including dependency setup. Fast 167.42s; core 517.95s; audit 136.42s, deployment 429.47s, rest 477.66s, variant review 502.79s, render 517.95s. Generated untracked Python cache removed after the run, restoring a clean worktree. No code edits after checks. No advisory checks configured. Completion context gathered: verify-lanes brief and the other three verify-speed leaf briefs.
