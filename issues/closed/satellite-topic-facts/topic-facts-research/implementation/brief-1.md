# Worker brief U1 — topic-facts core

## 1. Goal

Implement the `topic-facts.ts` producer script, its schema, the shared-library prefix, the seeding helper extension, and the arch-discover-providers skill docs, per plan.md decisions D1–D5, D8, D9, D12, D13 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md` (read it first — it is the contract).

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-u1` (your cwd).

## 2. Acceptance criteria

1. `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` exports `normalizeCaptureText`, `CAPTURE_MIN_CHARS`, `TOPIC_PAGE_KINDS`, `captureFileName`, `buildCaptureRecord`, `loadTopicFacts`, `boundFactsInput`, `buildTopicFactsFile`, `main`, `TopicFactsFile` (and helper types the tests need: `CaptureRecord`).
2. `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` passes (the committed planned test — do not edit it).
3. `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json` matches the artifact shape below; `loadJsonArtifact` parses a frozen file.
4. `fit-helpers.ts` `writeAllEligible` also writes a bound `topic-facts.json` (`facts: []` on every drawn topic page) through the producer's own composition; `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` and `./.claude/skills/arch-discover-providers/test/build-pools.test.ts` still pass (`build-pools --check` tests pass because the gate lands with U2; if U2 lands first, all still pass).
5. `SKILL.md` route tables + subroutine table + whole-skill order + step 8 + Output + `produces` + validation checklist + exit-4 wording updated per D13; `kit/quickref.md` gains the facts step + `TOPIC_FACTS_*` halts + preflight line.
6. `_shared/libraries/artifact-contract.ts` `ArtifactPrefix` gains `'TOPIC_FACTS'`.
7. `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` — the route expectation now passes (skip the slow `print-plan` case with `-t 'the research skill declares'` and `-t 'live research handoff'` if the whole file is heavy; it spawns a consumer build).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md` (binding contract)
- `issues/.../brief.md`, `design.md` at the same folder
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — pattern to copy (modes, `boundFitInput`, `writeJsonFile`, USAGE/parseArgs/main shape)
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `pagesHash`, `configHash`, `staleAxis`, `FitRecording`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parityGate`, HaltError
- `.claude/skills/arch-discover-providers/test/{topic-facts.test.ts,topic-facts-snapshot.test.ts,fit-helpers.ts,dilutor-fit.test.ts}` — the exact interfaces tests import
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `readPlanCitations` (returns `{url,title}` only; read `citations.json` raw for `publisher`)
- `shared/html-entities.ts` (`decodeHtml`), `.claude/hooks/infrastructure/hash-canonical.ts` (`sha256`, `stableJsonForHash`)
- `skills/implement-issue` folder `ponytail.md`

## 4. Change list and interfaces

New files you own:

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts`
- `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json`

Files you edit:

- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactPrefix` += `'TOPIC_FACTS'`
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `writeAllEligible` extension (this is product-side helper code, not a test edit)
- `.claude/skills/arch-discover-providers/SKILL.md`
- `.claude/skills/arch-discover-providers/kit/quickref.md`

Interfaces (design + plan):

```ts
export const TOPIC_PAGE_KINDS = ['blog_post','article','topic_hub','question_detail','topic_cluster','geo_cluster'] as const;
export const CAPTURE_MIN_CHARS = 2000;
export interface CaptureRecord {
  url: string; final_url: string; status: number; captured_at: string;
  sha256: string; chars: number; usable: boolean; text: string;
  url_sha256: string;            // sha256(url); filename key under captures/
  publisher?: string;
}
export function normalizeCaptureText(input: string): string;
export function captureFileName(url: string): string;             // sha256(url) + '.json'
export function buildCaptureRecord(args: { url: string; final_url: string; status: number; captured_at: string; html?: string; text?: string; publisher?: string }): CaptureRecord;
export interface TopicFactsFile {
  _schema_version: '1.0.0'; network_id: string; generated_at: string;
  binding: { config_sha256: string; pages_sha256: string; citations_sha256: string; captures_sha256: string };
  pages: Array<{ site_id: string; slug: string; page_kind: string; display_title: string; facts: TopicFact[] }>;
  recording?: { revision: string; captured_at: string; command: string };
}
export interface TopicFact { id: string; excerpt: string; source_url: string; publisher: string; observed_at: string; capture_sha256: string }
export async function boundFactsInput(networkConfig: string, outputDir: string, ledgerPath: string): Promise<BoundFactsInput>;
export function buildTopicFactsFile(judgments: FactsJudgments, input: BoundFactsInput, now: string, networkId: string): TopicFactsFile;
export function loadTopicFacts(file: string): TopicFactsFile;
export function factsStaleAxis(file: TopicFactsFile, expected: { configHash: string; pagesHash: string; citationsSha256: string; capturesSha256: string }): 'config' | 'pages' | 'citations' | 'captures' | null;
```

