# Implementation report: homepage-keyword-route

Base: `459d6bd26e30fc899e68ce3d870e701a2c6c680c` (origin/main)
Head: `f78458110adc5ea394b0e5d5e86b9bf241fea5bc` "Add a homepage-only keyword route with no service volumes"

Refresh: fetched origin at pass start and before verify. Branch head was already at origin/main (0 ahead, 0 behind) both times, so no rebase moved the branch. Prior base = new base = `459d6bd26e30fc899e68ce3d870e701a2c6c680c`; prior head at refresh = `459d6bd26e30fc899e68ce3d870e701a2c6c680c`, new head = `f78458110adc5ea394b0e5d5e86b9bf241fea5bc`. AKROGON_BASE unchanged.

## Changed files

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `homepage_only` optional in plan and phrases shapes, `category` optional on a service; `ideasTasks` and `cutIdeas` branch on it (no ideas, candidates `terms: []`, region-only volume tasks); `buildPhrases` takes `Groups | null`, skips the record/city volume requirement, writes record-phrase services with null volumes and category in record/plan order, record-phrase main keywords, and `homepage_only: true`; `runCli` gains an optional bare boolean flag list.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`: `--homepage-only` boolean flag on any route, recorded as `homepage_only: true` in plan.yaml.
- `.claude/skills/arch-research-keywords/scripts/build-phrases.ts`: a homepage plan passes null groups and reads neither candidates nor groups.
- `.claude/skills/arch-research-keywords/scripts/cut-ideas.ts`: header note for the homepage cut.
- `.claude/skills/arch-research-keywords/SKILL.md`: `homepage_only` handoff input, flag mapping, when a walk uses the mode, record-order reads, conditional validation line.
- `subroutines/prep/local-offerings.md`, `subroutines/discovery/keyword-volume.md`, `subroutines/mapping/group-terms.md`, `subroutines/output/write-phrases.md`: the homepage skip/pass-through at each step, per plan.md Docs affected.

No test file changed. No new test: criteria 1-2 take the recorded run, criterion 3 the kept tests (plan.md Criterion proofs).

## Criterion proofs (all on head f78458110a unless noted)

Criterion 1 and 2, recorded run:

```text
$ plan-keywords --homepage-only: exit 0
ideas tasks: 0
$ cut-ideas (homepage): exit 0   (candidates: 0, volume tasks: 1, region phrases only)
$ build-phrases (homepage, no groups file): exit 0
homepage phrases: 3 offices x 12 services, region Western New York
$ plan-reads (homepage phrases): exit 0
plan-reads: main office reads first 10 services in record order, 11th is service_limit
$ plan-keywords (full): exit 0
$ cut-ideas (full): exit 0
$ build-phrases (full): exit 0
full rewrite: max terms 80, grouped volumes present, ants main_keyword ant exterminator
RECORDED RUN PASS: criteria 1-2
check criteria-recorded-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/homepage-keyword-route/implementation/check-criteria-recorded-head-1797272237831-3415659.log
```

The same run pre-commit on the identical tree also passed: `check criteria-recorded: 0 .../implementation/check-criteria-recorded-1797272197761-3411973.log`.

Proof fixture correction, beside criterion 1: old command `akrogon run-check --name criteria-recorded -- bun .../recorded-run-homepage.ts` with category bullets `- Wasps`, `- Bees`, `- Ants`, `- Bed bugs`; new command is the same invocation, with the script's bullets changed to the exact record titles `- Wasp Removal`, `- Bee Removal`, `- Ant Control`, `- Bed Bug Exterminator`. Reason: the existing parser attaches a category only when a bullet's name equals a record title, so the short names produced duplicate-slug offerings (16 instead of 12) and the script failed on `ants: head_term ant control, expected record phrase ants` (`check criteria-recorded: 1 .../implementation/check-criteria-recorded-1797272186827-3411571.log`). No assertion in the script changed. Guard evidence: that failing run shows the unchanged assertions still catch a wrong head term and category, and the plan-stage red run (`check criteria-red: 1`, flag refused at base) still stands as the before state.

Criterion 3, kept tests:

```text
29 pass
132 filtered out
0 fail
check criteria-kept-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/homepage-keyword-route/implementation/check-criteria-kept-head-1797272242856-3415903.log
```

Command: `bun test keyword-duplicates.test.ts keyword-intent.test.ts && bun test ia-spine.test.ts -t "stage 2: phrases"`, exit 0 on head f78458110a. The same command passed pre-commit (`check criteria-kept: 0 .../implementation/check-criteria-kept-1797272203226-3412221.log`). Both run-check outputs note a held `sleep` process stopped at scope exit; exit stayed 0.

Criterion 4: SKILL.md read by the implementing seat. It names the mode in frontmatter (`homepage_only` input), the Dispatch paragraph (when a homepage-only walk uses it, no ideas/grouping/service volumes, region phrases keep volume, competition reads take services in record order, a later full run rewrites phrases.yaml) and the conditional validation line. The reviewing seat reads it per plan.md.

Extra checks: `bun run skills:typecheck` green on the pre-commit tree (`check skills-typecheck: 0 .../implementation/check-skills-typecheck-1797272227657-3415040.log`).

Verify on the committed head:

```text
verify setup: 0 .../implementation/check-setup-1797272245946-3420127.log
verify cheap: 0 .../implementation/check-cheap-1797272254681-3420127.log
verify leaf f78458110adc5ea394b0e5d5e86b9bf241fea5bc: green
```

Wall time: setup and cheap logs span 2026-12-14 19:17:25 to 19:17:34 +01:00. No slow or live runs; no paid calls.

## Known limitations

- The non-local homepage pick is implemented (flag accepted on any route, existing null-volume ordering kept) but unproven here, per plan D1; criterion 1 is local-scoped.
- The fixture region answer rows carry null search_volume, so the recorded run proves the region pick and covers_all flag, not a region volume value. A missing region row still stops `ANSWER_MISSING` through the unchanged `requiredVolume`.
- Pins and main_keyword pins do not change head terms or main keywords in homepage mode (plan D4, by design).
- No live or paid DataForSEO call ran in this leaf; all answers are replayed fixture files.
