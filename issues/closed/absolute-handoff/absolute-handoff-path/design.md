# Design: absolute-handoff-path

## Binding decisions, verbatim

### Signposts (issues/chart/state-field-bugs/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### State field fixes (issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken)

- 5a: decided by `emitHandoffs` printing absolute paths that readers take directly. Containment checks the root that matched. Rejected 5b: it adds code with no failing case behind it. No dissent.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Excluded here: the other picks belong to their own leaves.

Split correction 2026-11-18 (A, autopilot): four standalone issues of one leaf each, and each leaf's sources name only its own seed. 3a (family-route-unit, #649) is parked off route on late need N7. Source: issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken.

### This leaf's final shape (issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-r3.md, Q5)

· #673 (leaf absolute-handoff-path)

- [r2, C,D,E] An absolute path under `repoRoot()` or `rootSpecDir()` on a directory boundary resolves to itself, then realpath containment checks the root that matched (today it checks `repoRoot()` only, which would reject every spec-root-override path). `/seo/...` and `/.spec/...` unchanged.
- [r2, C] An OS-absolute path outside both roots still falls to the leading-slash join and resolves to a file that does not exist; the sibling-root and symlink tests assert `parseHandoffFile` returns null, not a `resolveRepoPath` value.
- [corrected, D,E] Resolver only: no `claimSlotDispatch` normalization, no nearest-ancestor walk; B's admission-only alternative dropped (C: `emitHandoffs` prints absolute paths).
- Tests: three spellings, sibling-root prefix, symlink escape, spec-root override.
- Retire the LESSONS.md line for learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md with an `Applied` line in the same diff.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the script or hook boundary, which is the cheapest test that catches the failure. A bug-fix criterion shows its test red before and green after. No model or outside stage is under test, so there are no recordings, paid calls or live runs. A test that pins a literal the change removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only, and every proof runs on framework fixtures.

## Leaf architecture

Owned: `handoff.ts` `resolveRepoPath`; `.claude/hooks/tests/handoff.test.ts` (the only test importing `infrastructure/handoff`); `learnings/LESSONS.md` (one line); `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md` (`Applied` line).

Consumers of the changed state: every `parseHandoffFile` caller (about 17) keeps the null-on-missing contract, and no caller changes. The `.spec` branch that delegates to `resolveRepoPathField` stays ahead of the new branch. `rootSpecDir()` comes from `specBaseDir` in `.claude/skills/_shared/libraries/repo-paths/index.ts`.

Excluded:
- `resolveRulePath` in `rule-path.ts`, whose test pins the POSIX `/tmp` join;
- `claimSlotDispatch` normalization, a nearest-ancestor walk, and an admission-only fix (5b, O4);
- a "notices absolute path" check (signpost 3a).
