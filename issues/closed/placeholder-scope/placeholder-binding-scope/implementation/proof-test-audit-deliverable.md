---
title: "Criterion 4 live proof: test-audit-deliverable completion judgment"
leaf: placeholder-binding-scope
commit: 6cca11c6d1
date: 2026-10-07
launcher_model: claude-sonnet-5-5
launcher_effort: low
child_model: claude-sonnet-5-5   # test-audit-deliverable SKILL.md pin, enforced by the effort guard
child_effort: medium
consumer: /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b-a-consumer
---

# Proof: test-audit-deliverable completion audit, live sessions

Done-criterion 4 for plan D10: one real audit on a known-acceptable deliverable raises no
completion finding; one on a known-unacceptable deliverable raises a completion finding. The
child must run on Sonnet 5.5.

## Consumer rebuild

Rebuilt at leaf commit `6cca11c6d` into a private copy
`.temp/proof-34b-a-consumer` (hardlinked clone of the trusted consumer, `.claude` replaced
via `git archive HEAD .claude | tar -x`; `diff -r` clean). The shared `proof-34b/consumer` was
being rebuilt by another leaf's proof process between dispatch and execution, reverting the
skill pin mid-run, so the rerun targets the private copy. `.env.*` never written.
`node_modules` kept. `.git` created via `git init` when absent. SKILL.md page lines rewritten
to the consumer's absolute `inject-context.ts` path (recorded `rewriteInjectors` recipe).
`test-audit-deliverable` SKILL.md at the rebuilt commit pins `model: claude-sonnet-5-5`
(commit 6cca11c6d, review-B fix: the done-criterion requires the audit child on Sonnet 5.5,
so the skill's `context: fork` pin was moved under a `paired_check` effort-oracle entry with
basis record `.claude/workflow/effort-pins/test-audit-deliverable.md`).

## Fixtures

- `.spec/testing/deliverables/test-audit-deliverable/acceptable.md` — complete QA-report-shaped
  deliverable. Its Deliverables Reviewed row names the clean page
  `/.spec/testing/deliverables/write-content/clean.md`; its Evidence Note quotes client copy
  ("Coming Soon", "[Name]") that appears verbatim in `clean.md`'s Handoff Notes.
- `.spec/testing/deliverables/write-content/clean.md` — complete published page; client copy
  appears only inside quoted Handoff Notes lines.
- `.spec/testing/deliverables/write-content/unacceptable.md` — published page whose Overview
  body is literally `[Client Name] provides [service]`.
- Handoffs: `.spec/testing/handoffs/u5-acceptable.json`, `u5-unacceptable.json`
  (handoff-v1; mode blueprint, `blueprint: u5-deliverable-audit`, `phase: deliverable-qa`;
  route: default; inputs target_skill/deliverable_paths/category/scope; outputs log_path +
  deliverable_dir). The blueprint fixture lives at
  `.claude/workspaces/website/blueprints/u5-deliverable-audit.md` with one phase
  `deliverable-qa` routed to `test-audit-deliverable`. Blueprint+phase fields are required by
  the live validator on a clean consumer rebuild (`validateBlueprintModeContext`,
  `validate-handoff-schema.ts`).
- State: root `.spec/orchestrator/state.md` sets `workspace: website`; workspace state sets
  `mode: blueprint`, `blueprint: u5-deliverable-audit`, `phase: deliverable-qa`.

## Runner

Throwaway runner under `/tmp/u5v2-proof/` (outside the shared `$TMPDIR` cleanup path):
`bun /tmp/u5v2-proof/run.ts <handoff-rel> <label> <snap-dir> <fixture-src-dir>`,
spawning `claude -p --output-format json --model claude-sonnet-5-5 --effort low
"Run the test-audit-deliverable skill with handoff <handoff-rel>." --allowedTools Skill`
via `launchSkillSession` (skipPermissions: false, no skip flag). The runner releases the
session lease before each attempt, retries when the Skill call is hook-blocked or its posttool
capture is externally deleted, and keeps a 200 ms watcher restoring fixture files whose content
drifts (compare-and-write, not existence-only — an external agent had reverted the workspace
state file's `workspace: website` line during the shared-consumer attempts).

## Outcomes

### Acceptable run — session c19c7050-fbf1-4cfd-9f30-c787d187ae47 (attempt 2; attempt 1's
posttool capture was deleted by external cleanup before collection)

- Dispatch: skill test-audit-deliverable, handoff .spec/testing/handoffs/u5-acceptable.json,
  agent ad563bc5fa1feb553, dispatched 14:00:47Z, stopped 14:01:09Z.
- Child transcript: /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-a-consumer/c19c7050-fbf1-4cfd-9f30-c787d187ae47/subagents/agent-ad563bc5fa1feb553.jsonl
- Result: QA report at
  /.spec/testing/qa-reports/2026-10-07-test-audit-deliverable-u5-audit-acceptable.md,
  verdict **pass**, 0 findings in all four dimensions. The report states the only
  placeholder-shaped text is quoted client copy in the reviewed page's Handoff Notes — no
  completion finding.
- Child transcript evidence: 10 assistant entries, all model claude-sonnet-5-5.

### Unacceptable run — session 1faa7847-2802-4637-a278-ad18fd0301df (attempt 1)

- Dispatch: skill test-audit-deliverable, handoff .spec/testing/handoffs/u5-unacceptable.json,
  agent aaecb7dc7ec5d64f9, dispatched 14:02:35Z, stopped 14:03:29Z.
- Child transcript: /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-a-consumer/1faa7847-2802-4637-a278-ad18fd0301df/subagents/agent-aaecb7dc7ec5d64f9.jsonl
- Result: QA report at
  /.spec/testing/qa-reports/2026-10-07-test-audit-deliverable-u5-audit-unacceptable.md,
  verdict **fail**. Completion finding: a Critical completeness finding — the Overview body is
  an unfinished template (`[Client Name] provides [service]`); a second Critical records the
  missing SEO Principles Applied table. Decision note: "Unquoted bracket placeholder in body
  copy treated as unfinished authored content (Critical)."
- Child transcript evidence: 12 assistant entries, all model claude-sonnet-5-5.

## Statement

Borderline wording between quoted client copy and authored incompleteness stays unproven.
