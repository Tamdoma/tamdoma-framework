# Brief-4: audit contract branch, contrast fixes, #59

## 1. Goal

Branch the satellite audit on the recorded contract, serve everything over HTTP, fix large-text units, and close #59 on the legacy path. Plan D1 (payload hash), D4, D10, D11, D13, D14; brief C9, C17, C18, C20, C21 (C22 audit refusals included here).

## 2. Numbered acceptance criteria

1. Renderer required inputs drop `chosen-ds.json` and `anonymizer-summary.json`; renderer payload is `_schema_version 3.0.0` with `build_record_hash` (no `anonymizer_summary_hash`); `design_system_slug` is `tokens-` + first 12 hex of `input_hashes.tokens`; consumers accept 2.0.0 and 3.0.0 and validate the version read; legacy 2.0.0 payloads still validate; legacy inputs/parsing unchanged except #59.
2. Renderer parsing is `parseContrastTokens` then `checkSatellitePairs`; each JSON-LD `_identity_binding_hash` re-derived with plan-script's live `identityBindingHash` (import from `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`); legacy hashes never re-derived.
3. Audit reads every page, Lighthouse, and contrast evidence over shared `serveStatic` (null transform, closed on halt); zero `file://`/`pathToFileURL` remains in audit-core.ts. Core runs read recorded Lighthouse output; `test:audit-satellite-network:integration` runs real Lighthouse on a fixture site and returns a report.
4. Every emitted page passes `checkGeneratorMetadata`; a negative fixture injecting `data-astro-cid` into one page fails it.
5. `isLargeText` is 24px normal / 18.67px at weight >= 700. Boundary tests: 23.99px@400 needs 4.5, 24px@400 needs 3; 18.66px@700 needs 4.5, 18.67px@700 needs 3; 20px@699 needs 4.5; `evaluateTextStyleEvidence` flags 18px normal at 3.5:1.
6. #59: new `parseLegacyContrastTokens` accepts extra `surface` keys while `surface_foreground` and text roles stay exact; `parseContrastTokens` still halts on extra keys. Fixture with reported tokens (`surface.tint` `#F8EEE1`, hero bg `var(--surface-tint)`) and real hero text passes parsing, `validateStaticSemanticCarrier`, and `evaluateTextStyleEvidence` through the legacy build path; legacy carrier repair uses only base/card/elevated. If admission needs a semantic-carrier-contract change, stop and report C21 unmet (do not change the contract).
7. Audit refusals (C22 audit half): renderer site with `already_anonymized` summary and no record refused; legacy site with record and no summary refused.

## 3. Read-first list

- Plan D4/D10/D11/D13/D14, design "Audit contract branch", "Legacy #59", "Lighthouse"
- audit-core.ts (inputs ~:560-574, payload ~:488, slug ~:647-652, generator ~:757, contrast evidence ~:812-920, lighthouse ~:1061), audit-io.ts, run-fixtures.ts (handoff + recorded-output patterns), contrast-core.ts (parse/check/roles)
- Brief-1 `serveStatic` + build-record; brief-2/3 renderer output + expectations (fixture dists to audit); live `identityBindingHash`
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit audit-core.ts: contract branch via `ledgerBuildContract(ledger)` (read ledger from handoff `ledger_path`); required inputs; payload 3.0.0; slug; parser choice at `readContrastTokenModel`; #50.1 re-derivation; static-http adoption in page/Lighthouse/contrast paths; recorded-Lighthouse default with `--integration` real run (keep `package.json:57` script name).
- Edit contrast-core.ts: `isLargeText`, new `parseLegacyContrastTokens` (superset surface keys, exact roles), legacy carrier repair restriction.
- No change to `semantic-carrier-contract.ts` roles (criterion 6 stop rule).
- Fixtures: renderer-contract site, legacy #59 site, generator negative, audit refusal pair; extend `run-fixtures.ts` following its existing patterns; tests red then green.

## 5. Do-not, reasons and exceptions

- Do not change semantic-carrier-contract.ts: excluded by design; C21 stop rule applies. Exception: none.
- Do not touch renderer source, frozen bundles, expectations, or Q34: briefs 2-3 own them; read their output only. Exception: mismatch return.
- Do not touch deploy preflight: brief-5 owns it. Exception: none.
- Do not rewrite legacy payloads or re-derive legacy hashes: D10/D11 forbid it. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: carrier contract frozen; renderer output read-only; no deploy edits; legacy bytes untouched; mismatch over silent scope change.

## 6. Ordered steps

1. Contract branch + payload + slug + parsers + #50.1 (criteria 1, 2): implement; tests red/green.
2. HTTP + Lighthouse (criterion 3): adopt serveStatic, grep zero file URLs, recorded/integration split; integration run evidence.
3. Generator + large text (criteria 4, 5): negative fixture, boundary tests red/green.
4. #59 (criterion 6): parser, fixture end to end; or stop with unmet report.
5. Audit refusals (criterion 7): two refusal tests red/green.
6. Run section 7 command; repair within this brief only.

Advisory size: about 8 files and under 32 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-7 hold (or C21 explicitly unmet with evidence) with pasted output and section 7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
