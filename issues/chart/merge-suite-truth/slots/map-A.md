# Opening map: slot A (2026-11-23, HEAD cd021adb3d)

Written before reading map-B or map-C. HEAD facts from two read-only lookups of the cited code (file:line below).

## 1. System model

- Stock T, the test suite and verify time. Inflow: every leaf adds proof tests and recordings. Outflow: almost none. About 18 closed leaves targeted merge reds (verify-flakes, suite-regrowth, test-cost and others), and the red rate stayed at 73 red per 77 merged on 11-21 to 11-23. Loop R1 (reinforcing): T grows, host load at merge grows, timeouts go red, fix leaves add tests or raise limits, and T grows again. The limit raise b6c3d733e1 was a shift-the-burden fix, already undone by 18669087e4 after akrogon#148 (tmpfs). Only 3 merges have run since, so HEAD is unmeasured. The constraint here is that a leaf meets the full suite first at merge (leaf `checks` = cheap only), while three leaves load the host.
- Stock W, drafted leaves waiting on paid re-record approval (six open charts). Inflow: any fix touching a model-facing input breaks a recording. Outflow until today: blocked on approval and host permission. `paid_budget` standing approval (2026-11-23) opens the outflow. Host permission (N5) is unobserved.
- Pattern D (duplicate truth, the largest group). A step's outcome is reconstructed by an observer instead of written once by its owner:
  - The completion hook infers a "killed run" from a missing log (#848, #854; `skill-completion.ts:285-304`).
  - Completion waits on any open background shell (#858, `recheck-completion.ts`).
  - Phase admission reads a DONE log, not state (#859, `validate-phase-sequence.ts:298-300,672`).
  - A hold staged for a halted dispatch outlives the blueprint (#802, `hook-state-checkpoint.ts:971-1024`).
  - "Current" is a raw hash of bytes another worker or step can write (#800 `unit-outcomes.ts:770-804`, #835 `unit-outcomes.ts:231`).
  - Build-input staleness is computed by approval and deploy but not by the gate that hands the network to the operator (#861: `staleBuildInputs` at `build-record.ts:179` is called by `resolve-gate.ts:114`, `run-network.ts:120` and `preflight/index.ts:78`, and never by `test-audit-satellite-network/scripts`).
  - Finalize re-stamps every link with run time and rewrites weave-manifest unconditionally (#860).

  Loop R2: each wrong inference costs a rerun, the rerun rewrites records and makes more siblings stale (#860 to #861: 10 reviews re-ran on identical dist), and each event adds another guard. Removal: the owner writes one outcome record, observers read it, and freshness is computed from content the unit owns.
- Pattern L (late detection). The producing step has no rule, so a final browser review or the operator catches the defect:
  - Website #837-#846: writer content shapes have no component contract (`kit/contracts.md` derives from the mockup), the photo map never reaches compositions, there are no family image or H1 rules, chrome mounts per page, and the drawer has no styles.
  - Satellite #857 (photo instructions never reach the designer), #863 (no phone-width rule at save), #862 (a halt hides already-recorded findings).

  Loop R3: a late catch leads to repair rounds, each round adds an end-census check (`invisible_inline_link` and others were added during the walk), and the end grows heavier while the defect stays upstream. The #837-#846 decisions name the leverage: fix at the step that makes the defect.
- Pattern E (unmodeled environment or commitment): #851 (PATH absent in a test env), #803 (no install preflight, silent wasm fallback), #852 (renewal not shown at approval), #853 (preflight never routed), #855 (http and www never set or checked).
- Pattern H (hooks misfiring): #836 (substring `..` at `path-security.ts:54-56`, three callers), #801 (`user-phase-gate.ts:52-67` blocks the declared `approval_skill`, whose owner check is in `hook-state-checkpoint.ts:482-487`).

## 2. Root-cause groups and the smallest removal

1. Merge suite (#849, #850, #851). `verify-history-free.test.ts` reruns `test:satellite-content` inside hooks:selftest, while `framework:verify:rest-b` (package.json:198) already runs it. That is a duplicate run. Remove the nested whole-suite run and prove the history-free property by the smaller check it needs (fork). #851: pass a PATH-bearing env (`scriptEnv` in `satellite-replay-consumer.ts:42-44`), or spawn `process.execPath` instead of the bare name `bun`. #850: re-measure on HEAD before any change. Breaks later: removing the nested run loses a property only if no other test holds it, so name the property first.
2. Outcome records (#848, #854, #858, #859, #802, #862). One write point per step: a step writes its log and outcome on every exit, halt code included, from a `finally`. The completion hook classifies from that record, and "killed" means no record at all. Next-phase admission reads state, not logs. A superseded dispatch's holds are released by the passing retry. Completion stops waiting on background shells the worker started (or the worker is told how to wait). #862: the gate writes every recorded finding before it halts. Breaks later: hook consumers that key on NO_LOG (`akrogon` notices) must still get a killed run when nothing was recorded.
3. Build-input truth (#800, #860, #861). One staleness function, run by the gate that hands the network to the operator (removes the late refusal). Finalize writes a site's files only when their content changes and uses no run-time stamp. A worker writes only its handoff's outputs (isolation, signpost 4). Breaks later: recorded satellite fixtures that hash weave-manifest bytes need a re-record (paid, N1).
4. Website build at source (#837-#846). Port each Buffalo-verified fix to its producing step. Sub-groups: content shape to component (#837, #840, #842, #844), images (#838, #839), kit defaults (#841, #845, #846), H1 family rule (#843). Breaks later: website spine recordings (`ia-spine`, client-voice) go stale, and open charts writer-follows-spec, page-data-by-script and one-home-per-fact touch the same files.
5. Satellite design fit (#857, #863). Hand the operator photo instructions to the designer and refuse photo filters the operator did not allow. Add a phone header fit rule at save (renderer prepare mode already runs in `check-site-design.ts`, so measure there, not at review).
6. Client isolation (#856, plus the write-scope half of #800). Hard safety guard: a worker's reads and writes stay inside its network or unit.
7. Spend and live edge (#852, #853, #855). Approval shows renewal. The route reaches preflight. Deploy sets and checks HTTPS and www.
8. Consumer tooling (#803, #799). `framework:update` installs the framework's own tool folders, and a missing install halts by name. Ship seo-spider list mode from the consumer diff in #799.
9. Hook misfires (#836, #801). A segment test or a root-containment test replaces the substring. The gate admits the phase's declared `approval_skill`.

## 3. Delivered, duplicate, owned elsewhere

- #798: delivered (`deploy-core.test.ts:8692-8695` try/catch, leaf deploy-core-waits merged). Two other `.rejects` remain (:8254, :8813) and are not shown slow, so no work. Close with the delivering leaf.
- #835: page-data-by-script folds image-prop wiring into the derivation pass (`forks/page-data-design.md:37`) and keeps unit-outcomes for writer units (:41). Owned there. Bring #835 into that chart as a source, not a new chart.
- #843: one-home-per-fact `h1-from-seo-plan` derives the H1 from the SEO plan but has no family-variety rule. That leaf is waiting (not written). The variety rule is a planning rule at `meta-tag-generation.md:173-175` and belongs to group 4.
- #849 limit claim: stale (HEAD 300000 ms after 18669087e4).

## 4. Past merge mistakes

- Timing knobs as fixes (b6c3d733e1, 793f363567, f0c8cf52de raised limits, later reverted). Rule: remove the load source or the duplicate run, never the limit.
- Leaves added tests with no deletion (stock T). Rule: signpost 5a's deletion duty.
- Repeated repair of the same area: dev-build-astro had 16 fix commits since 11-15 and site-review-rerecord-by-unit 6. Re-records were re-fixed because recordings carried run-time or path-specific bytes. Rule: records from content, not time (group 3 is the same rule).
- Revert of #631 (anchor charge): a fix stacked on a tally another path also wrote. Same duplicate-truth pattern.

## 5. Proposed split (charting order per signpost 9a)

1. merge-suite-truth: #849, #850, #851 (#798 closed as delivered).
2. outcome-records: #848, #854, #858, #859, #802, #862.
3. hook-misfires: #836, #801 (small, independent).
4. build-input-truth: #800, #860, #861.
5. client-isolation: #856 (and #800's write scope, if the map agrees it is one guard).
6. website-at-source: #837-#846. #835 goes to page-data-by-script as a source.
7. satellite-design-fit: #857, #863.
8. satellite-live-edge: #852, #853, #855.
9. consumer-tooling: #803, #799.

Then the six waiting charts. Actual dependencies: website-at-source and page-data-by-script share files but not outputs (no `blocked-by` unless a leaf consumes the derivation). build-input-truth before any satellite re-record leaf.

## 6. Forks a practitioner would ask

- merge-suite-truth: what property does `verify-history-free` prove, and which smaller check proves it? Does #850 still fail on HEAD?
- outcome-records: who writes the outcome record, the step script or the hook? (Recommended: the step's own script, in a `finally`.) Does `akrogon`'s NO_LOG notice need the killed case kept?
- build-input-truth: content-addressed records versus re-stamp-on-change? Recorded fixture re-record bound?
- website-at-source: port from the Buffalo walk's diff (needs the repo, see Needs), or re-derive at the producing step? Which recordings go stale?
- satellite-live-edge: who owns zone settings, deploy or purchase? Is a www redirect a Worker or a zone rule?
- Pitfall across all: an end-census check added in place of a producing-step rule (R3).

## 7. Needs missing from the signposts

- Read access to the Tamdoma/buffalo-exterminators repo (walk diff and final audit) for the #837-#846 ports. `gh` with the operator's account may already reach it. Observe before asking.
- N2 (Cloudflare read) stands for #853 and #855.
