# Leaf merge — output-path-guards (2026-09-18)

Drafts by A in scratch; B review in `leaf-review-B.md`. Resolution per point, carried into the leaf files under `issues/open/output-path-guards/`.

## bash-output-allowlist
- R10 (both): the read-only set shrinks to commands that cannot write a file through their own arguments: `cat ls head tail wc stat file diff grep rg jq echo printf test [ true`. `find sed awk sort uniq cut yq git` are out. A guarded command containing `$(`, backticks or process substitution blocks. B's counterexamples become negative fixtures.
- R11 (B) accepted: no open-window exception for Bash writes into guarded trees; script writes go through the trusted-runner rule.
- R12 (B) accepted: the allow-list replaces only the skill-output authorship decision (`decideSkillOutputPath` and the mutation-target scan that feeds it); non-output spec-tree path and schema enforcement at `classify-spec-bash-mutation.ts:856-866` and the BLOCK fixtures at `write-lane-reachability.test.ts:767-789` stay as regression criteria.
- R13 (A) decided, recorded as a fixture change: the two `tee … administration/logs/…` ALLOW fixtures (`write-lane-reachability.test.ts:916,925`) test path qualification, not log authorship. O2 was chosen by the operator after the lock was carried and says everything else blocks. Those two fixtures move to the blocked list, and their path-qualification purpose is kept by rewriting them against a non-guarded orchestrator handoff path. Every other existing ALLOW stays allowed. Held for the operator to overturn at dispatch if they want tee kept.

## content-quality-report-dir
- R14 (B) accepted: quarantine test triggers `ValidatorHalt` after handoff loading and asserts the derived directory is renamed to the sibling `08-content-quality.failed.<timestamp>` under the same absolute parent (`content-quality-core.ts:118-122`); ordinary validation failure stays exit 1 without quarantine.

## impeccable-run-dir
- R15 (both): `outputs.deliverable_dir` is the skill's parent directory `…/deliverables/testing/test-audit-design-impeccable/`; the declared window covers that root and its descendants (`declared-output-window.ts:24-26` directory_roots), so the skill mints `<phase>-<date>-<attempt>/` under it after startup with no orchestrator-minted id. The blueprint carries no id. `inputs.run_root` is dropped from the contract; `handoff.phase` (top level, `make-batch-handoffs.sh:101`) is the phase source. Implementer open point removed.
- R16 (B) accepted: a skill-owned helper script lists existing `<phase>-<date>-*` directories, takes the lowest unused attempt and reserves it with an exclusive mkdir; tests cover precreated directories, gaps, a failed earlier run and two concurrent claims.
- R17 (B) accepted: the gate log and DONE footer print the run directory; consumers resolve that recorded path and require both artifacts there; no newest-match scan. Tests: missing current pair with a complete older pair, another phase, another blueprint run.
- R18 (B) accepted: the deterministic tests cover the allocation helper and the hook fixtures; the pair write and the blocked-write outcome are verified on the real harness and recorded in the implementation report. No audit runner is implemented.
