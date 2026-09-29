# Review B: editorial-identity

Base: `dfaefb46b`. Reviewed head: `40ab0405b` (lane clean, no `issues/` paths on branch).
Verdict: nits.

## Method

Blind review (peer review not read). Inspected the full diff base-to-head against plan D1-D16/AC1-AC9, brief criteria 1-9, design exclusions, and the implementation report; opened every doc page describing changed behavior; grepped for stale section names, phrase lists, and uncaptured stagers.

## Findings

No Fix. One Nit:

- N1 (doc precision): `write-satellite-content/subroutines/targeted/page-kind-about.md` still says the allowlist holds "approved names, aliases, credentials, and affiliations from `persona_path`". Since D6 the allowlist also admits dossier names and `supplied_facts.author_name`, and the reader contract is the brief's field. U8 fixed the sibling claim in `SKILL.md:137` but missed this line. Suggest "from the brief's `proper_noun_allowlist`" wording. Non-blocking: pre-existing looseness, writer behavior unaffected.

## Accepted deviations (not findings)

- R1 halt code `identity_pool_exhausted` (plan D4 named `identity_pool_too_small`): brief criterion 3 requires only the halt plus both counts in the message; landed code satisfies it. Accept.
- R2 planner reservation via config-order blacklist plus post-draw peer retry instead of literal pre-scan-into-seed: literal D4 contradicts brief criterion 8 (seed-fed blacklist breaks byte-identical update redraws; empirically reproduced). The shipped mechanism preserves every brief criterion and is covered by planner tests plus the e2e (trailing 1.1.0 peer reserved, update rerun byte-identical). Accept.
- R3 renderer 1.1.0 freeze: required by the persona bump (`run-render-sites` was green at base, 8/11 red without it). Designed path, `renderers/1.0.0/` untouched (zero paths in diff), expectations recorded via the freeze script only. Accept.
- R4 scenario injection of 1.1.0 plus era-shaped persona staging: keeps base-green scenarios green; default-mode 1.0.0 mismatch verified identical at base (pre-existing). Accept.

## Coverage checks

- Brief 1: pool 20/20 unique, nonblank, ban-tested, no digits; U8 per-record review in report. Brief 2: identitySeed separate from deterministicSeed; legacy regression table exact; `persona_id` formula untouched. Brief 3: distinct ids, trailing-peer reservation, 21-site halt naming 20/21, rerun identical. Brief 4: `supplied_facts` optional, config stays 0.5.0, author name through assembly/verify/repair brief (e2e asserts all three), empty fields infer nothing. Brief 5: single `briefJson` sets both fields on initial and update briefs. Brief 6: about sections rewritten, single canonical disclaimer file with pointers in all 14 page-kind files, evidence marking with count/presence/hash enforcement, no phrase list anywhere (grepped). Brief 7: repeat pass reads About bodies plus verbatim-gated marked disclaimers across affected and ledger peers, skips supplied strings, emits `cross_site_sentence_repeat`/`paragraphs` on affected pages only through the existing repair flow, never halts, never writes peers. Brief 8: e2e drives real generator/planner/prep/assemble/verify, asserts the full list, prints `E2E_TEMP_ROOT`, temp dir confirmed present. Brief 9: checks below.
- Design exclusions hold: `personaId`, business-name, archetype, and voice-seed code paths unchanged (one trailing comma only); `schema-mapper.ts` untouched (its test stages 1.1.0 fixtures).
- Tests: no mocks of units under test; new tests assert codes, counts, hashes, and fixed references only. No `AREA.md` in diff. No documented behavior changed without a doc update; unchanged doc pages re-read for stale claims (one Nit above).

## Verification evidence (rerun on reviewed head)

- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` → 2 pass / 0 fail / 459 expects.
- `bun run hooks:parity` → 17 pass / 0 fail. `bun run contracts:verify` → ok (pre-existing warns only).
- `git diff --name-only dfaefb46b..HEAD | grep renderers/1.0.0` → zero paths. `founding-story|team-snippet` grep over `.claude/` → zero hits.
- Pre-existing failures confirmed identical at base by B during implement and left untouched: `phase-close.test.ts` 3 fails, `test:renderer-expectations` default-mode 1.0.0 mismatch.
