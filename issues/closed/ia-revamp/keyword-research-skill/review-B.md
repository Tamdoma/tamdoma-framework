# Review B: keyword-research-skill

Date: 2026-11-15. Phase: check.review. Verdict: **fix**.

- Base: `c2833016706f26ca6b2e2e1b762e5657102f379e`.
- Reviewed head: `20792bc3bdd4dc56368d1a8ce6875c5c14eb8681`.
- Initial blind review of the whole diff. No peer review read, no peer contacted, no code changed or committed.

## Fixes

### B-F1: First targeted office run fails because its nested output directory is never created

Location: `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts:24-26`, reached from `subroutines/targeted/select-office.md:10-14`.

Realistic source: an operator selects the declared `targeted` route for the existing Buffalo fixture office `niagara-falls-ny`. The handoff grants `outputs.deliverable_dir` as the existing keywords directory. `pretool-skill.ts:515-529` creates that declared directory and the log parent only. The targeted subroutine then calls `plan-keywords.ts` with `--out <deliverable_dir>/targeted/niagara-falls-ny`. Neither the subroutine nor the CLI creates this new nested run directory. `writeAtomic` opens its temporary plan file directly and throws ENOENT.

Consequence today: the first targeted office reread fails before writing a plan or making a keyword read, so it cannot reach the merge. This breaks brief criterion 8's targeted office reread and plan D2/D12. The existing criterion-8 test supplies edited entries directly to the merge and never runs the targeted planner with a fresh nested destination, so it remains green.

Reproduction used the committed Buffalo business folder and both committed real location-list recordings. It created only the outer keywords folder, matching the hook, and used `TAMDOMA_TEST_SPEC_ROOT` to keep all outputs under a fresh `$TMPDIR` directory. The exact product command was:

```bash
bun .claude/skills/arch-research-keywords/scripts/plan-keywords.ts --business .claude/hooks/tests/fixtures/ia-spine/buffalo/business --route local --serp-list integrations/tests/fixtures/dataforseo/locations-us.json --ads-list .claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json --out /.spec/workspaces/website/deliverables/architecture/keywords/targeted/niagara-falls-ny --office niagara-falls-ny
```

Kept red evidence, read back through `akrogon log`:

`check review-b-targeted-path: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-review-b-targeted-path-1794779747902-881845.log`

Short excerpt: `ENOENT: no such file or directory, open '.../keywords/targeted/niagara-falls-ny/plan.yaml.tmp-881913'`, at `writeAtomic` and `plan-keywords.ts:25`.

Control: the identical command succeeds when only the missing nested directory is created beforehand. This isolates directory creation as the cause without changing product code.

`check review-b-targeted-control: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-review-b-targeted-control-1794779842753-884195.log`

Repair: make the planner create its output directory after successful planning/validation, before the first write. Keep the existing no-output-on-invalid-plan guarantee. Add the smallest CLI regression for the real targeted command on a fresh nested output directory, showing red before and green after. No new model or API proof is needed to reproduce this filesystem defect.

## Verification and criteria

Read the brief, design, full plan and implementation notes, implementation report, skill references, grounding index, skill/workflow area entry points, skill-shape contract and handoff/input-manifest contracts. Inspected scripts, settings, all route procedures, business-facts changes, three blueprints, registration/generated indexes, capture driver, recordings and stage-2 tests. No AREA.md is changed or deleted, so no changed-area path listing applies. No lesson line is removed by this diff.

Existing evidence was reused because the reviewed head has the same tree as the verified implementation head `9133bcfb461a218d914df2949780bf2cbf816af0`: `aac434451a3bcfdf3e404d51d813025c31622b08`. The last commit adds trailers only. Planned commands were not filtered, skipped or disabled after planning. Read back the following kept logs with `akrogon log`:

