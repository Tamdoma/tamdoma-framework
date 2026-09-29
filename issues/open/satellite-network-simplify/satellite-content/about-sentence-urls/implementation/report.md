# Implementation report: about-sentence-urls

Base: `9b567de7739ada3b7c40e388286846142736859c`. Committed head: `9c14150ce` ("about-sentence-urls u1: strip links/URLs before sentence splitting"). One worker, one wave, one brief (`implementation/brief-1.md`).

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `aboutSentences` preprocesses before splitting, plan D2 order: existing footer strip, then inline links/images `!?[anchor](url)` to anchor text, `[text][ref]` to text, ref-definition lines removed, autolinks `<http...>` removed, bare `http(s)://` URLs removed, then the existing split/trim/filter. Signature unchanged; `normalizeSentence` and `repeatFindings` untouched (D1, D4).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — one unit test (inline link keeps anchor, bare URL/autolink/ref-def removed, image keeps alt text), one e2e no-finding test (AC3 run-14 repro: site-1 `[permit guide](https://www.cabq.gov/planning/building-safety-division/permits)` vs site-3 `[Water Information](https://www.cabq.gov/water/)`), one e2e still-flags test (AC2: identical sentence with same anchor but different targets flags).

No doc updates: plan names none, and the diff makes no doc stale (no doc describes the split behavior).

## Commands run with results

Worker (worktree `about-sentence-urls-u1`, removed after pick):

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — red before fix: 3 fail / 28 pass, AC3 showing run-14 verbatim (`cross_site_sentence_repeat: "cabq" also on site-3`); green after: `31 pass, 0 fail, 190 expect() calls`.
- `AKROGON_BASE=9b567de77... bun run hooks:parity && bun run contracts:verify` — parity 17/17; `contracts: ok` (pre-existing `test-audit-backlink-portfolio` malformed-`outputs_written` warnings, untouched files).

B on lane head `9c14150ce`:

- `bun test ./.../write-satellite-content/test/verify-network.test.ts` — `31 pass, 0 fail`.
- `bun test ./.../write-satellite-content/test/` — 184 pass / 4 fail; the 4 fail identically on a clean base worktree (batch-admission/phase-close manifest-gate tests + readable-outbound-links AC5.1/AC5.3 assemble-stage `anchor_judgment_body_mismatch`), pre-existing and unrelated.
- `bun run hooks:parity` — 17/17. `bun run contracts:verify` — ok (same pre-existing warnings).
- `bun run test:satellite-fixture-network` — all PASS lines, zero `fail` matches.
- `bun run hooks:typecheck` — clean, exit 0.
- `bun run framework:verify` — exit 1 at `lint`: all findings in `.claude/hooks/...` files and `biome.json`, byte-identical to base (diff touches neither); zero findings in the 2 changed files across 877 checked. Red-at-baseline leg reads as "no new errors" per learnings; holds.
- Post-lint suites run individually (lane): all PASS except `test:cf-workers-deploy`, `test:satellite-vocabulary-enums`, `test:render-satellite`, `test:audit-satellite-network`, `test:satellite-update-discard`, each failing identically (same signatures, e.g. `sentence_length_variance:0`, `ENUM_CHECK FAIL`) on a clean base worktree — pre-existing, unrelated. Note: `/tmp` inode exhaustion (100%) fails tempdir-based suites environmentally; reruns used `TMPDIR` under the worktree.
- `bun test ./.../arch-define-entity/test/editorial-identity-e2e.test.ts` — 1 pass / 1 fail, identical at base (fixture crash `brief.client_link` undefined before any repeat check); pre-existing, unrelated.

Artifact paths: brief at `implementation/brief-1.md` (this folder); no other artifacts (all evidence inline in test output).

## Known limitations

- Ref-definition regex treats any prose line starting `[label]: <token>` as a definition (plan-blessed regexes).
- `![alt][ref]` leaves a stray `!` before alt text; punctuation-normalized away in comparison.
- URL removal can leave double spaces; `normalizeSentence` collapses whitespace.
- `/tmp` on this host is inode-exhausted; tempdir-based suites need `TMPDIR` redirected until the host is cleaned (environmental, not leaf-related).

## Unverified criteria

- None. AC1-AC4 verified: AC1/AC2/AC3 by red-then-green unit+e2e tests; AC4 by the suite runs above with the red legs (`framework:verify` lint, 4 skill tests, 5 post-lint suites, editorial-identity-e2e) each proven identical at clean base `9b567de77`.
