# Implementation report: landing-writing-brief

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
- Mode: delegated. Briefs: `brief-1.md` (U1), `brief-2.md` (U2), `brief-3.md` and `brief-3-round2.md` (U3).
- Committed head: `b519bde04`.
- Grant: `readiness.yaml grants[0]`.

## Commits

| Lane SHA | Worker | Subject |
|---|---|---|
| `4e2d28558` | U1 | feat(landing): client-voice writer brief replaces Wiebe formula stock |
| `eb7595e45` | U2 | test(landing): injector context carries no formula stock |
| `f9e7f11a7` | A | fix(landing): prep runs section sequence before trust plan |
| `272f60f5f` | U3 r1 (`668eac38b`) | test(landing): capture driver for client-voice landing runs |
| `089623ff3` | U3 r2 (`865408315`) | test(landing): copy-verify handoff carries proper_noun_evidence_path |
| `18a7ff6b9` | U3 r2 (`6c2ad2eba`) | test(landing): driver advances workspace phase per session |
| `9812111a0` | U3 r2 (`a643c5557`) | test(landing): record and replay client-voice landing runs |
| `b519bde04` | A | trailer-only commit: `Test-Change` for `context-loading-coverage.md` |

## Changed files and reasons

- `.claude/skills/write-draft-landing-copy/SKILL.md`:
  - New description, with the library and `context_loading` unbound (D1).
  - Routes changed (D3). Prep runs `section-sequence-planner` before `trust-signal-planner`, which is the `f9e7f11a7` fix.
  - New optional input `neutral_draft_approval`, and a six-item `## Writer brief` (D4).
  - Step 1 now stops with `MISSING_VOICE_SOURCE` (D5). The new Step 3 names all four prep files in order (`f9e7f11a7`). The formula steps 3, 5 and 6 are removed.
- `subroutines/framework/rule-of-one.md`, `subroutines/validation/rule-of-one.md` and `subroutines/validation/seven-sweeps.md`: deleted (D2).
- `subroutines/sections/hero.md`: adds Page Title, then Headline, Subheadline, CTA and the text under the button (D6).
- These files lost their formula mechanics (D7, N5, N6):
  - `subroutines/sections/benefits.md`
  - `subroutines/prep/{awareness-stage-classifier,section-sequence-planner,trust-signal-planner}.md`
  - `subroutines/extraction/voc-phrases.md`
  - `subroutines/targeted/apply-change.md`
  - `kit/quickref.md`
  - `kit/landing-page-copy.template.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: the formula references are gone (D8).
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated (D9).
- `.claude/hooks/tests/landing-writer-context.test.ts`: new. It runs the real injector for 4 routes and checks for forbidden tokens and the hero Page Title (D10).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`: new live capture driver (D11).
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts`: new shared replay and tier helper.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/{happy,stop,neutral}/`: recordings of real `claude -p` runs (D11).
- `.claude/hooks/tests/client-voice-spine.test.ts`: new. It has the six-stage table, `test.todo` entries for stages other leaves own, and the stage 4 landing replay (D12).
- `.claude/hooks/tests/landing-writer-voice.test.ts`: new. It replays the `stop` and `neutral` cases (D13).

## Done-criteria to evidence

| # | Evidence | Result |
|---|---|---|
| 1 | `landing-writer-context.test.ts` runs 4 routes through the real injector with no forbidden token. The spine test scans the recorded execution child transcript for the same tokens. | green |
| 2 | The context test checks the SKILL.md body and every route for count caps and formula markers. The Writer brief's six items are left for the check seat to read. | green |
| 3 | `landing-writer-voice.test.ts`: `stop` returns `MISSING_VOICE_SOURCE` and writes no prep files. `neutral` writes all prep files, and its log records the approval. | green |
| 4 | The context test finds the hero Page Title field in the execution context. The spine replay finds a Page Title distinct from the Headline. The D14 judgement is below. | green |
| 5 | The spine replay shows a copy-verify log with PASS, and every section-sequence section has copy in `landing-page.md`. | green |
| 6 | `bun run hooks:selftest`: 2514 pass, 14 todo, 0 fail, with stage 4 landing included. | green |