| Proof | Evidence | Judgment |
|---|---|---|
| IA spine, all stages and route replays | `implementation/check-spine-rebased-1794779520871-858820.log` | 28 pass, 0 fail. Criteria 1-7 and 9 have their planned observations. The merge portion of criterion 8 passes, but B-F1 exposes the missing targeted-planning case. |
| Seven planned blueprint suites | `implementation/check-blueprint-suite-1794779534295-860058.log` | 92 pass, 0 fail. Phase position, routes, schema and existing workflow interactions pass. |
| `bun run hooks:verify-libraries` | `implementation/check-verify-libraries-rebased-1794779534604-861335.log` | Green. |
| Merged business-facts reader and lane | `implementation/check-business-facts-rebased-1794779536465-861412.log` | 66 pass, 0 fail. |
| Required configured cheap check, run through `akrogon verify` | `implementation/check-cheap-1794779561385-862597.log` | Green on the identical tree, including contracts, skill scan, typechecking and lint. No configured check is waived or recorded as blocked. |

Read the recorded deliberate-break outputs under `implementation/check-red-*.log`. C1/C3/C6 sometimes stop at an earlier assertion, which still detects the same violation. The C4 reported-volume violation is red and its control is green, as the plan requires. These are implementation validation edits that were discarded, not current unresolved red checks. There is no proof-command substitution to judge.

The only new runs in this review are B-F1's narrow red and control. Each ran the configured locked install before dependency-using proof. Both temp roots were removed by EXIT traps on success and failure. No full check rerun was warranted on this unchanged head. The red is caused by this leaf's new targeted CLI path, so the unrelated-base-red retry rule does not apply.

## Recording freshness and grant audit

The three current recordings pin `claude-opus-5-5`, medium effort, and contain real child transcripts, admitted handoffs and saved output. Compared their source revisions with HEAD for the skill tree, case business folders and keyword/volume/location contracts. Only the rebased trust-record additions differ. Those records are not read by the planning or grouping procedures. The recorded tool calls do not read trust.yaml, and the current plan/candidates replays remain equal. The implementation report's decision not to re-record for these unrelated trust additions is sound. No changed helper or fixture lacks a current required proof run.

Read all five capture logs and matched their run IDs to `issues/timings.jsonl`: Buffalo success, national pre-launch dirty-tree refusal, national success, e-commerce success, Buffalo re-record success. The refusal reached neither a model session nor DataForSEO and has a completed check line. All successful capture logs record consumer/evidence-root absence and zero remaining trust entries. No abandoned capture requiring recovery was found among these launches.

The leaf explains four paid model runs against a repeat bound of three. The fourth has a warning before launch and re-records Buffalo after the integration-path fix. This warned repeat overrun is information, not a Fix. Current saved manifests total $0.54 and six requests: original Buffalo $0.36/four, national $0.09/one, e-commerce $0.09/one. Buffalo's re-record adds zero requests and $0 through saved-answer reuse. Its meta includes the seeded original manifests, so its $0.36/four must not be counted twice. The reported approximately $3.02 model cost is consistent with the original and current capture metadata. No unexplained paid activity or stop-bound breach found. This review launched no covered operation and consumed no grant.

## Documentation judgment

The new skill and route documents describe the behavior reviewed above. Blueprint phase bodies, phase indexes, handoff sections and skill registration are updated. The documented targeted preparation is incomplete as B-F1 shows. No other blocking documentation or index consequence was established. The reported hub-recomputation limitation is explicitly retained by plan N6 and logged by the merge, so it is not a new finding.

## Nits

None held.

## Operator actions

None.

## Test-Change trailer judgment

Applied the installed akrogon `src/test-files.ts` path rule. The exact trailers in `c283301670..HEAD` are listed below by commit. The stage-2 test/stages additions cite brief criteria 1-9 and leave earlier assertions in place. Capture-tool and README additions add no old expectation. Saved route outputs come from the recorded real runs required by D14 and the brief. Buffalo replacement trailers identify the real integration-path error and the required re-record after its fix. The coverage-table trailer cites the generated skill registration. These sources justify the changes. No unsupported existing assertion, fixture or recorded-output correction found. Rebasing preserved main's trust assertions and data, and the current runs postdate the merged test/helper changes.

### be1c6ffcd5

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts added the stage 2 phrases cases (criteria 1-9) and extended the header comment; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json added the stage 2 phrases row (brief criterion 9: the phrases stage of the IA spine)
```

### bef64aae36

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md added the stage 2 phrases section; no existing expectation changed
```

