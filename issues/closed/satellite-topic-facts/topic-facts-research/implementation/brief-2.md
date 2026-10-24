# Worker brief U2 — facts check gate, fixture stage, docs

## 1. Goal

Wire `topic-facts.json` into the `build-pools.ts --check` evidence gate, add the real facts stage to the fixture-network runner, author the committed fixture captures + judgments, and write the subroutine + doc edits, per plan.md decisions D5–D7, D13 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md` (read it first — it is the contract).

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-u2` (your cwd). U1's `scripts/topic-facts.ts` is being written in parallel and may not exist on your HEAD; read the required interfaces below and code against them.

## 2. Acceptance criteria

1. `build-pools.ts` check mode prints the `topic-facts.ts --check` verdict (`MISSING topic-facts.json` / `STALE <config|pages|citations|captures>` / `INVALID <detail>`) and exits 4 after an `OK` dilutor-eligibility verdict; dilutor verdicts still print first; build mode and update cycles skip both evidence verdicts unchanged.
2. `run-fixture-network.ts` gains exported `execTopicFacts(ctx)` called inside `execNetworkPlan` right after `await execDilutorFit(ctx)`: absent `topic-facts.json` → freeze committed `captures/` + `topic-facts-judgments.json` via the producer's composition; present → reuse, then run the real `--check` verdict and throw on failure. The `network-plan` step row's `writes` gains `NET + '/00-network/topic-facts.json'`.
3. `fixture-network/00-network/captures/` holds committed capture records for the citation URLs the judgments use, and `fixture-network/00-network/topic-facts-judgments.json` covers every topic page the fixture preview draws (facts excerpts verbatim from the capture texts).
4. `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` passes, including the new staged-facts case.
5. `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` runs green end to end, including the D13 determinism compare (committed `captured_at`/`generated_at` values keep the artifact byte-identical across two runs).
6. `subroutines/finalize/topic-facts.md` written per D5 + procedure (preview → capture citations → judge → targeted search for uncovered pages → capture → judge → freeze → check) with the excerpt rule and halts `TOPIC_FACTS_UNCOVERED`, `TOPIC_FACTS_EXCERPT_ABSENT`, `TOPIC_FACTS_INVALID`.
7. `subroutines/finalize/build-pools-file.md` exit-4 text names both evidence verdicts and their resume steps; `fixture-network/README.md` names the facts stage in prose and marks the `network-plan` row's new output.

## 3. Read-first

