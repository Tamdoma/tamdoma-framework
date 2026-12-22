# Design: close-by-reason

## Binding decisions, verbatim

### Signposts (issues/chart/variant-rounds/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### close-by-reason (issues/chart/variant-rounds/forks/close-by-reason.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. `resolve` takes `--operator-reason <text>` in place of `--applied-annotations`. It still needs one id, the round's annotations snapshot and the write acknowledgement. The snapshot must hold the id. It sends the same PATCH and returns the reason. A reason together with a manifest is refused. Edit proof stays as strict as it is.
2. The connector handoff carries `operator_closures`, a list of id and reason. `applied_annotations_path` is needed only when a comment closes by edit proof.
3. The operator confirms one list that shows both kinds: id, comment excerpt, and edit proof or the reason. Nothing closes unconfirmed. An id that fails its proof is never moved to a reason by itself. Each id has exactly one way to close, and an id listed twice or both ways is refused. If a reason, a proof or a comment on the list changes after the confirmation, the list is confirmed again.
4. The reason is saved per id in the round's resolve.json.
5. In all four blueprints the refine checkpoint runs resolve in every round, before either exit, not only on approval.
6. In refine Step 4 a known comment is already_applied only when an earlier round applied it with the same fingerprint. Every other known comment on the refined page goes to needs_operator.
7. The built-site review loop uses the same resolve step, so its comments can close by a confirmed reason too.

Rejected: O2, O3, O4 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: results are locked, wording is free. The tried form is the `resolve.ts` and `verify-refine-fixtures.ts` parts of issues/chart/variant-rounds/slots/charting-diff.patch. Its other parts belong to the leaf keep-several. Criterion 1 is a run of the real command against a stub server, and criterion 2 is the kept tests in `integrations/tests/lens-closure-proof.test.ts`. slots/operator-reason-probe.ts is the charting run for criterion 1. It calls the command with a stub fetch, and its manifest is an empty file. The leaf's run goes through the integration runner with a valid manifest, as the kept test "passes one canonical resolve through the runner" does. The closing path writes to a client's project, so one step in that kept test file is justified: a later change could let a reason skip the id check, and no kept test would fail. Criterion 5 is shown by the refine fixture check on copies of the two-round fixture, one per case the criterion names, refused after and passed before. Criteria 3 and 4: validate a handoff against the schema, and read the changed pages. No live Lens call is made.

## Leaf architecture

Owned surfaces:
- `integrations/lens/commands/resolve.ts`: the new `--operator-reason` argument. Both ways share the snapshot read and the one PATCH.
- `integrations/lens/README.md`: the resolve usage line and the Write Guard paragraph, which says a manifest is always required.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`: `operator_closures` under `inputs`, a list of objects with a non-empty `id` and `reason`. That object refuses unknown inputs today.
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` and the lines of `.claude/skills/dev-lens-connector/SKILL.md` that say resolve always carries a manifest. `applied_annotations_path` becomes optional. `MISSING_APPLIED_ANNOTATIONS` stays for a handoff that has neither the manifest nor operator closures.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Step 4, and `verifyReentryRouting` in `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`.
- The refine checkpoint paragraph ("the loop decision point") in `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. Its last sentence, on a republish whose refine records everything as already applied, changes with it.
- The Hard gates line of `### Phase 6r: Site Client Review` in `local-business-website.md`, which says closure requires supplied proof. No other blueprint has that line.

Facts the change rests on:
- Lens stores only open or resolved. The reason lives in our round file.
- `verify-closures` audits one supplied manifest and does not change. It cannot say that a comment closed by reason: an older edit of the same comment can still match. The round's `resolve.json` is the record of how a comment closed.
- The resolve step runs before the next publish, because it reads the snapshot of the active round, and a publish makes the next round active.
- `confirmed_ids` must equal the whole listed set, both kinds together.
- The built-site loop already closes in every pass and uses the same resolve step.
- The refine fixture check reads committed fixtures only, where every comment is open. No walk runs it on a real pull, so its snapshot comparison does not change.

Exclusions:
- `closure-proof.ts`, the five dispositions, the manifest format and both manifest producers' apply steps.
- Keeping several variants. The leaf keep-several uses this command.
- Walks already past a review round.