### f3a60790b7

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts new U4 capture driver for the phrases recordings (plan D14); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/keyword-ideas-3949e23753bc1a9d.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/keyword-ideas-4a262def34f57332.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/keyword-ideas-af7a3468ef44c167.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261115T213710.979-b94039b9.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261115T213732.802-69318d29.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/search-volume-c8f91d8733d9d541.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/meta.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/candidates.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01VyhsZfYF9YCZDeCwwVJkR2.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01VyhsZfYF9YCZDeCwwVJkR2.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-abcb125d8352614d0.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/claude-result.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/draft-report.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/handoff.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/operator-values.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/session.json recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/transcript-child.jsonl recorded output of a real arch-research-keywords run (plan D14, criterion 1); no existing expectation changed
```

### 458ea74254

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/answers/keyword-ideas-ac97a2907b3317c0.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/answers/manifest-20261115T214147.712-33168f82.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/meta.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/candidates.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/groups.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/log.md recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/phrases.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/run/plan.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/posttool-toolu_012nQeWuoo3TAZzZ8YyyrKsp.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/pretool-toolu_012nQeWuoo3TAZzZ8YyyrKsp.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/captures/subagentstop-afe8388f099af505a.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/claude-result.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/draft-report.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/handoff.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/operator-values.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/session.json recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/national/session/transcript-child.jsonl recorded output of a real arch-research-keywords run (plan D14, criterion 5); no existing expectation changed
```

### ca07f6d71b

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/answers/keyword-ideas-ef02d4f707b2302a.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/answers/manifest-20261115T214424.061-e3acfe6c.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/meta.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/candidates.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/groups.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/log.md recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/run/plan.yaml recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/posttool-toolu_0119e2akomTw45HC2huveWQF.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/pretool-toolu_0119e2akomTw45HC2huveWQF.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/captures/subagentstop-ad10508422bb525f0.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/claude-result.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/draft-report.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/handoff.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/operator-values.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/session.json recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce/session/transcript-child.jsonl recorded output of a real arch-research-keywords run (plan D14, criterion 6); no existing expectation changed
```

### 9133bcfb46

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261115T214707.476-a542d938.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-20261115T214716.257-5e952377.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/meta.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01An1733RHLrNqp7S3v3PrVj.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/posttool-toolu_01VyhsZfYF9YCZDeCwwVJkR2.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/pretool-toolu_01An1733RHLrNqp7S3v3PrVj.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-a8b80e542021b534f.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/captures/subagentstop-abcb125d8352614d0.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/claude-result.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/draft-report.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/handoff.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/session.json re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/session/transcript-child.jsonl re-recorded from a real arch-research-keywords run after the subroutine fix 15618c20f4 changed a model-facing input (plan D14, criteria 1-4)
```

### 20792bc3bd

```text
Test-Change: .claude/hooks/tests/context-loading-coverage.md generated row for the new arch-research-keywords skill, regenerated by the repo's coverage generator in c2b371797e (U2); no existing row changed
```

## Phase handoff

Verdict `fix`; request `check.repair` for B-F1. The phase command result, not this request, determines movement.

`akrogon phase keyword-research-skill check.repair --slot B --verdict fix` exited 0 and printed `moved check.repair`.

## 2026-11-15 check.repair

Starting head `20792bc3bdd4dc56368d1a8ce6875c5c14eb8681`. Read both initial reviews: B-F1 is the only Fix; A has no Fix or operator action. No repeated repair round applies.

B-F1 reproduction commit: `f0a83fa29` adds one CLI regression using the committed Buffalo records and real saved lists. It makes a fresh nested targeted output path without precreating it. Product fix commit: `02ca8b644` adds recursive output-directory creation after successful plan/task construction, before either atomic write. This preserves the validation-before-writing contract. Examined every `writeAtomic` caller: the planner is the first run-folder writer; cut/build use that planned folder, and merge writes an existing phrases file. The shared writer needs no change.

Evidence (all read back with `akrogon log`):
- `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-f1-red-1794780030277-890253.log`: one failure, ENOENT at plan.yaml's temporary file, on the unchanged reviewed product.
- `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-f1-green-1794780048928-891531.log`: the same regression passes after the two-line fix.
- `check repair-b-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-spine-1794780055469-891668.log`: 29 pass, 0 fail. Includes the planned proof written by A, all three route replays, invalid-area no-write, towns and targeted merge. The reproduction is the only test B adds. Existing expectations are unchanged.