## Commands and results (final lane, before the trailer commit, HEAD `9812111a0`)

Logs are in `/tmp/akrogon-1000/landing-writing-brie-89e02791f4ee/tmp.T4kQSiAAua/`.

- `bun test --isolate ./.claude/hooks/tests/landing-writer-context.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/landing-writer-voice.test.ts`: exit 0, under 1 s. 18 pass, 12 todo, 0 fail, 57 expect() calls (`final-proof.log`).
- `bun run hooks:typecheck`: exit 0, 2 s (`final-typecheck.log`).
- Check `test` (`bun install` + `hooks:parity` + `contracts:verify`): exit 0, 2 s. Parity 23 pass, 0 fail, `contracts: ok`. The only warnings are pre-existing ones on `test-audit-backlink-portfolio` (`final-test.log`).
- Check `selftest` (`bun run hooks:selftest`): exit 0, 100 s. 2514 pass, 14 todo, 0 fail, 2528 tests across 178 files (`final-selftest.log`).
- `bun run skills:scan`: compliant=91, failures=0.
- `bun .claude/hooks/tests/scan-context-loading.ts` after `f9e7f11a7`: exit 0, no drift in the coverage file.
- `git diff 272f60f5f HEAD -- .claude/skills .claude/workflow .claude/workspaces`: empty, so the skill tree is the same for every recording.

## Fail-first and deliberate break (D15)

- **U2 red before U1:** 4 pass, 7 fail on `b2a54c474`. `joanna-wiebe-methodology` and `Rule of One` leaked on every route, and the execution route had no hero Page Title.
- **Green after U1:** 11 pass, 0 fail.
- **U3 deliberate break:** with `joanna-wiebe-methodology.md` re-added as a `context_loading.always` library, the context test gave 6 pass, 5 fail. The failing tests:
  - `prep: stdout carries no formula stock`
  - `execution: stdout carries no formula stock`
  - `default: stdout carries no formula stock`
  - `targeted: stdout carries no formula stock`
  - `execution carries no joanna-wiebe-methodology library section`

  Leaked: `joanna-wiebe-methodology`, `Rule of One`, `Sweep`, `PAS`, `Even If`, `I Want To`, `twist the knife`, `best friend`. The break was reverted and never committed.

## Slow runs (live `claude -p`, grant `readiness.yaml grants[0]`)

### Round 1 (U3, rev `668eac38b`): writer defect

| Case / session | Wall | Cost USD | Return |
|---|---|---|---|
| stop / copy-prep | 34.97 s | 0.2403 | `HALT: MISSING_VOICE_SOURCE` |
| neutral / copy-prep | 72.53 s | 0.3330 | `DONE`, but `section-sequence.md` missing |

- **Defect:** the neutral prep child skipped `prep/section-sequence-planner` and wrongly claimed it was not in the route. The trust plan was written without the section order it depends on.
- **Evidence:** `implementation/u3-round1-neutral/` (transcript entries 0, 28 and 32).
- **Cause:** the route listed trust before sequence, against the dependency, and the body named no prep step. The child read only the first 60 lines of SKILL.md, which cut the route list.
- **In-branch fix:** `f9e7f11a7`, as listed under Changed files. Every round-1 recording was discarded.

### Round 2 (U3, on the fixed skill tree): final recordings

