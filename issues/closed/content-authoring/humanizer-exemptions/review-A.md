# Review A: humanizer-exemptions

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: b9e31a42ebbeaad82d100b58da520f1106242583
Debate: off (no positions/rebuttals expected).

## Verification evidence

- `bun run validators:verify-fixtures` — all PASS including new `edge/blockquote`.
- `bun run validators:rule-consistency` — PASS.
- `bun run test:content-quality` — all PASS including `render-ready-conventional-title-terms` (pass) and unchanged `wrong-route`/`nonlisted` (fail).
- `bun run hooks:parity` — 36 pass, 0 fail. `bun run contracts:verify` — ok (pre-existing warnings only).
- Live scenario: `> This actually works.` blockquote → pass; same sentence as prose → `banned-words` fail; mixed `>`/prose paragraph → `banned-words` fail (stays prose, per D1).
- Live scenario: `/terms/` + leaky heading → no violations (slug-scoped exemption, documented limitation); `/conditions/` + `Conditions We Treat Daily` → `taxonomy-particle-leak` fail.

## Checklist vs plan

- D1 splitter: all-`>` pending paragraphs tagged `blockquote`, marker stripped, sentences split normally. Mixed stays prose. Verified live.
- D2 YAMLs: `paragraph-structure` gets `[table, blockquote]`; all nine humanizer rules get `[blockquote]`. Verified all 10 files.
- D3 runner: per-rule `exempts` filter composes with skip-marker filter; hardcoded `kind === 'table'` skip removed; density denominator uses evaluated set. Verified in `runRules`/`runPatternRule`.
- D4 slug parse: traced against `arch-create-ia/SKILL.md` L295-306 — yields `{home, about, pricing, 404, privacy, terms, contact}`; `Named template` row dropped; "When uncertain" yields nothing. First-segment skip verified live.
- D5: `conventional_titles` removed from JSON and interface; no remaining references repo-wide. `contracts.md:233` updated to derived rule.
- D6: both fixtures present and passing; one `expectRun` line added.

## Findings

- N1 (nit): `contracts.md:233` hardcodes the derived slug list "(home, about, pricing, 404, privacy, terms, contact)". Accurate today and it names the IA table as source, but the parenthetical can silently drift if the table changes. Dropping the list or marking it illustrative would remove the drift surface.
- N2 (nit): no `implementation/report.md`. Convention on other leaves; not material here since all acceptance criteria are verified by the commands above.

## Verdict

nits — all acceptance criteria and blocking checks pass; no defects found.

## Merge evidence

Rebased onto `origin/main` adc714582392f20aba4bab4e66f5b6af00ce59f6 (clean, no conflicts). Post-rebase checks with refreshed `AKROGON_BASE`:

- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `test` / `test_changed` (parity + contracts) — pass.
- `bun run hooks:selftest` — 1455 pass, 0 fail.