Plan D14 names plan-keywords.ts as a model-facing input with any change as the re-record trigger. Although the output content is unchanged, B will replay all three planned captures on the committed fixed script, under the existing grants. This is the original planned live action, with the same command, fixtures, identity, targets and cleanup, rather than a new targeted model run.

### Repair grant count lines

Prior use, from implementation/report.md and checked against timing rows/capture logs in review: four paid recorded skill runs, DataForSEO $0.54 / six requests. The earlier dirty-worktree refusal reached no paid stage. No use from the red/green/spine checks.

Grant comparison for each capture: grants[1], recorded arch-research-keywords skill run on the named Buffalo/national/e-commerce fixture, harness login, claude-opus-5-5 medium; grants[0], keyword-ideas/search-volume through integrations/dataforseo, api.dataforseo.com, framework DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD consumed only by the process. The exact driver, saved-answer restart and authenticated local cleanup/absence checks are unchanged. No grant stop_line is crossed. `akrogon status` has no Missing line. Configured setup runs under the install lock first.

Count line 5, before launch: grants[1], bound 3 recorded skill runs, 4 used so far, unit run. **Warning: run 5 exceeds the repeat-count bound; continuing under lifecycle grant reuse for the required re-record.** grants[0], bound $3.00 / 100 requests, $0.54 / 6 used so far. Fixture Buffalo; expected saved-answer reuse at $0. Command: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo`, through run-check repair-b-capture-buffalo after locked setup. Pending result.

Count line 5, after launch: exit 0, run `cb404794-58a7-4dbe-86bc-2bacaf1ce69b`, session `fcda8b38-647b-4db4-9641-b9a00ce3a63f`, model cost $0.8424492, wall 149141 ms, source `02ca8b6446`. New DataForSEO manifests have $0 / zero attempts. Totals: 5 model runs; DataForSEO $0.54 / 6 requests. Consumer/evidence-root absence true, trust entries zero. `check repair-b-capture-buffalo: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-capture-buffalo-1794780265604-893572.log` (read back with akrogon log). Recording committed with one Test-Change trailer per modified/deleted old fixture file.

Count line 6, before launch: grants[1], bound 3 recorded skill runs, 5 used so far, unit run. **Warning: run 6 exceeds the repeat-count bound; continuing under lifecycle grant reuse for the required re-record.** grants[0], bound $3.00 / 100 requests, $0.54 / 6 used so far. Same grant comparison as line 5, national synthetic fixture, expected saved-answer reuse at $0. Command: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case national`, through run-check repair-b-capture-national after locked setup. Pending result.

Count line 6, after launch: exit 0, run `48cd9c84-9fb1-4630-8f1a-63c1157b4b0e`, session `fa3e1bf1-1af8-4bb3-abb5-a279789f42e8`, model cost $0.7294163, wall 128124 ms, source `75e6a69d1`. New DataForSEO manifest has $0 / zero attempts. Totals: 6 model runs; DataForSEO $0.54 / 6 requests. Consumer/evidence-root absence true, trust entries zero. `check repair-b-capture-national: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-capture-national-1794780444854-897738.log` (read back with akrogon log). Recording committed with a source trailer for every changed fixture path, new or old.