| Case / session | Rev | Wall | Cost USD | Child tier | Return |
|---|---|---|---|---|---|
| stop / copy-prep | `272f60f5f` | 33.3 s | 0.2141 | sonnet-5-5/high | `HALT: MISSING_VOICE_SOURCE`, no prep files |
| neutral / copy-prep | `272f60f5f` | 106.7 s | 0.3696 | sonnet-5-5/high | `DONE`, all 4 prep files, approval in log |
| happy / copy-prep | `6c2ad2eba` (lane `18a7ff6b9`) | 87.3 s | 0.2362 | sonnet-5-5/high | `DONE` |
| happy / copy-execution | `6c2ad2eba` | 124.7 s | 0.2454 | sonnet-5-5/high | `DONE` |
| happy / copy-verify | `6c2ad2eba` | 56.1 s | 0.4301 | opus-5-5/medium | `PASS` |

Two `happy` attempts were discarded because of driver defects. Each was fixed in the driver before the next run, so each rerun followed a code fix and stayed inside the grant.
- **Attempt 1 (rev `272f60f5f`):** prep 121 s ($0.431) and execution 100 s ($0.417) ran. The verify handoff lacked `proper_noun_evidence_path`, so the pretool hook blocked it (about $0.093). Fixed in `089623ff3`.
- **Attempt 2 (rev `865408315`):** prep 122 s ($0.431) and execution 102 s ($0.467) ran. Verify was blocked as a phase skip because the workspace phase was never advanced (cost not recorded). Fixed in `18a7ff6b9`.

**Reused stages:** none. `stop` and `neutral` were not rerun after the two driver fixes. The skill tree is identical across `272f60f5f..HEAD`, and the driver fixes only touch the copy-verify handoff and the phase state, which the prep-only cases don't use.

**Blocked checks:** none.

**Consumers:** under the U3 worktree `.temp/client-voice/landing-writing-brief/`: `stop-sonnet-5-5-high/consumer`, `neutral-sonnet-5-5-high/consumer` and `happy-sonnet-5-5-high/consumer` (rebuilt 3 times). Each round stayed within the cap of 6 consumers and never ran sessions in parallel.

**Cleanup:**
- `test ! -e .temp/client-voice/landing-writing-brief` printed absent in both the U3 worktree and the lane.
- `jq -r '.projects | keys[]' ~/.claude.json | grep -c 'client-voice/landing-writing-brief'` printed `0`.
- U3 removed exactly 3 keys from `~/.claude.json` (64 to 61), confirmed by diff against a backup.
- The U3 worktree was removed.

## D14 model judgement (U3, not committed)

The acceptable case is the `happy` `landing-page.md`, and it passes.
- **Voice:** it matches `approved-copy.md`: plain, short sentences, no hype.
- **Offer and audience:** it sells the one free month-end close review to restaurant owners, with one form.
- **Exact wording:** "Your books, closed by the 10th. Every month.", the About paragraph and both testimonials are verbatim. This was checked byte for byte.
- **Numbers:** 10th, 140, 22, 2019, one, four, nine, six, first and two-location all trace to `approved-copy.md`, `info.md`, `campaign.md` or `testimonials.md`. None is invented, and the $450 price is held back.
- **Page title:** "Free Month-End Close Review for Independent Restaurants | Ledgerline". It names the offer and Ledgerline, and "Free" is persuasive. It says "independent restaurants" rather than "restaurant books".
- **Flags:**
  - The headline promises a monthly close but the offer is a one-time review. The FAQ resolves it.
  - One sentence about the review repeats about 5 times.

The unacceptable case is a planted old-formula draft, and it fails:
- second person in every sentence
- fragments
- "even if" and "best friend"
- an invented "47% in 90 days", which the script flagged as unsourced
- no approved lines
- never names the review

Conversion performance stays unproven.

## Known limitations

