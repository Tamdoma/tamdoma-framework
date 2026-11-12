# Review B: updater-install

Date: 2026-11-12. Phase: check.review, initial blind review.
Base: `07d7438ba6c1b55e6f66fff9c77168d6f4f08ef2`.
Reviewed head: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`.
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and contracts

Reviewed all five changed files against brief.md, design.md, plan.md and implementation/report.md. The worktree is clean. No peer review was read or peer contacted.

`needsInstall` still gates the operation. `runInstall` removes the consumer's root node_modules before a frozen install, enables trusted install scripts, and removes node_modules on either spawn error or unsuccessful exit before the existing recovery failure. The marker and commit remain after the successful return. The unchanged lock-staging installs retain --ignore-scripts. Recursive rmSync removes a node_modules symlink itself.

The new CLI fixtures assert the broken --ignore-scripts starting state, script completion, removal of the dropped package and bin, preservation of node_modules on an equal-lock update, and failure/recovery/retry with both lock relationships. They run the real exported updater through the existing genesis entry, real Git consumers, and the local fixture registry. The registry extension preserves existing callers and re-serves cached tarball bytes after drop/add.

Opened docs/reference-index.md, .claude/skills/AREA.md, and .claude/skills/admin-factory-update/SKILL.md. No documented behavior changed. No AREA.md is changed. No lesson removals or test-runner/configuration changes occur in the diff.

## Verification evidence

Read the following kept logs with `akrogon log` and checked their outcomes against issues/timings.jsonl. Paths below are relative to this leaf's implementation/ directory. Existing evidence is current for the reviewed implementation and test/helper revisions, so no duplicate check runs were needed.

- **P1**, criteria 1–3: `check impl-c12: 0` — `check-impl-c12-1794484090853-227151.log`, output `install-scripts-ok`.
- **P2**, criterion 4, equal lock: `check impl-c4-equal: 0` — `check-impl-c4-equal-1794484091153-227497.log`, output `install-failure-equal-lock-ok`.
- **P3**, criterion 4, differing lock: `check impl-c4-differs: 0` — `check-impl-c4-differs-1794484091461-227762.log`, output `install-failure-differing-lock-ok`.
- **P4**, required configured check: `check cheap: 0` — `check-cheap-1794484115741-228093.log`. Its schema baseline identifies the reviewed base and head; skills:typecheck and the configured cheap suite complete. The implementation report records `akrogon verify` green at this head. Merge checks remain for merge.
- **P5**, shared-helper regression: `check helper-install: 0` — `check-helper-install-1794484034356-221418.log`; `check helper-root-lock: 0` — `check-helper-root-lock-1794484039242-222065.log`. Both planned commands ran.
- **P6**, fail-before and deliberate breaks: `check c12-scripts: 1` in `check-c12-scripts-1794483935883-213577.log` fails the trusted script assertion. `check c2-break2: 1` in `check-c2-break2-1794484017912-217635.log` fails dropped-package removal. `check c3-break: 1` in `check-c3-break-1794484024779-218150.log` fails equal-lock install avoidance. `check c4-equal: 1` in `check-c4-equal-1794483938304-214410.log` and `check c4-differs: 1` in `check-c4-differs-1794483985162-215694.log` fail failed-install cleanup. The dedicated cleanup breaks also fail that assertion: `check-c4-break-equal-1794484029666-220901.log` and `check-c4-break-differs-1794484029955-221112.log`.

The commands match plan.md. No planned case is skipped, filtered, or disabled. The three final criterion runs occurred after the test commit and product commit. No proof-command correction is claimed. The initial differing-lock setup correction and corrected --force break are explained in the plan and followed by the relevant red and green evidence. Expected deliberate reds are leaf-caused proof, not known-red check exceptions.

Read readiness.yaml: grants and retained resources are empty. The proof boundary is local fixtures. The 19 kept check logs have matching completed timing entries; no paid/live launch count or unexplained covered activity applies. This review launches no covered operation.

## Test-Change trailers

`07d7438ba6c1b55e6f66fff9c77168d6f4f08ef2..HEAD` contains one trailer, on `cb0af2c1a28a1a6d9b3b14ef9607dc7f921a6bb5`:

> Test-Change: .claude/skills/admin-factory-update/test/root-registry.ts updater-install: startRegistry gains pkgExtras (scripts/bin packed into manifest and packument, bin linked via packument entry), drop(name) un-serves tarballs for the failure case, add() re-serves byte-identical tarballs so lock integrity holds on retry.

Accepted against plan D4/D5 and the brief's trusted-script and transient-install-failure scenarios. This modifies an existing test helper matched by src/test-files.ts's test directory rule. It removes no assertions or existing expectations. The other three test paths are new and need no old-test trailer. The product commit changes no test path.