Count line 7, before launch: grants[1], bound 3 recorded skill runs, 6 used so far, unit run. **Warning: run 7 exceeds the repeat-count bound; continuing under lifecycle grant reuse for the required re-record.** grants[0], bound $3.00 / 100 requests, $0.54 / 6 used so far. Same grant comparison as line 5, e-commerce synthetic fixture, expected saved-answer reuse at $0. Command: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case ecommerce`, through run-check repair-b-capture-ecommerce after locked setup. Pending result.

Count line 7, after launch: exit 0, run `e60f6b99-00b8-4ea3-bd1c-53d3344425ea`, session `6e028ab7-c6e2-454e-9847-53d3cadd705b`, model cost $0.7579142, wall 131123 ms, source `9d50d504c`. New DataForSEO manifest has $0 / zero attempts. Totals: 7 model runs; DataForSEO $0.54 / 6 requests. Consumer/evidence-root absence true, trust entries zero. `check repair-b-capture-ecommerce: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-capture-ecommerce-1794780611773-903914.log` (read back with akrogon log).

This repair used three recorded skill runs, each warned beforehand, with $2.3297797 new model usage and no new DataForSEO requests/spend. Existing answer manifests are seeded into captures and remain cumulative in meta; they are not charged twice. The refreshed recordings are genuine captures, not hand-patched expectations. Added source trailers cover changed, removed and newly generated fixture paths; a trailer-only commit supplies the new Buffalo manifest/capture paths.

### Repair outcome and proof freshness

Repaired B-F1 with reproduction commit `f0a83fa294` and product commit `02ca8b6446`. Planned model stages were refreshed in `75e6a69d1c` (Buffalo), `9d50d504ca` (national), and `2866621dbb` (e-commerce); `69d408c764` adds source citations for the newly created Buffalo capture/manifest paths. Every recording's source revision includes the repaired script. Later recording/citation commits do not change the skill, business inputs, settings or provider contracts.

Final committed head: `69d408c76404306afa6c69e50b438fae562dfddd`.

`check repair-b-spine-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-repair-b-spine-final-1794780652310-918547.log`, read back through `akrogon log`: 29 pass, 0 fail, on this final committed head and all three fresh recordings. This reruns every done-criterion proof affected by the planner, shared test file or regenerated recordings. The unchanged blueprint suite and library/business-facts checks retain their earlier green evidence because their code, commands and inputs are unchanged. No proof command changed, and no test expectation was hand-edited. Required checks are running through `akrogon verify` on the committed head before the merge move. No merge_checks command was run.

No documented behavior changed beyond making the already documented targeted procedure work with its fresh run folder. No doc/index rewrite is needed. The tree is clean and the product/test diff passes whitespace checks. No operator action or item for A remains. B holds no reusable Nit to record.

Final required verification: `akrogon verify` exited 0 and printed `verify leaf 69d408c76404306afa6c69e50b438fae562dfddd: green`. Kept configured command evidence: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-cheap-1794780715091-920407.log`, read back with `akrogon log`. No check was skipped, waived or marked known-red. The verification terminal exited normally and was removed. Earlier deliberate-red reproduction is resolved by the final green suite.

B-F1 is repaired and verified. Repair verdict: ready. Handed to A: none. Operator actions: none. Request merge.

`akrogon phase keyword-research-skill merge --slot B` printed `moved merge`. Next: merge-issue keyword-research-skill slot=B phase=merge.

## 2026-11-15 merge: red wake

Attempt `c4cee079-b517-49f5-b373-cabfb92a8493`; applied top and tested head `69d408c76404306afa6c69e50b438fae562dfddd`; recorded rebase target/base `c2833016706f26ca6b2e2e1b762e5657102f379e`. The command already applied the top. Worktree is clean and HEAD equals top. B performs no fetch, rebase or push.

Initial land verify pass `90112ec6-232c-49e6-b519-a40bf96ed759` completed normally red. Configured failing command exactly: `bun run framework:verify` (name verify, exit 1), launched by `akrogon verify --attempt c4cee079-b517-49f5-b373-cabfb92a8493`. Kept log, read through `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-verify-1794781347179-933886.log`.

Failure: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. At `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`, `LESSONS.md must no longer name the fixed-list history file`, Expected false, Received true. hooks:selftest ended with its own summary: 5276 pass, 9 skip, 1 fail. The full command completed its core stage and exited 1, rather than being killed or crashing. Narrow reproducing command for A if needed: `bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts`.

Cause judgment before retry: no cause in this leaf's diff. `git diff c283301670...HEAD -- learnings package.json tsconfig.skills.json .claude/hooks/tests/skills-typecheck-switch.test.ts` is empty. The test and history are identical on base and HEAD. Both already have the Applied history, but the current committed LESSONS.md still has the fixed-list line. This is separate from the keyword feature and its repaired targeted planner. The required unchanged-head retry is next; no code or expectation is changed.