- **N1:** the `extraction/voc-phrases` inference branch is left. It is an unowned gap for voc-research-step or the operator.
- **N4:** `principles-write.md` is still injected, and its "contracts first, brand voice underneath" line conflicts with the voice order. website-writing-brief owns the removal.
- **N8:** prep's required `wireframe_path` gets the campaign brief path in the capture driver.
- **Step numbers:** SKILL.md steps run 0, 1, 1.5, 2, 3, 4, 7, 8, 9. Steps 5 and 6 were removed and the rest were not renumbered.
- **Tag left in place:** `_shared/libraries/conversion-copy.md:5` keeps a `rule-of-one` tag. It is a library tag, not a subroutine reference, and outside the owned paths.
- **Recording SHAs:** the recordings' `meta.json` stores U3 worktree SHAs (`272f60f5f`, `6c2ad2eba`). `6c2ad2eba` matches lane `18a7ff6b9` in content, and its tree is identical under `.claude/skills` and `.claude/workflow`.
- **Copied token list:** the spine test copies the forbidden-token list from `landing-writer-context.test.ts`. Importing it would rerun that file's tests.
- **Transcript scope:** the spine token scan skips transcript `attachment` entries. In the execution transcript, the only "Rule of One" match is the `skill_listing` attachment carrying the pitch writer's description, which pitch-writing-brief owns. The scan still covers the injected skill context, tool results and assistant output.
- **Section matching:** section coverage matches sequence entries to page H2s by position, because the writer renamed "Mechanism" to "How the Review Works".
- **Leftover transcripts:** the consumer session transcript dirs under `~/.claude/projects/` remain. The grant cleanup names only the scratch folder and the `.claude.json` keys.
- **Brief item check:** criterion 2's six Writer brief items are checked by the check seat's reading, not by a test.

## Unverified criteria

- Conversion performance (outside every criterion).
- Criterion 2's brief-item meaning is left for the check seat.

## check.fix round 1 (2026-10-08)

- Reviewed head: `b519bde04`.
- Before this round: `be965b8ea`, B's repair of A F1. It deleted the stale Handoff 4 "Rule of One and Seven Sweeps validation completed" line.
- After this round: `dfd6d33ab`.
- Input: `review-B.md` check.repair "Handed to A", which holds B F1.

### B F1: the live draft sold the monthly service as the free review's promise

- **Correction to the D14 judgement above:** the earlier acceptance was wrong. Its hero headline "Your books, closed by the 10th. Every month." and Benefit 3 "Know your prime cost before the month is over" are outcomes of the monthly service, not of the one-month review. A FAQ correction doesn't fix a headline.
- **Prompt fix `836c4ba11`:** Writer brief item 4 now says the headline, benefits and proof promise only what this offer delivers. An approved line or customer quote about the client's other services keeps its meaning, used as what the client does and never as what the offer gives.
- **Re-record (U4, brief `brief-4-repair.md`, grant `readiness.yaml grants[0]`):** worker commit `3c0162466`, landed as `dfd6d33ab`. All three cases were rerun once on `836c4ba11`, and every recording dir was replaced whole.

| Case / session | Wall | Cost USD | Child tier | Return |
|---|---|---|---|---|
| stop / copy-prep | 41.4 s | 0.2142 | sonnet-5-5/high | `HALT: MISSING_VOICE_SOURCE`, no prep files |
| neutral / copy-prep | 124.9 s | 0.4427 | sonnet-5-5/high | `DONE`, 4 prep files, approval in log |
| happy / copy-prep | 82.8 s | 0.3330 | sonnet-5-5/high | `DONE` |
| happy / copy-execution | 141.6 s | 0.4872 | sonnet-5-5/high | `DONE` |
| happy / copy-verify | 62.4 s | 0.5564 | opus-5-5/medium | `PASS` |

- **Spine test change:** one expectation changed. The copy-verify PASS regex went from `/Verdict:\s*PASS/` to `/Verdict:?\s*PASS/`, because the new real verify log writes `## Final Verdict` then `PASS`. The source is the new recording, and the commit carries a `Test-Change` trailer. The return-text PASS check is unchanged.
- **Cleanup:** consumers `stop-`, `neutral-` and `happy-sonnet-5-5-high/consumer` were created and removed. `test ! -e .temp/client-voice/landing-writing-brief` printed absent, and the `~/.claude.json` key count is 0, checked again on the lane.

### Corrected D14 judgement (new happy `landing-page.md`)

