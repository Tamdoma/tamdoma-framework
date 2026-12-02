# Territory map, slot B: satellite-design-repair

HEAD 01b06a57e2. Evidence is code reads. I ran nothing: both flows need a consumer network's state (signpost 7a).

## 1. State on main

- #950 reproduces. `.claude/skills/design-satellite-homepage/SKILL.md` Work step 4 shows `record-design-step.ts --handoff --step --site --revision` with no `--network`. `scripts/record-design-step.ts` takes its log path from `--network` or `DESIGN_LOG_PATH` and exits 2 with neither. Only the two tests set `DESIGN_LOG_PATH` (`test/design-step-log.test.ts`, `.claude/hooks/tests/record-design-step-timing.test.ts`). The step also shows no `bun` and no script path, unlike steps 3 and 5.
- #951 reproduces. `scripts/design-prep.ts` (per-site loop, comment "D6") pushes a blocked row when `pkg.repairs_used >= DESIGN_REPAIR_ALLOWANCE` (1, `_shared/libraries/homepage-design.ts`). `admin-satellite-republish/scripts/republish.ts` writes only the ledger (`openUpdateCycle`, `addOpenCycleSite`) and never touches the package manifest. `repairs_used` returns to 0 only on a redesign or create (`design-prep.ts` unit build: `repairsUsed: repair === null ? 0 : ...`).

## 2. #950 forks

Facts that shape it:
- Both script callers pass `--network` and both repeat the same derivation: site from `work.items[0].unit_id`, revision from the package manifest or the handoff id tail (`record-homepage-chain.ts` `recordStep`, `run-satellite-live-replay.ts` `recordDesignStep`).
- Every handoff `design-prep.ts` emits already holds `inputs.network_id`, the site as `work.items[0].unit_id`, and an id ending `-c<cycle>-r<revision>`.

- K1. Where the missing value comes from.
  - K1a (pick). The script reads network, site and revision from the handoff it is already given. The command becomes `--handoff <path> --step <kind>`. This is 5a: the script finds what it needs from its own inputs. It deletes the two copied derivations in the callers and three flags. Cost: script, two callers, two tests, one SKILL.md line. Could break: a handoff without `inputs.network_id` (older in-flight handoffs), which should halt with a typed error.
  - K1b. Add `--network <id>` to the SKILL.md line. One-line diff, but it is the doc patch 5a rejects, and the caller-side duplication stays.
  - K1c. Have a harness set `DESIGN_LOG_PATH`. Adds hidden state.
- K2. `DESIGN_LOG_PATH`: remove (pick) or keep. It exists only for the two tests. With K1a the tests can point at a fixture handoff whose network root is under the test spec root. Keeping it leaves a second destination rule. Check first that `networkArtifactRoot` honors the test root.
- K3. `--step`: keep as an argument (pick). Plan and display-copy follow from the handoff route, but design versus repair lives in the spec file, so deriving it costs a second read for no gain.

## 3. #951 forks

System view. The allowance is a balancing loop: review writes a request, design-prep emits a repair, review runs again. The counter `repairs_used` is the stock that stops the loop. Its only drain is a redesign. Two writers feed the same request file: the review (`verify-rendered-review.ts` `mergeVarietyFindings`, and `network-text/gate.ts` `writeDesignRequests`) and, in #951, the operator by hand. The word "cycle" names two things: the package's design generation (`manifest.cycle`) and the ledger's update cycle (`update-cycle.ts`). The comment says "one-repair-per-cycle" but nothing ties the counter to the ledger cycle.

- K4. What refills the allowance.
  - K4a (pick). The bound is per walk. A spend counts only if it happened in the site's current open update cycle. design-prep already loads the ledger and calls `openCycleSite`. The package records which update cycle its repair was spent in, and both readers ask one shared function "does this site hold the allowance". Cost: one manifest field or a changed meaning of `repairs_used`, the repair worker contract (`subroutines/repairs/site-design-repair.md` copies the value from the spec), recorded fixtures. Could invite: repeated republish as a way around the bound. That is acceptable because each republish is an operator act with `--confirm`.
  - K4b. Republish resets `repairs_used` to 0. Small, and `sitePackageHash` already ignores the counter, so captures stay fresh. But republish is not the only way a cycle opens, and a ledger script would write a design artifact. Wrong owner.
  - K4c. Exempt operator requests from the bound. The request file has no trusted operator marker (`source` is free text), so the review's own loop could ride the exemption. It also adds a second rule beside the counter.
  - K4d. Reset on acceptance. `acceptance` is written by verify on a pass, so "accepted since the repair" is derivable today with no new field. But inside one walk it lets repair, accept, repair repeat across peers, which removes the bound the loop needs.
  - K4e. A scoped operator repair route in `homepage-design-request.json`. New input surface for something the review-request route already does.
- K5. One reader or two. `design-prep.ts` D6 and `mergeVarietyFindings` `holdsAllowance` each compare the counter to the constant. Pick: one exported function in `_shared/libraries`, used by both. Without it K4a changes one reader and the other keeps blocking.
- K6. Blocked rows from an earlier walk in `00-network/homepage-design-blocked.json`. Pick: a row is cleared when its site's repair is emitted, which the keyed merge by revision may already do. The leaf must check, because a stale row holds the gate (#610).

## 4. Pitfalls and what removes each

- P1. A stale blocked row or request from the prior walk holds the new walk's gate. Removed by a done-criterion on the blocked file after the repair unit is emitted.
- P2. The second reader is forgotten. Removed by K5.
- P3. Recorded chains assume the counter (`record-homepage-chain.ts` checks `manifest.repairs_used === 1`). Removed by listing it as an owned consumer.
- P4. Old handoffs on disk lack a field K1a reads. Removed by a typed halt naming the missing field.
- P5. Manifest shape change breaks `site-design.ts` `SITE_PACKAGE_MANIFEST` and `check-design-instructions.ts` `REPAIR_KEYS`. Removed by naming both as consumers. If K4a can be met without a new field, prefer that.
- P6. The repair worker writes the counter from the spec, so a model can write it wrong. Removed if the script, not the worker, records the spend.

## 5. Split

Two independent leaves, no order. #950 touches `record-design-step.ts`, its two callers and tests. #951 touches `design-prep.ts`, `verify-rendered-review.ts` and the shared library. They share only SKILL.md, in different steps.

## 6. Surprising

- S1. The comment in `site-design.ts` `sitePackageHash` calls `repairs_used` "downstream bookkeeping verify/design-prep write", but the repair worker writes it. The intent (scripts own the counter) and the code disagree.
- S2. #951's suspected cause says republish does not advance `pkg.cycle`. Advancing it would be wrong: `cycle + 1` means redesign in `design-prep.ts`.
- S3. The intake calls #950 "every run fails". Runs through the workflow scripts pass `--network` and work. Only the SKILL.md command fails.
