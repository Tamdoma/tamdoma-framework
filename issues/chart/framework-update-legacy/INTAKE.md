# Intake: framework-update-legacy

## Scope

Handed chart of the session (signposts Taken 1, original in issues/chart/verify-red-tests/forks/signposts.md): #780, #781, #783, the legacy-to-snapshot crossover for a consumer whose framework copy predates the release branch. Destination and grouping are written after the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#780
- GitHub: Tamdoma/tamdoma-framework#781
- GitHub: Tamdoma/tamdoma-framework#783
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#780

# Legacy admin-fetchmerge SKILL.md survives the update and still merges tamdomasource/main with full history, bringing in .github/workflows/release-branch.yml, which blocks git push without the workflow scope

Source: Tamdoma/tamdoma-framework#780
URL: https://github.com/Tamdoma/tamdoma-framework/issues/780

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

A consumer with a pre-release framework copy ran `/admin-fetchmerge`, as the transition note in `.claude/workflow/orchestrator.md` ("run your previous updater one last time before this release") directs. The legacy SKILL.md step 2 runs `git merge tamdomasource/main --allow-unrelated-histories`.

- The merge brought in about 44,800 files and 12,000 commits of framework history (issues/, learnings/, shared/, integrations/, reports), with 205 conflicts (200 under `.claude/`).
- It included `.github/workflows/release-branch.yml` and 5 history commits touching `.github/workflows/`. `git push origin main` was then rejected: `refusing to allow an OAuth App to create or update workflow .github/workflows/release-branch.yml without workflow scope`. Deleting the file in a new commit does not help, because GitHub checks every pushed commit. The consumer had to rebuild the merge as a single-parent snapshot commit without the history.
- After a later `bun run framework:update`, `admin-fetchmerge/SKILL.md` is listed as `unresolved-retired` and kept, so the old merge-main instructions stay invocable in the consumer.

## Location

`.claude/skills/admin-fetchmerge/SKILL.md` (legacy consumer copy, step 2), `.claude/workflow/orchestrator.md` transition note, `tamdomasource/main` `.github/workflows/release-branch.yml`.

## Reproduction

1. Consumer with a framework copy from before the release branch (no `.claude/installed-release`).
2. Run `/admin-fetchmerge` as documented.
3. Resolve conflicts and `git push origin main` with a token lacking `workflow` scope: rejected.
4. Run `bun run framework:update --check`: `unresolved-retired: .claude/skills/admin-fetchmerge/SKILL.md`.

## Expected behavior

The transition path never merges `main` (framework history and CI) into a consumer, and the retired legacy skill stops being invocable after the update.

## Urgency

Every older consumer following the transition note can end up with framework CI and history in its repo, and a blocked push. Workaround: rebuild the merge commit as a single-parent snapshot without `.github/`, then delete `admin-fetchmerge/` by hand.

## Suspected cause

