# keyword-intent recording

One real `arch-create-ia` e-commerce session (leaf keyword-intent, criterion 1). `keyword-intent.test.ts` replays it offline.

## Inputs

The same staging as the ia-spine `--case ecommerce` recording:

- `fixtures/ia-spine/ecommerce/business/` at `.spec/shared/business/`.
- `fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml` at the keywords deliverable. Its `homepage.term` is the head term the test checks.
- `fixtures/ia-spine/reads/ecommerce/run/` (`reads-plan.yaml`, `reads/`, `report.yaml`) at the competition deliverable folder.

## Files

- `handoff.json`: the handoff the resolver drafted for the `ecommerce-website` blueprint, phase `information-architecture`, route `ecommerce`. The consumer path is replaced by `<consumer>`.
- `meta.json`: capture command, `framework_revision` (the archived HEAD), UTC date, claude version, parent and child pins, session id, model usage, cost, wall time, `launch_command` (`--model claude-opus-5-5 --effort medium` for the parent), `transcript_path` (parent and child, home shown as `~`) and `deliverable_paths`.
- `result.json`: the `claude -p --output-format json` stdout.
- `transcript-child.jsonl`: the forked `arch-create-ia` child transcript, stripped in the seo-planning-spine-trim (2026-12-04) to compact tool-event form: api-request blobs and attachments dropped, tool results truncated, message text verbatim. keyword-intent.test.ts substring-scans it, so the assistant text is never touched.
- `output/`: the IA document (`ia.md`, the session's `[project].md` saved under a fixed name), `navigation.md`, `page-plan.yaml` and the execution log `log.md`, byte for byte as the session wrote them. Never hand-patched.

## Capture

From a clean committed worktree. One paid session, so it needs a run grant.

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts --keyword-intent [--evidence-root <dir>]
```

The driver archives HEAD into a consumer without the ia-spine and keyword-intent fixtures or their tests, stages the inputs above, drafts the handoff through the resolver, checks it with `validate-handoff.ts`, and runs one session. It replaces every recorded file here and keeps this README. Free checks before a launch: `validate-handoff.ts` and `inject-context.ts arch-create-ia <handoff> --page 1..10`.

## Re-record trigger

Any change to `arch-create-ia` SKILL.md, subroutines, kit, libraries or scripts, the keyword settings `merge_bands`, the e-commerce business folder, the recorded e-commerce phrases or reads, or the skill's model pin.