- `boundFactsInput` reuses `boundFitInput` from `dilutor-fit.ts` and adds `captures_sha256` = `sha256(stableJsonForHash(sorted [{file, sha256}] of captures/*.json records))` (absent dir = `[]`), `topic_pages` = `bound.input.pages` filtered to TOPIC_PAGE_KINDS, `citations` = raw entries with `{url,title,publisher?}`.
- Judgments file: `{pages: [{site_id, slug, facts: [{excerpt, source_url}]}]}`. Freeze derives `id = sha256(site_id+'/'+slug+'|'+source_url+'|'+excerpt).slice(0,16)`, `publisher = citation.publisher ?? capture.publisher ?? hostname(capture.final_url)`, `observed_at = capture.captured_at`, `capture_sha256 = capture.sha256`.
- Halt order: `TOPIC_FACTS_INVALID` (structure; fact on non-topic page; missing/unusable capture) → `TOPIC_FACTS_UNCOVERED` (one line listing every uncovered site/slug/title) → `TOPIC_FACTS_EXCERPT_ABSENT` (fact id + source_url) → schema `TOPIC_FACTS_INVALID` → atomic write. Excerpt verify: `capture.text.includes(normalizeCaptureText(excerpt))`.
- `--capture --url <https> [--publisher <name>] --output-dir <00-network>`: fetch (20 s timeout), write `captures/<sha256(url)>.json` (non-2xx writes a record with `usable:false`; transport error exits 1, no write).
- `--preview --out <path>`: `{binding, topic_pages, citations, captures: [{file,url,chars,usable}]}`.
- `--check`: `OK <n> pages` / `MISSING topic-facts.json` / `STALE <config|pages|citations|captures>` / `INVALID <detail>` on stdout; exit 0/1.
- `--freeze --judgments <path> [--now <iso>] [--recording <json>]` writes `<output-dir>/topic-facts.json` via `writeJsonFile`.
- `writeAllEligible` extension: after eligibility, write `topic-facts.json` with one entry per drawn topic page and `facts: []` (check-satisfying shell, documented in the helper comment).

Normalize: strip `<!--...-->`, `<script>`/`<style>` blocks, all tags; `decodeHtml`; collapse whitespace to single spaces; trim.

## 5. Do-not

- Do not edit or add tests (the two committed test files define you; `satellite-live-replay-cases.test.ts` edit already landed at planning). A planned test that stays red once your code is correct is a mismatch return, not a test fix.
- Do not touch `build-pools.ts`, `run-fixture-network.ts`, fixture data, or the snapshot — U2/U3 own them.
- Do not widen scope: no `--refresh`, no batch capture flag, no claim field, no claim language in docs.
- Keep `main` signature `(argv, stdout, stderr) => Promise<number>` like `dilutor-fit.ts`/`build-pools.ts`; `HALT: ` prefix pattern; exit 2 usage.
- Reasons: scope discipline + test lock. Exceptions: none without a revised brief from A.

## 6. Ordered steps

1. Read plan.md D1–D9, D12–D13 and both new test files end to end; reproduce the interfaces exactly.
2. `artifact-contract.ts` prefix (criterion 3).
3. `schemas/topic-facts.schema.json` (criterion 1).
4. `topic-facts.ts` (criteria 1–4): normalize, capture record, bound input, preview, freeze (halt order), check.
5. `fit-helpers.ts` extension (criterion for seed-sites).
6. `SKILL.md`, `quickref.md` edits (D13).
7. Run the commands below; fix failures inside your scope only.

Advisory: ~6 files, ~30 turns.

## 7. Commands

Run from the worktree root (install deps first): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `akrogon run-check --name u1-facts -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`
- `akrogon run-check --name u1-dilutor -- bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`
- `akrogon run-check --name u1-pools -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `akrogon run-check --name u1-route -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts -t 'route'`
- `akrogon run-check --name u1-tsc -- bun run hooks:typecheck` (if it exists in package.json; else `bunx tsc -p tsconfig.skills.json --noEmit` — report whichever you used)

Cite each `check <label>: <exit> <path>` line in the report.

## 8. Done-when, evidence, report

All commands above exit 0 (or named skips with reasons), `topic-facts.test.ts` green, and one commit on the detached HEAD containing all and only your owned paths. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