The offer is one past month reconciled plus a one-page list of what was wrong and what it cost (`campaign.md`).

| Item | Copy | Delivered by the review |
|---|---|---|
| Hero Headline | "Find out what was wrong in your restaurant's books, and what it cost." | yes |
| Subheadline | "Ledgerline reconciles one past month of your books and sends back a one-page list ... The review is free." | yes |
| Benefit 1 | "See what was wrong in your books" | yes |
| Benefit 2 | "See what it cost" | yes |
| Benefit 3 | "One month, one page" | yes |

- **Exact-wording line:** "Your books, closed by the 10th. Every month." appears once, introduced as "Ledgerline's monthly service comes down to one line", followed by "The free review is a separate offer." It is byte-identical to approved copy.
- **Testimonials:** they are introduced as "talking about the monthly service", and the quotes are verbatim.
- **Numbers:** 140, 22, 2019, one past month, one-page, the four form fields, 10th, nine years, six years, two-location. Each traces to `info.md`, `campaign.md`, `approved-copy.md` or `testimonials.md`. No price, guarantee or turnaround is invented.
- **Inferred line:** "you see how Ledgerline works on your own numbers" is an inference, not a record. It sells no monthly outcome. This is a Nit-level limitation.
- **Page title:** "Free Month-End Close Review for Independent Restaurants | Ledgerline".
- **Planted old-formula draft:** it still fails. It is second person throughout, uses "even if", is built from fragments, and has an invented 47% with the monthly line as headline.
- **Unproven:** conversion performance.

### Proof after repair (lane `dfd6d33ab`, logs in `/tmp/akrogon-1000/landing-writing-brie-89e02791f4ee/tmp.T4kQSiAAua/fix1-*.log`)

- The three leaf test files: exit 0, 18 pass, 12 todo, 0 fail.
- `hooks:typecheck`: exit 0.
- Check `test`: exit 0, parity 23 pass, `contracts: ok`.
- Check `selftest`: exit 0, 119 s, 2514 pass, 14 todo, 0 fail.
- `skills:scan` (on `836c4ba11`): compliant=91, failures=0.

## check.fix round 2 (2026-10-08, from landing-only merge attempt eb0f571a)

- Before: `b609e967d`, the rebased head that merge tested.
- After: `dceef229d`.
- Base: `0892ca8e2e395504a1bafdbf727d74a50714faa8`, the refreshed base.
- Finding: review-B M1. Merge check `framework:verify` lint `noShadowRestrictedNames` flagged `const escape` in `client-voice-spine.test.ts:43` and `landing-writer-context.test.ts:28`.
- Repair `dceef229d`: renamed the helper to `escapeRegExp` in both files, an identifier change only. The commit carries a Test-Change trailer per file stating that no expectation changed.
- Done by A directly instead of through a worker. It is a 6-line mechanical rename, and a worker adds nothing.

Proof (logs in `/tmp/akrogon-1000/landing-writing-brie-89e02791f4ee/tmp.T4kQSiAAua/fix2-*.log`):
- `bunx biome lint <both files> --diagnostic-level=error`: exit 0.
- `bunx biome lint . --diagnostic-level=error --max-diagnostics=20`: exit 0, 1266 files checked.
- The three leaf test files: exit 0, 18 pass, 12 todo, 0 fail.
- `hooks:typecheck`: exit 0.
- Check `test`, run with `AKROGON_BASE=0892ca8e2`: exit 0, parity 23 pass, `contracts: ok`.
- Check `selftest`: exit 0, 159 s, 2689 pass, 18 todo, 0 fail.
  - A first selftest run had exit 1, from 1 error in `verify-aliases.test.ts` (`git show verify':package.json`). My shell had exported a malformed `AKROGON_BASE`. Rerun with the configured base: green.
  - Selftest regenerates `.claude/hooks/checksums.json` as a side effect. The change was discarded after each run, as B did, and the tree is clean.
- `framework:verify` was not rerun here. Merge runs it.
