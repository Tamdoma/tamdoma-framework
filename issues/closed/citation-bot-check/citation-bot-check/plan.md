# Plan: citation-bot-check

Synthesis, `debate: no`: derived directly from brief and locked design (Q1=1a, Q2=2a). No positions or rebuttals exist for this leaf.

## Decisions

- **D1** — Add exactly `'checking your browser'` to `BOT_CHECK_TOKENS` in `build-pools.ts`, appended after `'verify you are human'`. Matching stays case-insensitive substring on `probe.fetched_title`; `citationRejection` order unchanged (status range → bot-check tokens → error-page tokens → empty-title). Reason token `bot-check:checking your browser`. (Design Q1=1a.)
- **D2** — `build-pools.ts` token lists are the only copy of the title rule. Discovery step 7 of `search-pools-citations.md` drops its copied token lists and title classification, keeps the `probe-source.ts` instruction and the `PROBE_TRANSPORT_FAILED` drop, and names the `POOLS_SOURCE_REJECTED` halt with the drop-or-replace-then-rebuild recovery from finalize `build-pools-file.md` step 4. (Design Q2=2a.)
- **D3** — `probe-source.ts` untouched: no verdict field (Q2 reject 2c). No body or URL matching; no other interstitial titles added.
- **D4** — Tests extend the existing "probe-gated citation rejection" describe in `test/build-pools.test.ts` through `runBuild`/`expectHalt` at the real `main()` boundary. Expected reasons are written as literals in the test, never read back from `BOT_CHECK_TOKENS`. New cases are committed red before product code, with `Test-Change` trailer.
- **D5** — ~~Step 7 gets a mechanical doc test~~ **Corrected 2026-10-20 (check.fix, review-B F1):** the mechanical prose test was removed. It kept a third handwritten copy of every token (the duplication D2 deletes) and judged wording, which the prose-testing rule rejects. C4 is proven by recorded semantic inspection: the verbatim step-7 text is captured through a `run-check` print, and an agent judges it against criterion 4. The check asserts fixed references only — `POOLS_SOURCE_REJECTED` and `probe-source.ts` present, non-empty extraction. No agreement test: D2 removes the second copy, so nothing remains to agree (rejects 2b).
- **D6** — `build-pools-file.md` unchanged: its step 4 already documents `url -> bot-check:<token>` halt detail and the drop-or-replace remedy; the halt format does not change.
- **D7** — Accepted limitation preserved: a real article whose fetched title contains the literal phrase `checking your browser` is rejected. Recorded for review, per design Q1.
- **D8** — No credentials, outside calls, or model runs: `env_names: []`, design names no variables; `akrogon status` shows no `Missing:` lines. The doc change is model-facing but no criterion claims model behavior.

## Read-first paths

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `BOT_CHECK_TOKENS`, `citationRejection`, `assertCitationsAccepted`.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — `runBuild`, `expectHalt`, `probeFor`, describe `probe-gated citation rejection (plan D2/D3/D4)`.
- `.claude/skills/arch-discover-providers/test/fixtures/observations-pools.json`, `config-pools.json` — fixture pair every case mutates.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — step 7 owned by this leaf.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — step 4, the canonical `POOLS_SOURCE_REJECTED` halt + recovery wording step 7 mirrors.
- `docs/reference-index.md` → `.claude/skills/AREA.md` — skill/doc conventions.
- `learnings/LESSONS.md` — relevant lesson: 2026-09-26 doc-gate keyed to one sentence missed a second stale claim; step 7 rewrite must remove every token/classification claim, not only the list.

## Needed interfaces

- `main(argv, stdout, stderr)` in `build-pools.ts` — unchanged signature.
- `HaltError` / `HALT: POOLS_SOURCE_REJECTED: <url> -> bot-check:<token>` stderr format — unchanged.
- Fixture pair + `probeFor`/`expectHalt` helpers — reused, no new proof machinery.

## Checklist

### Wave 1

