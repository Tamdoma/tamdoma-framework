# Plan: about-sentence-urls (synthesis, debate: no)

Direct synthesis from brief + locked design + live surfaces. No positions/rebuttals (debate off).

## Grounding

`aboutSentences` (`verify-network.ts:710`) splits raw bodies on `[.!?…]+`. Verified live with `bun -e`:

- `"See [Water Information](https://www.cabq.gov/water/) for guidance 3."` yields normalized fragments `["see water information https www", "cabq", "gov water for guidance 3"]`.
- Bare URLs, autolinks `<...>`, and ref definitions `[cabq]: https://...` all yield the same `"cabq"` fragment.

That shared fragment on two sites' about pages is the run-14 false positive (`live-replay/.../report.md`, blocker #8). `normalizeSentence` and the repeat rule are correct; only the splitter input is wrong.

## Decisions

- D1: Preprocess inside `aboutSentences` only. Signature `aboutSentences(body: string): string[]` unchanged. `normalizeSentence` and `repeatFindings` unchanged.
- D2: Preprocess order on the body: existing footer strip, then inline links and images `!?[anchor](url)` to anchor text, then ref-style links `[text][ref]` to text, then ref-definition lines (`^[label]: url`) removed, then autolinks `<http...>` removed, then bare `http(s)://` URLs removed. Then the existing split/trim/filter.
- D3: Images keep alt text as the anchor (same as the `scanPageLinks` reader-view in `content-weaver-contract.ts:741`), not dropped. Alt text is reader-visible prose for comparison purposes.
- D4: No export from `content-weaver-contract.ts`, no new module. Local regexes in `verify-network.ts`, matching the existing codebase pattern (`stripLinks` in `assemble-page.ts:179`, `stripMarkdownLinks` in `content-weaver-contract.ts:691`, `bodyLinks` regex). Design ownership stays `aboutSentences` + its tests. No live-replay change (excluded by design).
- D5: Tests extend `verify-network.test.ts` only: unit cases for each URL form plus two e2e `runVerify` cases (shared-URLs-no-finding incl. the cabq.gov run-14 repro; shared-sentence-with-link still flags on anchor text). Existing tests unchanged; the `editorial-identity-e2e` planted "One person." repeat is plain prose and stays green as regression cover.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (~700-870: `aboutSentences`, `normalizeSentence`, `repeatFindings`)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (helpers `makeRepo`/`writePage`/`runVerify`; sentence test ~1107; repeat tests ~1215-1360)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:741-772` (`scanPageLinks` reader-view semantics, reference only)
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` (blocker #8, run-14 evidence)

## Interfaces

- `aboutSentences(body: string): string[]` — signature unchanged. No new interfaces, no new exports.

## Acceptance criteria

- AC1 (brief 1): two about bodies sharing only URLs (inline link, bare URL, autolink forms) with different surrounding prose produce no `cross_site_sentence_repeat` finding.
- AC2 (brief 2): two about bodies sharing a real prose sentence still produce the finding, including when that sentence contains a link, compared on anchor text (same sentence, different link targets, still flags).
- AC3 (brief 3): an e2e test reproduces run-14 with cabq.gov links from site-1 and site-3 style bodies (e.g. `[permit guide](https://www.cabq.gov/planning/building-safety-division/permits)` vs `[Water Information](https://www.cabq.gov/water/)`) and asserts no finding.
- AC4 (brief 4): `bun run test:satellite-fixture-network`, the write-satellite-content suite, `bun run hooks:typecheck`, `bun run framework:verify` pass.

## Checklist

1. `.claude/skills/write-satellite-content/scripts/verify-network.ts` — add URL/link preprocessing to `aboutSentences` per D2/D3. Covers AC1-AC3 logic.
2. `.claude/skills/write-satellite-content/test/verify-network.test.ts` — unit cases (inline/bare/autolink/ref-def/image; link-sentence keeps anchor) + e2e no-finding case + e2e still-flags case. Covers AC1-AC3 evidence.
3. Docs: no agent or human doc affected — grep confirms no doc outside `verify-network.ts` and its test names `aboutSentences` or the split behavior, and `write-satellite-content/SKILL.md` makes no claim about sentence splitting.
4. Run concrete verification below. Covers AC4.

## Concrete verification

From the worktree root, in order:

```sh
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
bun test ./.claude/skills/write-satellite-content/test/
bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
bun run test:satellite-fixture-network
bun run hooks:typecheck
bun run framework:verify
```

## Credentials

None. The design names no variable, so no `.env` presence check applies. All proof runs offline on fixtures. No paid API (operator constraint 2026-09-25).

## Open limitation

Shortcut ref links `[text]` keep their brackets in the raw sentence (brackets vanish under `normalizeSentence`, so comparison is unaffected); the ref-definition strip covers single-line `[label]: url` definitions only; bare-URL strip covers `http://`/`https://` only. Bodies are weaver-produced inline-link markdown, so these shapes do not occur there; the handling exists for robustness under the repeat pass's never-halt rule.

## Dependencies

None. No ordering required.
