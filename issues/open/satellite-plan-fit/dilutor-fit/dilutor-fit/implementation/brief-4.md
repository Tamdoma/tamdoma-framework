# Sub-brief U4: replay/driver self-seeding + topic_cluster brief field

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u4

## 1. Goal

Make every offline driver that runs a fresh `runPlan` seed the eligibility artifact itself (plan D9, D10), and change the topic_cluster prep field `dilutor_link_count` to mean "length of the brief's dilutors[]" (plan D8).

## 2. Acceptance criteria

1. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: a new `execDilutorFit(ctx)` seeds `dilutor-eligibility.json` all-eligible before the plan; `execNetworkPlan` invokes it internally before `runPlan` (keeps downstream callers like `fixture-ctx.ts` and `chrome-copy-e2e-run.ts` working). The `network-plan` step's `writes` gains `NET + '/00-network/dilutor-eligibility.json'`. A new step `dilutor-fit-assert` (kind `script`, mode `real`, right after `network-plan`) asserts the artifact exists and validates against the schema via `loadDilutorEligibility`, `reads: [NET + '/00-network/dilutor-eligibility.json']`, `writes: []`. Seeding uses the real producer pieces, not a copy: `boundFitInput` + `buildEligibilityFile` + `writeJsonFile` from `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (import path from `workspaces/.../test/` is `../../../skills/arch-discover-providers/scripts/dilutor-fit`), with judgments = every page eligible for every citation URL.
2. `.claude/workflow/scripts/run-satellite-update-replay.ts` `stageFirstBuild`: after the research session phase and before `runScript(ctx, PLAN_SCRIPT, ...)` (line ~1287), seed eligibility when `00-network/dilutor-eligibility.json` is absent — all-eligible via the same producer pieces (`../../skills/arch-discover-providers/scripts/dilutor-fit` relative import). Second site (line ~1721) is a cycle run; leave it. Guard on existence so a real recorded judgment is never overwritten.
3. `.claude/workflow/scripts/run-satellite-live-replay.ts` `printPlan` (line ~1167): same seed-when-absent between `buildResearchOutputs` and `runPlan`.
4. `.claude/skills/write-satellite-content/prep/page-kind-topic_cluster.md`: change `dilutor_link_count` so it derives from the brief's `dilutors[]` array length. The locked test asserts the file contains the phrase "the length of the brief's" and does NOT contain "dilutor_link_count: 2-4" — read the file, write the constraint in the brief's voice, keep it one field entry.
5. `arch-plan-satellite-network/SKILL.md`: one line in its Output section noting `00-network/dilutor-eligibility.json` as a fresh-plan input (check whether the file documents inputs at all; if not, skip this — report which you did).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput`, `writeJsonFile`, CLI shape.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `buildEligibilityFile`, `loadDilutorEligibility`, `FitJudgments`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execNetworkPlan`, `stageInputs`, `Ctx`, the steps table ~line 626.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` ~1258-1295 and ~1700-1730.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` ~1044-1070, ~1160-1175.
- `.claude/skills/write-satellite-content/prep/page-kind-topic_cluster.md` and the locked assertion in `test/page-kind-brief-fields.test.ts`.
- This skill folder's `ponytail.md` (`~/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

You own:
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/workflow/scripts/run-satellite-update-replay.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts`
- `.claude/skills/write-satellite-content/prep/page-kind-topic_cluster.md`
- optionally `arch-plan-satellite-network/SKILL.md` (one line, only if inputs are documented there)

`execDilutorFit` shape:

```ts
export async function execDilutorFit(ctx: Ctx): Promise<string> {
  const configPath = join(ctx.controlRoot, 'satellite-network-config.json');
  const net00 = join(ctx.artifactRoot, '00-network');
  const { boundFitInput, writeJsonFile } = await import('../../../skills/arch-discover-providers/scripts/dilutor-fit');
  const { buildEligibilityFile } = await import('../../../skills/arch-plan-satellite-network/scripts/dilutor-contract');
  const bound = await boundFitInput(configPath, net00, join(ctx.controlRoot, 'ledger.json'));
  const urls = bound.input.citations.map((citation) => citation.url);
  const doc = buildEligibilityFile(
    { pages: bound.input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls })) },
    bound.input, NOW, bound.networkId
  );
  writeJsonFile(join(net00, 'dilutor-eligibility.json'), doc);
  return 'eligible pages: ' + doc.pages.length;
}
```

Check the real `Ctx` field names and `NOW` constant in that file before writing. For the replay scripts, wrap the same body in `if (!fs.existsSync(eligibilityPath))` (update replay) and unguarded is fine for `printPlan` (it's offline-only, artifact absent by construction — guard anyway for safety). The update replay's ledger path is `join(paths.controlRoot, 'ledger.json')`; the live replay's is the same under its `paths`.

## 5. Do-not, reasons and exceptions

- Do not touch `network-plan.ts`, `link-allocator.ts`, `dilutor-contract.ts`, `dilutor-fit.ts`, or any test file. `page-kind-brief-fields.test.ts` is locked — write the md to satisfy its assertions exactly.
- Do not seed eligibility inside `execPoolBuild` or `stageInputs` — a later U3 test asserts pools frozen without eligibility fail; the artifact is plan-time input.
- Do not add a `dilutor-fit` step before `network-plan` — the seeding lives inside `execNetworkPlan` so every caller gets it; only the assert is a separate step.
- Do not change the update replay's second `runScript(PLAN_SCRIPT)` region or `stageFirstBuild`'s session phase — only insert the seeding call.
- No `claude -p` or live runs: everything is offline seeding.

## 6. Ordered steps

1. `run-fixture-network.ts`: `execDilutorFit` + wire into `execNetworkPlan` + step-table changes. Acceptance: `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` if it exists, else `bun -e "import {...} from './.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'"` typechecks; run the fixture driver `bun test` target `test:satellite-fixture-network` if cheap (check package.json; if it runs the whole 14-step chain, run it — it's offline).
2. Update replay seeding. 3. Live replay printPlan seeding. 4. topic_cluster md. 5. SKILL.md line or skip.
6. `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` must go green on the topic_cluster criterion.
7. `bun run hooks:typecheck`.

Advisory: 4-5 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts`
- `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts ./.claude/hooks/tests/satellite-replay-consumer.test.ts`
- Whatever offline suite drives run-fixture-network (search package.json for `test:satellite` scripts; `bun run test:satellite-fixture-network` if present — the driver is offline).
- `bun run hooks:typecheck`
- Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit one commit on the detached worktree (any message, `feat:` style, no co-author). Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
