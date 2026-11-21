# Signposts angles: slot B

## Missed questions

Q1. One rule for model pins and recorded sessions. #734 (locked, "ship as is") keeps `skill-effort-pins.test.ts` and sets the slot count to 11. #729's change set removes the skill-effort-pins oracle tests and `validateV2SkillPins`, and both edit `contracts-verify.ts` EFFORT_ORACLE and move recorded-session tests to the recorded pin (design-lane-runs/INTAKE.md #734 decision and "Related reports"; review-copy-cost/INTAKE.md "Tests and guardrails").
- Q1a: #734 lands verbatim. One leaf then owns "every recorded-session test reads the pin stored with its recording" for all tests. #729's pin-test removals are a separate fork in its chart, not adopted by default.
- Q1b: each chart carries its own copy of the pin change.
- Steers: the #734 and #729 leaves, their blocked-by edge, every later model change.
- Pick Q1a.

Q2. Does the completion contract get a planned-wait or no-log outcome? #731, #738 and #739 are three agents or skills ending in a state the hook has no word for (completion-log-stops/INTAKE.md).
- Q2a: fix at the declaring side. The skill declares what it writes: #738 changes its `output-type` or declares a log, #739's pause becomes an existing checkpoint or residue-excuse path, #731 puts the log step in the route's own file. The hook is unchanged.
- Q2b: a new hook state (WAITING, positional-no-log).
- Steers: three leaves, every skill with a pause or a positional argument.
- Pick Q2a unless the map shows no existing excuse path fits #739.

Q3. Operator-level knowledge: where does it live? #730 and #732 both lack cross-network awareness (#732 cites #730, operator-network-spread/INTAKE.md "Related reports"). #732's patch keeps a hand list per network config and calls itself "not the whole fix", with about 35 networks against a 40-record pool.
- Q3a: one operator-level record (the team hosting ledger, which already knows sibling networks per #730, or a file beside it) that planning and provider discovery read. Published identities are derived from sibling ledgers, never listed by hand.
- Q3b: per-network config lists (the #732 patch as written).
- Steers: both leaves, the pool-size fork, and A's signpost 2 for #732.
- Pick Q3a. A hand list fails silently when one network is forgotten.

Q4. Deployed networks. #725, #730 and #732 touch live ledgers and published pages. Options: Q4a fixes apply to future plans and open cycles only, no migration of a deployed site, and live repeats stay a consumer-side repair. Q4b leaves include a repair route for live networks. Steers done-criteria on three leaves. Pick Q4a.

Q5. Destination of #723. The bare-path commands are written by lifecycle skills that live in akrogon (`~/.claude/skills/plan-issue -> ~/.akrogon/current/skills/plan-issue`). The framework-side class was closed by leaf bun-test-path-args (test-proof-integrity/forks/test-path-args.md Taken). Options: Q5a route #723 to akrogon or to learn-issues as a checkable lesson (LESSONS.md:61). Q5b add a framework check over issues/ briefs, which is a new script gate against draft 3. Pick Q5a.

## Grouping problems

G1. #724 as its own chart edits the same text as two held charts. writer-brief § 5 is rewritten by the town-pages leaf (writer-follows-spec/forks/town-pages.md Correction 3a: "moves the old area rule into § 5, which this leaf then replaces"). "Negative facts stay" is already taken in place-pages/forks/area-facts.md Taken 4. Chart it as one leaf blocked by the town-pages leaf, or fold it into writer-follows-spec.

G2. #729 overlaps writer-follows-spec: it edits writer-brief § 4 and § 7, carries one #722 line in its diff, and moves repeat detection to a script the writer acts on (review-copy-cost/INTAKE.md "Location", diff summary line). The change set bundles unrelated edits (`package.json` drift, pin-test removal, agent-ledger sort) and needs a split fork before adoption.

G3. #733 and #741 are not design-lane defects. They are handoff and path resolution (`active-set.ts`, `handoff-resolver.ts`, `.spec/schema.md` declaring two layouts). #741's dropped `output_path` is what led the orchestrator to re-add the flat path that triggers #733 (design-lane-runs/INTAKE.md #733 "Contributing"). Keep them together and order #741 with #733.

G4. #736 is a locked two-file wording change. It must not wait on Q2.

## Lifetime risks

R1. After #734 each new model costs a slot group, an oracle entry and count edits.
R2. #732's pool runs out at about 4 networks per 40 records. Without Q3a `identity_pool_exhausted` becomes routine.
R3. #729 says the change "must land upstream before `framework:update --overwrite`", and upstream 7abc295 already changed the same four files. A late landing means a hand merge in the consumer.
R4. #740 has no hypothesis. A leaf without a reproduced cause will ship a guess. Require an ordered-run reproduction first.
R5. #731 rests on 6 runs. A wording fix cannot be proven on recordings. Its proof needs a paid re-record or a structural fix (the route file owns the log step).

## Picks on A's six

1. Change. Put review-copy-cost before design-lane-runs or bind them by Q1. Put area-facts-in-context last, blocked by the town-pages leaf. Move satellite-ops-fixes ahead of operator-network-spread: #725 blocks a live 15-site redeploy and needs no design.
2. Split by case. #734 and #735 verbatim (locked). #729 adopted per mechanism after G2's split. #732 adopted only for the exhaustion halt and tests, with the hand list replaced under Q3a.
3. Same. #728 is a script for steps the subroutine already names, not a gate.
4. Same. Add: #731 and #724 change model-facing text, so they sit in the paid-grant queue.
5. Same, with the Q1 edge as a consumed-output blocked-by.
6. Same. Each leaf names the consumer files whose local patch it replaces (R3).
