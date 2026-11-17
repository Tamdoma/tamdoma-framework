# Brief 2: trust record steps and lane docs (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/trust-facts-record-u2` (detached at df8d178fb6). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Document how the optional `facts/trust.yaml` record is gathered and saved. In `info-gathering`, the main session shows trust candidates from the raw business files (old-website claims included), the operator confirms them, and `build-trust-facts.ts` prints the record of confirmed facts only. Past `info-gathering`, the record comes through `admin-add-business-records`. Plan decisions D1, D2, D7, D8 (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/trust-facts-record/`).

## 2. Acceptance criteria

1. Each of the three website blueprints' Phase 1 step 4 holds the trust steps (D7) before its check step, and the existing check step covers the file. (Brief What, criterion 3 record steps)
2. The `admin-add-business-records` SKILL.md renders `facts/trust.yaml` like the other facts records and states its shape. (Brief What, D8)
3. halt.md states that `facts/trust.yaml` is optional, never halts, and how a project past `info-gathering` adds it through the lane. (D8)
4. The admin-add-business-records line in `.claude/skills/AREA.md` names `build-trust-facts.ts`. AREA.md stays at most 40 lines with its four sections.

No planned test covers this unit. A runs the configured `cheap` check, which includes the doc and skill scans.

## 3. Read-first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/workspaces/website/blueprints/local-business-website.md` Phase 1 step 4 (around lines 681-691), including the "Record shapes" list.
- `.claude/workspaces/website/blueprints/national-brand-website.md` Phase 1 step 4 (around lines 658-661).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` Phase 1 step 4 (around lines 653-656).
- `.claude/skills/admin-add-business-records/SKILL.md` Steps 2-3 and Constraints.
- `.claude/workflow/orchestrator/halt.md` "Facts records under `facts/` add these cases to the lane" (around lines 126-132).
- `.claude/skills/AREA.md` line 26.

## 4. Change list and interfaces

Facts to copy exactly:
- Record shape: `facts/trust.yaml`, optional: `{licences: [..], insurance: [..], guarantees: [..], pricing_stance, disclosures: [{text, page_types: [..]}]}`.
  - Every key is optional. Lists are non-empty lists of non-blank text, and `pricing_stance` is one non-blank text.
  - Only disclosures carry `page_types`, the pageTypes (`CUSTOM`, `SECONDARY` or a named template type such as `SERVICE` or `PRODUCT`) whose pages must show that disclosure.
  - It holds only operator-confirmed facts. A missing file means no trust facts.
- Build CLI: `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business`.
  - It prints the record of confirmed candidates on stdout and writes no file.
  - It refuses with `RECORD_EXISTS` when `facts/trust.yaml` exists (keep the saved record) and with `NOTHING_CONFIRMED` when no candidate is confirmed.
- Confirmation input: `/.temp/business-facts/trust-confirmation.yaml` `{candidates: [{fact: licences|insurance|guarantees|pricing_stance|disclosures, text, page_types?, source, confirmed: true|false}]}`.

Edits (owned paths, only these):
1. Each blueprint's Phase 1 step 4 gets new numbered sub-steps placed before its "Run the check" sub-step, then renumbered. Wording should be close to this:
   - "List trust candidates from the raw business files the operator supplied, old-website claims included: licences, insurance, guarantees, pricing stance, and disclosures with the pageTypes they must appear on, each with where it was found. Show them. The operator confirms, corrects or rejects each."
   - "Write `/.temp/business-facts/trust-confirmation.yaml` `{candidates: [{fact, text, page_types?, source, confirmed: true|false}]}`. When nothing is confirmed, write no `facts/trust.yaml` and skip the next sub-step."
   - "Run `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business` and `Write` its stdout to `/.spec/shared/business/facts/trust.yaml`. `RECORD_EXISTS` means a confirmed record is already saved: keep it."
   - In the local blueprint, also add a `facts/trust.yaml` line to the "Record shapes" list. National and e-commerce point to the shapes in admin-add-business-records and need no shape line.
2. `.claude/skills/admin-add-business-records/SKILL.md`:
   - Step 2: add `facts/trust.yaml` to the list of facts records rendered as YAML from the supplied facts, and add its shape line to "Record shapes under `facts/`".
   - Leave the frontmatter unchanged, and keep the Bash constraint (it runs only `check-business-facts.ts`).
3. `.claude/workflow/orchestrator/halt.md`: add one bullet to the facts cases list. `facts/trust.yaml` is optional and never halts. To add it past `info-gathering`, the main session runs the trust sub-steps of its blueprint's Phase 1 (candidates, operator confirmation, build), then dispatches the lane with the `build-trust-facts.ts` stdout as `records[].content` and the inputs `facts_scope`, `facts_serp_list` and `facts_ads_list`.
4. `.claude/skills/AREA.md` line 26: add that `scripts/build-trust-facts.ts` prints `facts/trust.yaml` from the operator's trust confirmation. Keep it to the same one line.

Prerequisites: none. Shared test resource: none. Brief 1 builds the script in parallel. Document the CLI above exactly.

## 5. Do-not, reasons and exceptions

- Do not edit any script, test or fixture. Those are brief 1's or A's.
- Do not change other Phase 1 steps or other phases, and do not reword existing sub-steps beyond renumbering.
- Do not add per-item source fields or page types on non-disclosure facts (D1, D2).
- Follow the plain, short style of the surrounding lines: no new headings, no emphasis.

Reasons and exceptions: scripts and tests belong to other seats, the scope is the trust record only, and the shape is locked. The only exception is a revised brief from A.

## 6. Ordered steps

1. The three blueprints (criterion 1).
2. SKILL.md (criterion 2).
3. halt.md (criterion 3).
4. AREA.md (criterion 4). Check `wc -l .claude/skills/AREA.md` is at most 40.
5. Run the commands in section 7.
6. Commit only your owned paths with the message `trust-facts-record U2: trust record steps in Phase 1, lane shape and halt case`. Add no co-author line.

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `akrogon run-check --name u2-scans -- sh -c 'bun run skills:scan && bun run contracts:verify'`
- `akrogon run-check --name u2-lane -- bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` (it reads SKILL.md and halt.md)

## 8. Done-when, evidence and report

Both commands exit 0, and `git --no-pager diff HEAD~1 --stat` lists only the six owned files. Return the commit ID and each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