- `issues/open/satellite-topic-facts/topic-facts-research/{plan.md,design.md,brief.md}` (plan.md is the contract)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parityGate` + `evidenceVerdict` (the insertion point)
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput`, `writeJsonFile`
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `staleAxis`, `ExpectedFit`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execDilutorFit`, `execNetworkPlan`, step table, D13 compare
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` — the committed staged-facts test (do not edit)
- `.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — how `--check`/exit-4 are exercised
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — doc pattern to mirror
- `skills/implement-issue` folder `ponytail.md`

## 4. Interfaces U1 lands (code against these; if `topic-facts.ts` is absent on your HEAD, import them — your commit lands after U1's)

```ts
import {
  boundFactsInput, buildTopicFactsFile, loadTopicFacts, factsStaleAxis,
  captureFileName, CAPTURE_MIN_CHARS,
  type TopicFactsFile, type FactsJudgments
} from '../../skills/arch-discover-providers/scripts/topic-facts';
```

- `boundFactsInput(networkConfig, outputDir, ledgerPath)` returns `{ networkId, binding: {config_sha256, pages_sha256, citations_sha256, captures_sha256}, topic_pages, citations, captures }`.
- `buildTopicFactsFile(judgments, input, now, networkId)` returns a schema-valid `TopicFactsFile` or throws `HALT: TOPIC_FACTS_*`.
- `loadTopicFacts(path)` throws `ArtifactLoadStop` on parse/schema failure.
- `factsStaleAxis(file, {configHash, pagesHash, citationsSha256, capturesSha256})` returns `'config'|'pages'|'citations'|'captures'|null`.
- `captureFileName(url)` = `sha256(url) + '.json'`.
- Capture record: `{url, final_url, status, captured_at, sha256, chars, usable, text, url_sha256, publisher?}` — `sha256` over `text`, `usable = chars >= 2000`.

## 5. Change list

- `scripts/build-pools.ts`: extend `parityGate` — inside `args.mode === 'check'`, after the eligibility verdict block, compute the same four axes over `topic-facts.json` (missing → `MISSING topic-facts.json`, invalid → `INVALID <detail>`, stale → `STALE <axis>`, each printed on stdout with `return 4`). Reuse `boundFitInput` for config/pages hashes and compute `captures_sha256` the same way the producer does — better: call the producer's exported helpers (`boundFactsInput` or a `topicFactsCheck`-style export U1 provides; if no clean export exists, use `loadTopicFacts` + `factsStaleAxis` + `boundFitInput` + the captures-dir scan).
- `run-fixture-network.ts`: add `execTopicFacts` + step-row `writes` entry.
- `fixture-network/00-network/captures/*.json`: author capture records for every citation URL referenced by your judgments (start with the first few fixture citations). Since fixture citation URLs are fictional, author realistic normalized `text` (plumbing reference prose, each ≥ 3000 chars for usable captures) with `captured_at` fixed at `2026-05-10T12:00:00.000Z`. Include one capture below the floor (`usable:false`) for realism but reference no fact from it.
- `fixture-network/00-network/topic-facts-judgments.json`: `{pages: [{site_id, slug, facts: [{excerpt, source_url}]}]}` covering every topic page the preview draws. To enumerate topic pages, stage the fixture like `topic-facts.test.ts` does (build providers + pools in a temp dir, run `boundFitInput` from `dilutor-fit.ts`, filter `input.pages` to the six topic kinds). Generate the file with a throwaway script under `$TMPDIR`; each fact's `excerpt` must be a verbatim span of its capture's `text`.
- `subroutines/finalize/topic-facts.md`, `build-pools-file.md`, `fixture-network/README.md`.
- `citations.json` publishers: optional — publisher falls back to hostname; skip unless the judgments look wrong.

## 6. Do-not

- Do not edit tests (`run-fixture-network.test.ts`, `topic-facts.test.ts`, `fit-helpers.ts` are owned elsewhere); a red planned test is a mismatch.
- Do not touch `topic-facts.ts`, `SKILL.md`, `quickref.md`, `artifact-contract.ts`, the snapshot, or `satellite-live-replay-cases.test.ts` — U1/U3 own them.
- Do not invent capture content unrelated to the judgments: every fact's excerpt must occur verbatim in its capture's normalized `text`.
- The fixture runner's `trap` blocks network; authoring is offline hand-authored data, never live fetches.
- Reasons: scope discipline + test lock + determinism (D13 needs byte-identical artifacts across two runs → fixed timestamps). Exceptions: none without a revised brief from A.

## 7. Ordered steps

1. Read plan.md D5–D7, D13 + `parityGate`, `execDilutorFit`, the new test case.
2. `build-pools.ts` facts verdict (criteria 1) — smallest diff following `evidenceVerdict`'s shape.
3. Stage fixture + enumerate topic pages; author `captures/` + `topic-facts-judgments.json` (criteria 3). Keep excerpts short verbatim spans.
4. `execTopicFacts` + step row (criterion 2).
5. Docs (criteria 6, 7).
6. Run the commands below; fix failures inside your scope only. Note: `topic-facts.test.ts` and `satellite-live-replay-cases.test.ts` failing on your HEAD is expected (U1 lands separately) — do not fix them and do not report them as yours.

Advisory: ~7 files + fixture data, ~35 turns.

## 8. Commands

Run from the worktree root (install deps first): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `akrogon run-check --name u2-fixture-test -- bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`
- `akrogon run-check --name u2-fixture-run -- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (slow, minutes; set timeout ≥ 900 s)
- `akrogon run-check --name u2-pools -- bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` (exit-4/0 expectations depend on facts seeding — green only once U1's `writeAllEligible` extension lands; if red for missing `topic-facts` exports, record it as U1-dependent and still commit)

Cite each `check <label>: <exit> <path>` line in the report.

## 9. Done-when, evidence, report

Own-scope commands green or red explained by U1's not-yet-landed exports, fixture run green when it can run, one commit on detached HEAD with all and only your owned paths. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
