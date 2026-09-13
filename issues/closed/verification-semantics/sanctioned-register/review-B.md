# Review B: sanctioned-register

Base: f64ac900b7534813c950a98f776d4aea72f36696
Reviewed head: b764ed163 (leaf branch `sanctioned-register`)
Debate: off — no positions/rebuttals expected.

## Criteria check

1. `sanctions.md` schema doc — present, `sanctions-v1`, all five required fields, exact-or-`*` matching, no-suppression and hand-written rules documented. PASS
2. Resolver `index.js` — CommonJS, `loadSanctions`/`matchSanction`, `TAMDOMA_TEST_SPEC_ROOT` honored, workspace from `state.md` frontmatter, malformed → `SANCTIONS_REGISTER_INVALID`, CLI exit 2. Gate + test-verify + impeccable audit all consult it. PASS
3. `verification.md` Sanctions section — precedence stated: entry beats gate default, hard contract errors always block, malformed fails validation. PASS
4. Fixtures — three cases run the real gate via `TAMDOMA_TEST_SPEC_ROOT`; matched→exit 0 with cited WARN, absent→exit 1, malformed→exit 1 with `SANCTIONS_REGISTER_INVALID`. Verified locally: `[PASS] sanctions-register fixtures verified`. PASS

## Defect hunt

- `SANCTIONS_REGISTER_INVALID` pushed onto `violations` cannot self-sanction: no `custom/`/`template/`/`TS binding/` prefix, `scopePattern` rejects it. Fail-closed holds.
- Sanctioned violations are removed before orphan diagnostics, so `.render-coverage-report.json` reflects post-sanction state; `verify-astro-architecture.js` reads only `strict`/counts/`perPage` — unaffected, and `sanctions.applied` is additive.
- `codePattern` `[A-Z][A-Z0-9_]{2,}` only fires on violations that also carry a scope prefix; uncoded free-text violations are unsanctionable per plan D4.
- test-verify step renumber (3→4) is internally consistent; no other doc references the old number.
- `hooks:selftest` 1455 pass / 0 fail — no verbatim-pinned assertions on edited docs broke (lesson-checked).
- `skills:scan` 78 compliant, 0 failures; `hooks:parity` 36/0; `contracts:verify` ok (warnings pre-existing on `test-audit-backlink-portfolio`, untouched).

## Nits

- N1: `loadSanctions` returns an empty register when no repo marker is found rather than erroring — matches the absent-register contract, noted for reviewers.
- N2: Fixture runner leaves mkdtemp dirs behind, same as sibling fixture harnesses.

## Verdict

ready — all four done-criteria verified with live evidence; no Fix findings.
