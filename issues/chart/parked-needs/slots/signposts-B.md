# Signposts, slot B: parked-needs

Read: INTAKE.md (whole), walk-exits/forks/signposts.md, ownerless-reports/forks/signposts.md, questions.md signposts paragraph. One spot-check of main by grep (listed under S1). Not read: the earlier drafts named in `## Agent findings`, any consumer repo, `.env` (the harness denied a by-name key check).

## Proposed signposts

### S1 · Main has moved under these reports. Chart the report, or what main still lacks?
Spot-check on main today: `arch-create-analytics-config/scripts/apply-gtm-api.ts` and `_shared/libraries/google-api/index.ts` exist and `_shared/subroutines/connectors/gtm-api.md` is gone (#795 code looks at least partly landed). `csp/scripts/write-policy.ts:28` names `--font-delivery` among removed flags and reads `font-delivery.json` from the project, with no `findEmbedNotes` (#810 looks fixed by another design). `verify-variant-parity.ts` has no `scrollbar-gutter`, `sc.viewport` or `TimeoutError` (#809 not landed). `tailwind-integration.md:9,73` still says `@layer utilities` (#811 not landed). No `always_use_https` anywhere under `.claude` (#855 not landed).
- S1a (recommended) Reproduce each report on main first. The leaf covers only what main still lacks. A report main already satisfies closes at handoff review with the evidence. A half-landed report keeps its leaf for the rest and names what landed (ownerless 1a and 2a carried). Steers: #795 (likely cut to the live readback plus any unported file), #810 (likely a close or a small remainder), every other report's first step.
- S1b Chart every report as filed.
- S1c Close the ones that look landed without a reproduction.

### S2 · Where a consumer fix exists, is it the base or only evidence?
Seed decisions lock "that fix becomes canonical" (#809-#811) and "copy, do not re-implement" (#795). Walk-exits 3c rejected adopting a consumer patch as written. N6 gave latitude ("you can always check if they need to be improved").
- S2a (recommended) The consumer fix is the base wherever main does not already solve the same problem. Where main solved it another way, main wins and the consumer diff is not ported (walk-exits 3a: one implementation). The door changes the base only where a hunk no longer applies, contradicts a signpost, or leaves the defect class alive. Steers: #795, #809, #810, #811, and whether framework:update can overwrite Buffalo's local edits (walk-exits 5a).
- S2b Port the consumer diff byte for byte, even over a different fix on main.
- S2c Redesign on main and use the consumer fix only as a test oracle.

### S3 · What happens to the parts the consumer fix left open?
#809 item 8 (client-review footer change leaves `_variant-code/` stale), #810 font path, #795 "Open items" (9 rows), #848 with no supported cause.
- S3a (recommended) A leftover of the same mechanism goes in the same leaf (#810 font: same "caller forgot a path" class). A leftover with a different mechanism or owner gets its own leaf only if it reproduces on main (#809 item 8). An item outside the locked `Done when:` that cannot make a proof false is cut and named in the close comment (most #795 open items). Steers: #795, #809, #810, #848, leaf count.
- S3b Every leftover becomes a leaf.
- S3c Land only what the consumer fixed and file the rest as new reports.

### S4 · When a worker did something no rule forbade, what kind of fix?
#848 (fork skipped its log), #856 (worker read sibling client folders), #858 (worker invented a wait loop), #810 (caller left out a path).
- S4a (recommended) Remove the free choice at the step the framework owns, once, for every skill that shares it. Examples of the direction, not picks: the script owns the wait, the builder accepts only observations from the session's own captures, the fork contract makes the log a precondition of the reply. A sentence in one skill's prompt is never the whole fix, and no new model check is added (walk-exits 1a and 3a carried). Steers: #848, #856, #858, #810, and whether #848 and #731 share one fix.
- S4b Add a warning line to each skill.
- S4c Add a check after the fact in the completion hook or the gate.

### S5 · What counts as proven when the live system is off limits?
N7 declined test deploys (#855). #848 failed 1 run of 2 with no known cause. #795 has one approved live readback.
- S5a (recommended) Done means a deterministic local proof: a reproduction that is red before the fix, on a fake API or recorded fixture. The step that already runs on a real deploy also checks and reports the outcome (#855 smoke requests `http://` and `www`), so the next real network proves it at no extra cost, and that later run is not a done condition. A locked `Done when:` live step stays (#795). A report that cannot be made red locally (#848) gets one bounded nested probe with named tools, then is cut to the contract-level fix. Steers: #855, #848, #858, #795, what each leaf's proof is.
- S5b Park each report until a real run can prove it.
- S5c Ship the fix with no reproduction where a live one is impossible.

### S6 · Hard limits on live systems and client data
- S6a (recommended) Four limits. (1) The only live outside change is the approved Buffalo readback run on GTM-WM22RG2N, by the shipped script, with no hand edits on the container. If the run would publish a new version instead of reading back, it stops and that becomes a needs row. (2) No Cloudflare change of any kind. (3) Sibling client folders are read only for #856, read-only, and no client's content enters framework fixtures: fixtures are synthetic. (4) GitHub closes with a comment are allowed, and paid nested runs fall under the standing grant, launched with named tools and never `bypassPermissions` (ownerless 6a and the 5a correction carried). Steers: #795 proof, #855 design (it must fit the token scopes the report lists, since the redirect ruleset read returned 403), #856 fixtures, #848 probe shape.
- S6b The Buffalo run may publish if the plan differs.
- S6c No live call at all, and #795 parks on its `Done when:`.

### S7 · Charts and order
Earlier drafts: analytics-port (#795), truthful-gates (#809-#811), walk-stop-truth (#848, #858), satellite-live-edge (#855), satellite-state-truth (#856).
- S7a (recommended) Keep one chart per mechanism and reuse those five names after re-audit. Order: truthful-gates first (it blocks the build gate on every composed site, and Buffalo's local edits stop framework:update), then satellite-state-truth (High, client boundary), then walk-stop-truth, then analytics-port (largest, ends in the one live run), then satellite-live-edge (scope cut by N7). Closes found under S1a go before all of them. When the session runs short, ready handoffs come before new research. Steers: chart count, names, landing order.
- S7b One chart for all eight.
- S7c analytics-port first because every website client passes through it.

Reply `S1a S2a S3a S4a S5a S6a S7a`, or a numbered free-text answer.

## Earlier answers offered as carried
- ownerless-reports: 1a and 2a (inside S1a), 4a (a locked `Done when:` keeps a report open, a routine does not), 5a with its correction (standing grant for paid launches), 6a (inside S6a).
- walk-exits: 1a (inside S4a), 3a (inside S2a and S4a), 4a (judge from current durable state, relevant to #858 and #848), 5a (no migration layer, a fix supersedes the consumer's local edit, existing networks are not retrofitted, relevant to #855's hand-made www Workers).
- Spent, not carried: ownerless 3 and 7, walk-exits 2, 6 and 7.

## Operator-only needs the answers do not cover
- P1: #795 readback. If the shipped script decides to build and publish on the Buffalo container instead of `readback-only`, is that inside the "buffalo-live-readback" grant? Asked only if it happens.
- P2: #795 keys. "They're already there" does not say which repo's `.env`. I could not check by name (denied). If they sit only in the Buffalo repo, the run happens there on an installed framework copy, which needs a framework update in that repo first.
- P3: #809 and #810. The Buffalo fix was an uncommitted diff. I found no `buffalo-exterminators` checkout one or two levels under /home/ivan/Work. If the diff is gone, the base under S2a is the report text only. The operator may need to say where the checkout is.
- P4: #856. N9 reads as "agents may read sibling folders for this task". It does not say whether the host setting (`additionalDirectories` holding /home/ivan/Work) stays for good. If it stays, the framework fix is the only fence. Asked only if the chart wants a host-level fence.
- P5: #855. A design that needs a Cloudflare token scope the networks do not have (redirect rulesets) would need the operator to reissue tokens. S6a avoids this.
- P6, watchpoint: Buffalo's local framework edits yield at its next framework update, which the operator runs. A routine under 4a, not a blocker.
- No money row: paid nested runs are covered by the standing grant.

## Low confidence
- The S1 spot-check is file-presence and grep only. It shows what to reproduce first, not that #795 or #810 are done.
- P3 rests on one `ls` pattern, so the checkout may exist elsewhere.