Unchanged-head retry: `akrogon verify --attempt c4cee079-b517-49f5-b373-cabfb92a8493` exited 1, completed pass `ca7b4da1-9257-448c-bc7f-2203f8e26d77`, setup 0, on the same head/tree. The exact failing command remains `bun run framework:verify`. Kept retry log, read through `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-verify-1794782076331-1244777.log`. Its only real failed test title is the same fixed-list lesson retirement test; Expected false, Received true. Both stages completed: cheap exit 0, core exit 1. The apparent variant-parity FAIL messages are deliberate negative fixtures; each ends in PASS fixture expected failure and is not an additional defect. The retry was not killed, timed out or crashed. No files changed. The required known-red comparison follows on the same head, through `akrogon verify --attempt c4cee079-b517-49f5-b373-cabfb92a8493 --known-red`.

Found earlier merge receipts on the exact compared base c283301670: `bd0d39c4-8429-44e8-a346-f09aa46a1a4a` and `566611a7-a6bd-41e5-8c64-ac14a5ef1ca0`, both already naming the lesson failure. These support the cause judgment but do not replace this attempt's required comparison. The merge helper only re-removes lines retired inside a leaf range, so it does not rewrite this base's already-active entry. No test expectation or lesson line is changed by B.

Seed-issue lifecycle lookup completed while the required base comparison runs. Routing: root akrogon.yaml `issues_repo: Tamdoma/tamdoma-framework`. Both read-only gh lookups succeeded: state all, author @me, created >=2026-11-13, limit 30; and state all, query `skills typecheck lesson`, limit 12. Open report #640's body covers this exact retired fixed-list lesson resurrected in LESSONS.md while its history remains Applied, causing the same skills-typecheck-switch failure. #621 is the closed original typechecking defect, not the current report. No duplicate, comment, label or state change was made.
Last operation: https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

### Merge known-red judgment

`akrogon verify --attempt c4cee079-b517-49f5-b373-cabfb92a8493 --known-red` exited 0 and printed `verify known-red 69d408c76404306afa6c69e50b438fae562dfddd: pass`. It reused the completed red head pass ca7b4da1 and compared base pass `e30ead4a-6937-4932-9e0c-ab95bfaff7e3`, SHA `c2833016706f26ca6b2e2e1b762e5657102f379e`.

Base configured command exactly: `bun run framework:verify`, exit 1. Kept base log, read back through `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-verify-1794782685209-1546639.log`. Compared it with the full head retry log `check-verify-1794782076331-1244777.log`, also through akrogon log. Both completed setup, cheap stage (exit 0), core stage (exit 1), all suite lanes and the runners' own final summaries. Neither run was killed, timed out or crashed.

B agrees with the named-test known-red judgment: the head's only real failed test title, `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, fails on this base with the same false/true retirement assertion. The base also reports `c2: a submit still working after the deadline without a POST is a submit_timeout finding`; that title does not fail on either head run and is not a new head failure or attributed to this leaf. Expected negative-fixture FAIL messages are followed by their passing self-test verdicts. There is no changed file or plausible cause connecting the keyword diff to the lesson assertion. All leaf done-criterion proofs remain green independently (29-test spine at the committed head); no known-red cover substitutes for them.

The configured merge check is accepted as known-red, not reported as green. The failure is already covered by open report https://github.com/Tamdoma/tamdoma-framework/issues/640, found through the seed-issue lifecycle lookups recorded above. No new intake or external mutation was necessary. No merge repair, new model run, paid API call, or test expectation edit occurred.

Gathered the completion owner's five leaf briefs under ia-revamp: business-facts-records, dataforseo-keyword-commands, keyword-research-skill, competition-read-skill and ia-skill-revamp. Proceeding to the attempt's merged --check gate and command-owned push/move.

### Merge result

`akrogon phase keyword-research-skill merged --slot B --check --attempt c4cee079-b517-49f5-b373-cabfb92a8493` exited 0 with `ok` on the unchanged tested head.

`akrogon phase keyword-research-skill merged --slot B --attempt c4cee079-b517-49f5-b373-cabfb92a8493` exited 0, printed `moved merged` and `deployed c2833016706f..69d408c76404`. The command owned the fast-forward push and state move. No issue complete or epic complete line was printed, so this pass has no completed-owner broadcast. No worktree/branch sweep was performed by B.

Last operation: pushed tested head 69d408c76404306afa6c69e50b438fae562dfddd with accepted known-red evidence; moved merged.
Next: none merged
