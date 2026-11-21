# Design: first-paint-parallel-pairs

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order) and 7 (new capabilities).

### Lead-agent decision #757 (INTAKE.md, delegated; signpost 3a, bounded by 4a)

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Seen again on Buffalo Exterminators (134 routes): page-assembly finalize recorded first-paint as FAIL twice, while a direct run passed in 10m10s. Applied locally there and verified:

1. **Run pairs in parallel, not only a larger budget.** `dev-build-astro/scripts/verify-first-paint.js` now checks route x viewport pairs 4 at a time (`PARALLEL_PAIRS = 4`) in the one browser. Each pair already used its own isolated contexts, so pairs are independent. A sentinel failure stops new pairs from starting. On the same 134-route dist the run went from 10m10s to 2m34s with the same result (`ok (134 routes x 2 viewports)`). All 23 `test/hero-first-paint/run.js` cases pass.
2. **The timeout becomes a hang guard.** The first-paint `timeout_ms` in `verification-gates.json` is now 600000 (10 minutes), the longest a single agent Bash call can wait. At about 2.3 s per pair and 4 at a time, that covers roughly 2,000 routes.
3. Rejected: sampling routes, because a hidden hero on an unsampled page would ship. Also rejected: scaling the timeout per route in the gate runner, because it adds a runner feature for one gate and still runs serially.

Not in scope: other gates' timeouts.

Done when: first-paint on a 195-route site finishes inside the gate runner and records PASS.

### Taken: first-paint-budget.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 2a. Keep `PARALLEL_PAIRS = 4` and first-paint `timeout_ms` 600000; the gate description names the Bash foreground maximum as the source and the measured rate (about 1.3 s per route at 4 pairs), not "2,000 routes"; the failure branch of `executeVerificationGates` appends one line naming the timeout from `result.error.code` when the child was killed at `timeout_ms`; the #757 leaf is blocked by the #776 leaf. Done when (#757): a synthetic 195-route dist, cold, through `run-verification-gates.ts`, records first-paint PASS. Rejected 2b: main would gain the 4-pair load that showed the font race. Rejected per-route timeout scaling, sampling, more pairs, background runner (lead agent, B, D). Stated limit: a cold site above about 460 to 520 routes still times out. Standing dissent: D prefers per-route saving to remove that limit.

Correction 2026-11-20 (slots/final-check-D.md DF1): `run-verification-gates.ts` takes only `--handoff`, `--step` and `--session` and runs every gate of the route, so the Done when proof spawns `verify-first-paint.js` with the registry's args and `timeout_ms` on a generated cold 195-route dist and observes exit 0 and the ok line, the same spawn `executeVerificationGates` makes.

### Taken: leaf-split.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criterion 1 is a slow run through the real gate spawn on generated temp data (a dist written inside the run is temp directory setup, not machinery); criteria 2 and 3 use the existing first-paint runner and a hook test with a tiny gate script. The 600000 bound's source is named (Bash tool maximum), so a script may check it. No model or outside stage.

## Held disagreements

- not a decision, the decision stands: D prefers per-route store saves so a killed cold run resumes; recorded only (forks/first-paint-budget.md). Stated limit: a cold site above about 460 to 520 routes still times out.

## Leaf architecture

Owned surfaces: `scripts/verify-first-paint.js` pair loop (`checkPair` and the pool), `verification-gates.json` first-paint `timeout_ms` and description, `executeVerificationGates` failure branch in `.claude/hooks/infrastructure/verification-gates.ts`, one test file under `.claude/hooks/tests/` for criterion 3 (D), `test/hero-first-paint/` cases, `subroutines/phases/post-build-gate.md` first-paint line if it states the limit.

Interfaces: pooled findings equal the serial findings as a set; finding order may change. Open for the plan: whether output is sorted for stable reading.

State the change alters and its consumers: the timeout line lands in the GateRun failure text read by `run-verification-gates.ts` and triage; no reader parses that text.

Exclusions: other gates' timeouts (lead agent Not in scope; lighthouse-floor's is `lighthouse-family-sample`'s); per-route runner timeout scaling, sampling, more pairs, background runner (rejected); route reuse (`first-paint-reuse`). Recorded only (CHART.md Off route): `captureSlug` collisions, `priorPass` reviewed-dir carry, per-route store saves, capture kill-resume, worker Bash timeout guidance.

Dependencies: `motion-arms-after-fonts` (pass A determinism).
