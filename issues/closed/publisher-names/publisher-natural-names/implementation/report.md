# Implementation report: publisher-natural-names

Serial-solo (single unit per plan). Base `7aa04d702ba1`, head `093dd864bc8`. No grants, no env, no paid calls, no workers.

## Commits

- `a405e3633` test: criterion tests (topic-facts.test.ts C2/precidence cases, prepare-briefs.test.ts #635 case) — committed before product code.
- `3ec91dbdb` feat: `CAPTURE_MIN_CHARS` removed; `usable` = 2xx status with non-empty normalized text; `--preview` prints `error_page_tokens` per capture; `ERROR_PAGE_TOKENS` exported from build-pools.ts.
- `093dd864b` docs: `subroutines/finalize/topic-facts.md` and `SKILL.md` floor text replaced with the usable rule and the printed-token evidence.

## Refresh

`git fetch origin` + rebase onto `origin/main`: already current at base `7aa04d702ba1`, no commits moved, `AKROGON_BASE` unchanged.

## Proofs

- C2 `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` on `093dd864b`: 9 pass 0 fail. `check impl-c2-topic-facts: 0` — `check-impl-c2-topic-facts-1794937121739-2073435.log` (seconds).
- C1 `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` on `093dd864b`: 62 pass 0 fail. `check impl-c1-briefs: 0` — `check-impl-c1-briefs-1794937122796-2073616.log` (seconds).
- `akrogon verify` on `093dd864b`: green (full receipt recorded by the command).
- Planning-era evidence (plan.md holds the lines): intended red with floor restored, token line removed, and deliberate breaks on the status clause, the text clause, the publisher precedence and the fact-publisher map.

## Decisions applied

- `usable` = 2xx + non-empty text. The `> 0` clause keeps non-text bodies (PDF/images write empty text) unusable — the protection the floor proxied — without an unsourced count.
- Publisher resolution kept verbatim (`citation?.publisher ?? capture.publisher ?? hostname`): the chain was already correct at base; #635's defect was the name never reaching it, now proven end to end.
- Records frozen before this leaf keep their stored values until their next freeze: nothing in the diff rewrites or migrates frozen `topic-facts.json`/`citations.json` files (brief criterion 1 tail, B F6).

## Model-facing input changed (standing-design: named, not re-recorded)

`topic-facts.ts --preview` capture entries feed the recorded `finalize/topic-facts` research session (homepage-chain recordings): `usable` now marks short 2xx-with-text captures usable and each entry gains `error_page_tokens`. Capture records' `usable` flag changes the same way for records the session reads. No re-record under this leaf; consumers replay existing recordings.

## Limitations / unverified

- None. Deleted floor assertions were proxies (plan D5); each kept guard got its own case and deliberate-break red evidence.
