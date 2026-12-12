# Implementation report: update-skips-link-word-fit

Base: `94b651808c6f2c849c41c331e5a9a0d02872064b` (= `origin/main` at refresh; fetch moved nothing, no rebase needed). AKROGON_BASE refreshed from `akrogon config`: `94b651808c6f2c849c41c331e5a9a0d02872064b`.
Head: `298cd89568e114649f5d5b864a9a879937d0d1d2` (`81cc8afe59` planned kept test, `9afa81d384` implementation, `298cd89568` census reason).

## Changed files

- `.claude/skills/_shared/scripts/site-draws.ts`: `DrawPreview` gains optional `update_mode`; `previewSiteDraws` sets it from `drawScope` (`updateMode`) at every return; `recordedFitPreview` sets `false`. Plan D1.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`: first line of `clientLinkSitesForPreview` returns `[]` when `preview.update_mode === true`, before the `anchor_distribution`/`persona_angle` checks. Plan D3. `assertClientLinksUsable`, `missingClientLinkWords`, `buildEligibilityFile` unchanged.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`: update-cycle preview carries `client_link_sites: []` so step 2 judges no words; word-less bound file checks `OK` there.
- `.claude/test-growth/update-skips-link-word-fit.md`: census reason for the planned kept step (+64 lines in `.claude/skills/arch-discover-providers`), required by `check:test-census` (first verify red, below).

## Proof, criterion 1 (update cycle)

Recorded run `recorded-final` on head `298cd89568`, exit 0, all legs PASS:

```text
UPDATE preview code=0 client_link_sites=[]
UPDATE freeze-stray code=1 stderr=HALT: ... site-1 is not a listed client-link site
UPDATE dilutor-fit --check code=0 stdout=OK 78 pages
UPDATE build-pools --check code=4 stdout=MISSING topic-facts.json (no MISSING_WORDS)
UPDATE freeze-pages-only code=0 client_links=null
SUMMARY failures=0
```

Artifact: `implementation/check-recorded-final-1797039946872-4039429.log`.
Kept step `update cycle preview lists no client-link sites and refuses judged words` in `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` passes (targeted run `check-dilutor-targeted-1797039888143-4022456.log`, 5 pass 0 fail, on `9afa81d384`); it covers preview `[]`, stray refusal, no-key freeze, empty-list freeze, and `--check` OK.

## Proof, criterion 2 (fresh network)

Same recorded run, head `298cd89568`: `FRESH preview code=0 client_link_sites=["site-1","site-3","site-4"]`, `FRESH freeze-pages-only code=1 ... site-1 has no client link words`. Kept criterion 6 and 2/4 tests pass in the targeted run above.

## Commands

- `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` via `akrogon run-check --name dilutor-targeted`: 5 pass, 0 fail. Wall time under 1 minute.
- Recorded run via `akrogon run-check --name recorded-green` (head `9afa81d384`) and `--name recorded-final` (head `298cd89568`): both exit 0, `SUMMARY failures=0`. Wall time under 1 minute each.
- `akrogon verify` first run on `9afa81d384`: red, only `check:test-census` (arch-discover-providers +64 lines, no reason file); fixed by the census reason commit. Artifact: `implementation/check-cheap-1797039910130-4029915.log`.
- `akrogon verify` on head `298cd89568`: green (`verify cheap: 0`, `verify leaf 298cd89568...: green`). Artifact: `implementation/check-cheap-1797039941345-4037268.log`.

## Known limitations

- In the throwaway fixture, `build-pools.ts --check` still exits 4 with `MISSING topic-facts.json` after the word requirement is gone. That is the fixture's missing topic-facts artifact, not `MISSING_WORDS`; criterion 1 requires only that it does not exit `MISSING_WORDS`.
- No criteria unverified. No paid or live outside call made.