Agent view. The legacy SKILL.md is a consumer-side file the release no longer ships, so the updater keeps it (`unresolved-retired`), and its text targets `tamdomasource/main`, not `release`. #250 stripped the workflow from the release snapshot only; `main` still carries it.
Files read: consumer `.claude/skills/admin-fetchmerge/SKILL.md`, release `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (forward shim), `.claude/workflow/orchestrator.md`, `git ls-tree tamdomasource/main .github`.
Not inspected: how the updater decides to keep vs remove retired skill folders on a markerless consumer.
Related reports: Tamdoma/tamdoma-framework#250 (workflow in release snapshot, closed; this is the main-merge path), #107 (legacy transition failures, closed), #255 (retired files kept on markerless adoption, closed). Searched Tamdoma/tamdoma-framework, all states, "fetchmerge", "release-branch.yml workflow", limit 6.

## Source: Tamdoma/tamdoma-framework#781

# First framework:update on a markerless consumer still refuses every pre-release framework file as unmatched-overlap (378 refusals on release b47623a), with no flag to adopt them

Source: Tamdoma/tamdoma-framework#781
URL: https://github.com/Tamdoma/tamdoma-framework/issues/781

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

On a consumer with a framework copy from January 2026 (no `.claude/installed-release` marker), the release updater (`run-factory-update.ts` from `tamdomasource/release` b47623a0343819b99223740f501c739aa2b1e5a2) run with `--check` printed 378 `refusal: <path> unmatched-overlap` lines and exited 1. Examples: `.claude/settings.json`, `.claude/schemas/skill.schema.yaml`, `.claude/agents/README.md`, 58 files under `.claude/skills/dev-build-astro/`, 54 under `arch-create-analytics-config/`.

The refused files are old framework versions. Their blobs are absent from the release's shipped set, and the only local edits were the framework's own `tamdoma-` to prefix renames. `--overwrite` does not clear refusals, so the only way forward was a full git merge of the framework.

## Location

`bun run framework:update` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `planUpdate` markerless branch, lines ~370-386 in release b47623a).

## Reproduction

1. Consumer whose framework predates the release branch, no `.claude/installed-release`.
2. Fetch `tamdomasource`, extract `run-factory-update.ts` and `root-files.ts` from `tamdomasource/release`, run with `--check` from the consumer root.
3. Hundreds of `unmatched-overlap` refusals, exit 1.

## Expected behavior

A supported adoption path for markerless consumers whose framework files are older framework versions, for example an explicit adopt or overwrite option for owned paths.

## Urgency

Blocks the snapshot updater for every consumer older than the shipped-history window. Workaround: merge the framework by hand (see the related report on legacy fetchmerge), after which the updater runs clean.

## Suspected cause

Agent view. In the markerless branch, a path that differs from the incoming release and whose blob is not in `shipped` is refused. `shipped` only covers release-branch history, so pre-release framework copies can never match, and refusals are hard stops not affected by `--overwrite`.
Files read: release `run-factory-update.ts` (`planUpdate`, refusal handling, `--overwrite` path), `admin-factory-update/SKILL.md`.
Not inspected: how far back the `shipped` set reaches.
Related reports: Tamdoma/tamdoma-framework#107 (same refusals, 614 lines, closed; this is a recurrence on a later release), #565 (consumer value never shipped, closed, different path). Searched Tamdoma/tamdoma-framework, all states, "unmatched-overlap", "markerless adoption", limit 6.

## Source: Tamdoma/tamdoma-framework#783

# Retired legacy skill folders stay after framework:update, and the skill registry prints 23 registry-argument-kind-invalid warnings on every Skill dispatch and handoff-resolver run

Source: Tamdoma/tamdoma-framework#783
URL: https://github.com/Tamdoma/tamdoma-framework/issues/783

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

After moving a legacy consumer to the snapshot updater (merge, then `bun run framework:update` to release b47623a0343819b99223740f501c739aa2b1e5a2), every `Skill` call and every `bun .claude/hooks/infrastructure/handoff-resolver.ts draft ...` printed the same 23 lines, for example:

```
[tamdoma][WARN][registry-argument-kind-invalid] Skill has missing or invalid argument-kind frontmatter. path=.claude/skills/admin-fetchmerge/SKILL.md
```

Paths: admin-clear-gates, admin-clear-routing, admin-contribute, admin-correction, admin-create-issue, admin-fetchmerge, admin-pre-update-check, admin-resume, admin-review-handoff, admin-verify-checksums, arch-audit-robustness, arch-create-local-business-ia, arch-create-local-business-wireframe, arch-design-serverless-product, arch-review-systems, cast-broadcast-framework-update, dev-build-cloudflare, dev-build-embeddable-widget, dev-build-sveltekit, meta-distill, test-review-code, test-web-e2e, write-local-content. None ship in the release. The updater listed 8 `unresolved-retired` files and removed none of these folders.

## Location

`bun run framework:update` retired-path handling; skill registry load in `.claude/hooks/infrastructure/skill-registry.ts` (via `pretool-skill.ts` and `handoff-resolver.ts`).

## Reproduction

1. Legacy consumer with old skill folders, migrated as above.
2. Run any Skill or `handoff-resolver.ts draft`.
3. 23 WARN lines each time. Frequency: every dispatch.

## Expected behavior

Skill folders that the framework once shipped and the release dropped are removed (or the updater lists them for removal), and dead skills do not show up as registry warnings and as invocable skills.

## Urgency

No functional break seen, but every hook output carries the noise, and retired skills (for example admin-fetchmerge) stay invocable. Workaround: delete the folders by hand.

## Suspected cause

Agent view. These folders came from a pre-release framework copy, so their blobs are not in the shipped set and the updater neither owns nor retires them (same family as #255). The registry then scans every folder under `.claude/skills/`.
Files read: hook output, `run-factory-update.ts` retired-path planning, release tree listing.
Not inspected: whether registry warnings are meant to be shown on every dispatch.
Related reports: Tamdoma/tamdoma-framework#255 (retired files kept on markerless adoption, closed; recurrence on a later release), #781 (markerless refusals, open). Searched Tamdoma/tamdoma-framework, all states, "unresolved-retired", "argument-kind warning", limit 6.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

- No other open or closed leaf `sources` or chart intake provenance holds #780, #781 or #783 (grep 2026-11-21). The session grouping in issues/chart/verify-red-tests/INTAKE.md names them for this chart.
- No seed carries an `## Operator decision (...)` section.
- Consumer evidence on this machine: "/home/ivan/Work/personal/MDConsultingNY/New Beauty Company Aesthetics Academy" (read only, signpost 6a).
- Earlier operator locks on this surface: Q6 (issues/closed/framework-update-snapshot/snapshot-updater/design.md, Transition) and Q37 (issues/closed/update-ownership/file-ownership/design.md, Markerless rules); earlier operator answer issues/chart/legacy-update-adoption/forks/first-adoption.md and shim-arguments.md (2026-10-01).
