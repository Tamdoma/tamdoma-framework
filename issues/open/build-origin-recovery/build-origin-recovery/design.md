# Design: build-origin-recovery

## Binding decisions, verbatim

### Signposts (issues/chart/installed-site-recovery/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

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

### Recovery shape (issues/chart/installed-site-recovery/forks/recovery-shape.md, Taken and correction 2026-11-18)

A's picks under full autopilot, not operator words.

- 3a (decided by 2a and 5a, removing over adding): `resolveGateDistRootUncached` refuses a missing record with a message naming `kit/README.md` `Existing-site canonical repair` step 3 and a rebuild, and a stale record separately. No new installer and no migrate-to-baseline change. Rejected 3b (open-ended preflight widening on a script already halting at head) and 3c (a second writer of a config hook the README documents). Dissent: C, D (3b); B, E (3c).
- Correction: Q3 narrowed. The refusal half holds (B,C,D,E): `pattern-build-origin.cjs` needs only Node built-ins, so `kit/README.md` `Existing-site canonical repair` step 3 plus a rebuild writes the record (D). The page-map skip is withdrawn: the runner records exit 0 as `passed` (`verification-gates.ts:590-602,774-791`, B,C,D); `architecture-compliance` Checks 16-18 and `render-paragraph-coverage` `route-pairing.ts` also halt on a missing map (B,C); a fresh site that skipped `page-assembly-finalize` Steps 11-12 would be skipped instead of failed (C); an offer join on a pre-page-map hub writes partial bindings and fails `PAGE_MAP_MISSING_ROUTE` on hub routes, which no skip fixes (C). After 2a the seed's own path runs no page-map gate. The page-map evidence for sites the framework did not fully assemble moves to Off route as a seed candidate. #677 stays out of every leaf's `sources` (partial match, uncovered part: page-map gates on such sites) and stays open on GitHub. Dissent: E (skip holds).

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug. Criterion 3 runs the integration's `astro:build:done` hook on a temporary project, with no `astro build`, at the gate-runner boundary; binding also needs the record's `built_at` inside the dispatch window, so the record is written after the window opens (D,E).

## Leaf architecture

Owned:
- `.claude/hooks/infrastructure/verification-gates.ts` `resolveGateDistRootUncached`: the missing-record message only.
- `.claude/skills/dev-build-astro/kit/README.md` `Existing-site canonical repair`: state that step 3 writes the build record gates need when a build finishes, name the gate refusal, and list the record's fields as `pattern-build-origin.cjs` writes them, adding `format`, `trailing_slash` and `csp` (C).
- Cases in `.claude/hooks/tests/verification-gates.test.ts`.

Consumers of the changed state:
- The refusal text reaches the operator through the gate run's finding output. No code parses it or pins it: the literal occurs only in `verification-gates.ts` (B,C,D,E).
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` is unchanged.

Excluded:
- Page-map gates on sites the framework did not fully assemble (Off route, seed candidate), `migrate-to-baseline.js`, setup and `framework:update`.
