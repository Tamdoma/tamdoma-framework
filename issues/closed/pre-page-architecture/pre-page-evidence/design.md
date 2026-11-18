# Design: pre-page-evidence

## Binding decisions, verbatim

### Signposts (issues/chart/built-output-gates/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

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

### Gate evidence (issues/chart/built-output-gates/forks/gate-evidence.md, Taken)

A's picks under full autopilot, not operator words.

- F3: O3. With no `--dist-root` and no `--strict`, the verifier skips the dist assertion and Checks 21 and 29, each with a printed skip counted in the summary. Checks 16 to 18 already skip without a maps path. `--strict` without `--dist-root` still exits `DIST_ROOT_MISSING`, and a legacy `--dist-dir` keeps its named rejection. Post-build self-tests pass `--dist-root`. `whole-skill-default.md` gains `--dist-root` on its post-build command. `pre-page-gate.md` is not edited. Rejected O1 (paid re-record, no grant) and O2 (still `DIST_ROOT_MISSING`). Dissent: B.

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`: argument handling around `parseDistRoot` and `assertDistRoot`, the gating of Checks 21 and 29, the summary, and its self-tests (post-build self-tests pass `--dist-root`).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: the one post-build command line.
- `.claude/skills/dev-build-astro/libraries/prohibitions.md`: the two lines that say to run the strict command before Phase 10 and after Phase 15 (D). `bfcache-window-events` edits other lines of this file, which is a merge-order matter only.

Consumers of the changed state:
- The blocking `architecture-compliance` gate in `verification-gates.json` passes `--strict` and `--dist-root` (charting observation), so post-build behavior is unchanged.
- Checks 16 to 18 already skip when no maps path is passed and need no change.
- `scripts/lib/dist-dir.js` keeps its `--dist-dir` rejection. Open for the plan: whether the new branch needs any change in `dist-dir.js` or only in the caller.
- `layer-import-check` edits `lib/architecture/css-checks.js` in the same issue, which is a merge-order matter only.

Excluded:
- `subroutines/phases/pre-page-gate.md` (hashed by the paid `pre-page` recording; editing it needs a re-record no grant covers).
- `kit/pattern-page-map-writer.cjs` (its build-end validation stays).
- Check 19 (owned by `layer-import-check`).
