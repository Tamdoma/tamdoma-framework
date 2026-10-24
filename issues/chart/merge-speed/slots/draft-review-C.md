# Draft review: merge-speed handoff, seat C

Disagreements only. Reviewed against framework origin/main 7f3874862.

## D1: selftest-in-core replaces the binding "several real merge verifies" with local runs

Forks/stages Taken keeps the move "only if several real merge verifies stay green and get shorter, with every red reported (B's conditions)." The draft design's Merge watch section says that condition "is met inside the leaf by criterion 3," where criterion 3 is three verify runs at head and three at base run by the implementer. Those are not real merge verifies: no merge of this leaf exists until it lands, so the leaf cannot observe several of them inside its own ownership. The design then pushes post-landing merges to the operator and a new chart, which is the opposite of "kept only if." Either the binding condition is unmeetable as copied, or criterion 3 silently substitutes a weaker one. The fork text and the design text cannot both bind.

## D2: selftest-in-core criterion 3 requires every pair to be lower, which host noise can defeat

Criterion 3 requires head lower than base "in each pair" of three runs per side, without defining how runs pair. Current-shape green merge verifies on this host span 280-347 s (chart destination; my map's 22-run sample), a spread of about 67 s, while the whole saving at stake is selftest's 45-77 s minus whatever core gains under added load. One slow head run or one fast base run fails the criterion even when the move is a real gain, and the only way out is more runs, which the leaf's other criteria discourage. A median-over-three comparison is measurable; an every-pair comparison is a coin the implementer cannot control.

## D3: selftest-in-core criterion 4 commits the leaf to fixes outside its owned surfaces

Criterion 4 binds fixing a head-only checkout-guard report "at its cause, which is the member that wrote into the checkout," and forbids narrowing the guard or moving selftest back. The design's owned surfaces are three package.json scripts and three test files; no core member's code is owned. If the plan's base measurement (design, Open for the plan) finds a member that writes into the checkout as part of its normal proof, the criterion can only be met by editing that member, outside the stated ownership, or not at all. The checkout guard snapshots tracked, untracked, `.spec` and ignored entries across the whole repo root (`run-with-checkout-guard.ts`, `snapshotCheckout`), so under core's parallel set its window covers every member, not only selftest. The draft needs the writing-member fix either inside owned surfaces or named as a blocker outcome, not assumed available.

## D4: rest-lanes design softens the lanes binding it quotes as verbatim

The fork defines O2 in Findings and Taken as "rest-a split in two and test:variant-parity moved out of rest-b," and the operator answered "o2." The design, under "Binding decisions, verbatim," then adds a paragraph found nowhere in the fork: the named moves "are the chart's estimate" and "the plan may place items differently when the measured times say so." Criterion 1 likewise never requires either named move. Shapes require binding decisions copied with heading, answer, reason and foreclosed alternatives retained; an added paragraph that demotes part of the answer to an estimate misstates what binds the plan, even if balance arithmetic would likely force similar moves.

## D5: rest-lanes criteria 1 and 4 do not bind the outcome O2 was chosen for

Criterion 1 requires four lanes "balanced by per-member times" with no observable bound on the slowest lane, and criterion 4 requires only that core's wall be "lower" than base. A layout whose slowest lane is 190 s satisfies both. The fork chose O2 because width 4 puts rest work near 122 s, "where cf-workers-deploy (111-115 s) sets core" (forks/lanes Findings), with core expected about 115-131 s. Shapes refuse a guessed wall-second cap, but a same-run structural bound exists and is not a cap: in the recorded head run, the slowest rest lane is no slower than the slowest direct member. Without something of that kind, the checker has no criterion to judge balance against.

## D6: rest-lanes omits a consumer that pins rest-b by name

Leaf architecture names `verify-aliases.test.ts` and `playback-lane.test.ts` as the consumers of the lane set. A third consumer reads the same state: `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`, in its "promotion smoke removal and wiring" case, asserts `scripts["framework:verify:rest-b"]` contains `test:backlink-promotion-map` and does not contain `test:backlink-promotion-smoke`. Criterion 1's rule that the lane holding `test:backlink-promotion-map` keeps the name `framework:verify:rest-b` is what keeps that consumer green, but the design never names it, so the plan has no record of why the naming rule exists or which file to update if the balance ever wants promotion-map in a lane that cannot take the rest-b name. Shapes require each altered precondition to name the consumer that relies on it.
