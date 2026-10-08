# Brief 4 — U4: live proof for analytics fetch-docs web path (F2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-source-identity-u4

## 1. Goal

Write `.claude/workflow/scripts/run-analytics-docs-proof.ts` — a live-run driver proving the repaired `api/fetch-docs` web-search path in `arch-create-analytics-config` (review F2): a declared `ga4` lookup hits no acceptable Context7 candidate, runs the required WebSearch→WebFetch web step, and the accepted publisher row lands in `fetched_docs` output. Run by A after this lands.

## 2. Numbered acceptance criteria

The script exits 0 only when all hold; failures write the report and exit 1.

1. **Dispatch:** `launchSkillSession` `skipPermissions:false`, session pin `claude-sonnet-5-5`/`high`; a `Skill(arch-create-analytics-config, <handoff>)` dispatch is captured; `checkChildTier` passes against the skill's own frontmatter pin — read `model:`/`effort:` from `arch-create-analytics-config/SKILL.md` at runtime (it's `claude-sonnet-5-5`; keep whatever the file declares).
2. **Live Context7 search rejected:** the child transcript shows a Bash `MODE=search` call for `libraryName=ga4`/`query=property and data stream admin API` with a non-error result (recorded candidate set is third-party/tutorial wrappers — the assertion is `>=1` rejected-candidate diagnostics row in the log AND no `MODE=fetch` Bash call for a `ga4` LIBRARY_ID, i.e. no fetch of a Context7 id that wasn't accepted).
3. **Web step runs:** ≥1 WebSearch tool_use (non-missing result) for the GA4 Admin API revision, then ≥1 WebFetch with non-error content on a `developers.google.com` docs URL (or any publisher URL the agent accepted — assert a `final_url` is recorded and a WebFetch happened; don't pin the exact URL).
4. **Accepted web row lands:** the worker log's FETCHED_DOCS block (or the run's evidence section) carries a row for `ga4`/`property and data stream admin API` with `subject` (GA4 Admin v1beta identity), `source_identity`, `final_url`, `requested_version`, `served_version`, `fetched_at`, `reason`, `proof` — and that row's `source_identity` is NOT a Context7 library id of a rejected candidate. If `implementation-guide.md` exists in the deliverable dir, verify it cites the same `source_identity`/`final_url`.
5. **Command + result recorded:** report names invocation, consumer revision, transcript paths, rows found, per-check pass/fail; consumer-build/trust errors write the report verbatim and exit 1; denials recorded verbatim.

## 3. Read-first

- `.claude/workflow/scripts/run-docs-identity-proof.ts` — copy skeleton wholesale (consumer build, seeds, `runSession`, `scanTranscript`, `parseLogRows`, `evaluate`, `renderReport`, `main`, `import.meta.main`).
- `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — the repaired flow (search → reject → web step → append accepted web row → CONTINUE; only accepted Context7 candidate reaches fetch mode). The ga4 `docs:` entry declares `subject` + `version_source: literal:v1beta`.
- `.claude/skills/arch-create-analytics-config/SKILL.md` — `plan` route: `prep/analyze-requirements → decisions/container-type → api/fetch-docs → planning/generate-desired-state → output/write-deliverables`; required inputs `project_slug`, `privacy_context_path`.
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` — privacy-context required keys (`territories.operating`, `territories.targeted`, `consent_scope.regions`, `governing_law`, `clarity`, `source`, `confirmed_by`, `confirmed_at`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (new file only):
- `.claude/workflow/scripts/run-analytics-docs-proof.ts`

Interface notes:
- Handoff `mode: 'direct'`, `skill: 'arch-create-analytics-config'`, `route: 'plan'`. Inputs: `project_slug`, `privacy_context_path` (a real privacy-context.yaml you seed in the consumer — write it under `.spec/shared/business/` or wherever load-handoff reads; required keys listed above), `mode: 'plan'`, `client_name`, `website_url`, `timezone` (optional). `verified_inputs` must list every required+path input. `outputs.deliverable_dir` must cover route outputs — check whether `write-deliverables`/`outputs` declare `outputs_written` (they had none at the time of review; if parity complains, point `deliverable_dir` at `/.spec/workspaces/website/deliverables/architecture/analytics-config/<slug>`).
- Seed `.spec` state as in run-docs-identity-proof (`.spec/config.md`, orchestrator state, workspace state). The workspace `phase:` should name a phase the consumer blueprint knows — reuse `development-data-extraction-prep`-style seeding OR check which phase arch-create-analytics-config belongs to (grep the blueprint for `arch-create-analytics-config` and use that phase name). If the pretool validator doesn't check phase for this skill, keep it simple.
- Objective bounds the child: run `prep/load-handoff` + `api/fetch-docs` only (or the plan route up to fetch-docs — whichever the hook accepts; the objective text is advisory to the child, the route is what the validator checks). Instruct: perform the declared-docs preload per `api/fetch-docs`; write FETCHED_DOCS + REJECTED_CANDIDATES + FETCH_ERRORS blocks to `outputs.log_path`; stop before planning/write-deliverables unless required by route.
- IMPORTANT sequencing note for A: this script and `run-docs-identity-proof.ts` share `CONSUMER_ROOT` (`createAcceptanceConsumer` deletes + rebuilds the whole folder). They must never run concurrently; the flock serializes the rebuild but a concurrent run would wipe seeds. A runs them serially — that is not your concern beyond keeping `assertSeedsIntact`-style guards.

## 5. Do-not

- Do NOT run the proof yourself — consumer builds from `git archive HEAD`; A runs it after commit.
- Do NOT stub Context7, WebSearch or WebFetch.
- Do NOT touch fetch-docs.md, the SKILL.md, the contract, or the existing proof script.
- Do NOT weaken assertions for pass-ability: the child must reject the recorded third-party GA4 candidates and reach the web step; a run that fetches a Context7 id it never accepted is a FAIL, not a shape tweak.
- Mismatch → return it with evidence.

## 6. Ordered steps

1. Read all read-first files.
2. Write the driver (~450–550 lines; reuse everything from the sibling script).
3. `bun run hooks:typecheck` clean.
4. Self-review assertions vs criterion list; fill report lines.
5. Commit `docs-identity: live analytics fetch-docs web-path proof driver`.

Advisory: ~1 file, under 40 turns.

## 7. Commands

```bash
bun run hooks:typecheck
AKROGON_BASE=09f8b8047 bun run hooks:parity && bun run contracts:verify
```

(`bun install --frozen-lockfile` first if node_modules missing. Do NOT run the proof script.)

## 8. Done-when, evidence and report

Script written, typechecks clean, commands pass with pasted output, report states asserted checks and what's left to live data.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