- **U1** token + code test (owner: worker)
  - `.claude/skills/arch-discover-providers/test/build-pools.test.ts`: two cases in describe `probe-gated citation rejection` — `2xx reCAPTCHA interstitial title halts POOLS_SOURCE_REJECTED naming the url with reason bot-check:checking your browser` (asserts code 1, stderr `HALT: POOLS_SOURCE_REJECTED:`, `-> bot-check:checking your browser`, zero writes under `00-network`) and `reCAPTCHA article title builds and keeps the fetched title in citations.json` (asserts code 0, frozen `citations.json` entry `title === "Browser compatibility guide | reCAPTCHA"`).
  - `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: append `'checking your browser'` to `BOT_CHECK_TOKENS`. No other code change.
  - Shared test resource: none beyond the repo-local fixtures (no live fixture, account, or test site).
  - Depends on: nothing. Lands the tests committed red first, then the token.
- **U2** discovery step 7 rewrite + doc test (owner: worker)
  - `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`: rewrite Procedure step 7 — keep probe instruction and `PROBE_TRANSPORT_FAILED` drop; remove all token lists and fetched-title classification; state that the build rejects named citations with `POOLS_SOURCE_REJECTED` and the remedy is drop or replace the named candidates in the observations then rebuild (finalize step 4 wording).
  - `.claude/skills/arch-discover-providers/test/build-pools.test.ts`: ~~case `discovery step 7 names the POOLS_SOURCE_REJECTED halt and drops the copied token lists`~~ — removed under check.fix (review-B F1); C4's corrected proof is the semantic inspection recorded under the C4 entry below.
  - Shared test resource: none.
  - Depends on: nothing; disjoint from U1's code path (both touch `build-pools.test.ts` — see U2 note).

Note: U1 and U2 both append to `build-pools.test.ts`. To keep disjoint owned paths per unit, U1 owns the probe-gated describe block, U2 owns its own new describe block appended at end of file — non-overlapping regions of the same file. If the implementer judges one worker cleaner, a single wave-1 worker owns both; otherwise two workers may run with U2's describe appended after U1's.

## Verification (done-criteria → proof)

- **C1** `Checking Your Browser - reCAPTCHA` exits 1 with `POOLS_SOURCE_REJECTED` naming url + `bot-check:checking your browser`, nothing written.
  - Observation: real `build-pools.ts` CLI via `main()`; before = exit 0 (interstitial slips into `citations.json`), after = exit 1 halt, zero files under `00-network`. Catches: bot-wall pages frozen as outbound links.
  - Command: `akrogon run-check --name 'probe-rejection' -- bun test -t 'reCAPTCHA' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`. Size: seconds. Rerun trigger: any change to `BOT_CHECK_TOKENS`, `citationRejection`, or the test file.
  - Red at plan time: `check probe-rejection: 1` — expected 1, received 0 (`result.code` exit 0 on current build). Log: `implementation/check-probe-rejection-1792449307170-2820623.log`. Test: `build-pools.test.ts` case `2xx reCAPTCHA interstitial title halts POOLS_SOURCE_REJECTED naming the url with reason bot-check:checking your browser`.
- **C2** `Browser compatibility guide | reCAPTCHA` builds and is kept.
  - Observation: same boundary; before = exit 0 (substring semantics cannot match it — boundary guard), after = exit 0 with the fetched title round-tripped into `citations.json`. Catches: over-broad matching (exact-title or recaptcha-token rules).
  - Command: same `probe-rejection` run-check above (`-t 'reCAPTCHA'` covers both new tests). Size: seconds. Same rerun trigger.
- **C3** Existing bot-check, error-page, status and empty-title rejections unchanged.
  - Observation: the file's existing probe-gated cases (`cloudflare page plus 403 plus 404…`, `error-page title and empty title…`, `citation without probe…`) stay green.
  - Command: `akrogon run-check --name 'build-pools' -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`. Size: seconds. Rerun trigger: any change in the owned paths.
- **C4** Step 7 drops token lists + title classification, keeps probe + transport-failure instructions, names `POOLS_SOURCE_REJECTED` with drop-or-replace + rebuild.
  - Observation: doc file bytes; before = step 7 carries the copied token lists and no `POOLS_SOURCE_REJECTED`, after = token-free step naming the halt and recovery. Catches: drifted second copy of the title rule.
  - Command (corrected under the plan-issue proof-command rule — old command, new command, reason and guard recorded in `implementation/report.md`):
    - Old: `akrogon run-check --name 'step7-doc' -- bun test -t 'step 7' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — rejected by review-B F1: prose/token-substring testing keeps a third copy of the token list.
    - New: `akrogon run-check --name 'step7-text' -- sh -c 'awk "/^7\\. /{f=1} /^8\\. /{f=0} f" ./.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md | grep -c POOLS_SOURCE_REJECTED && awk "/^7\\. /{f=1} /^8\\. /{f=0} f" ./.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md'` — prints the fixed reference's presence then the verbatim step; the agent judges the printed text against criterion 4 (probe kept, `PROBE_TRANSPORT_FAILED` kept, no token lists, no worker title classification, `POOLS_SOURCE_REJECTED` named with drop-or-replace + rebuild). Equivalence guard: the same document text is exercised and a regression that re-adds token lists or drops the halt/recovery still fails the review judgment; a deliberate break (reverting step 7) was shown failing this judgment.
  - Red at plan time (superseded proof): `check step7-doc: 1` — step 7 contained `attention required` and the copied list, and lacked `POOLS_SOURCE_REJECTED`. Log: `implementation/check-step7-doc-1792449308884-2821514.log`.
- Suite membership: `test:provider-discovery` (`bun test ./.claude/skills/arch-discover-providers/test/`) already runs the file inside `framework:verify` merge check; no new merge requirement added.

## Human blockers

None. No env values needed; `akrogon status` shows no `Missing:` lines.

## Open limitation

D7: a legitimate article titled with the literal substring `checking your browser` is rejected — accepted per design Q1, surfaced for review.
