# Sub-brief 1 — Authority normalizer module + unit tests (U1)

## 1. Goal

Create the single shared authority normalizer per plan.md D1, D2, D3: every composition-section declaration (`content_source`, `content_mapping`, `dataSource`, props-only marker) becomes one union `{kind:'writer',sources}|{kind:'props-only'}|{kind:'canonical',dataset}`, plus a consumer-ID resolver. All later readers import this file.

## 2. Acceptance criteria

1. `normalizeContentAuthority(section)` on `{content_source:'hero'}` → `{kind:'writer',sources:['hero']}`; on `{content_source:['a','b']}` → `{kind:'writer',sources:['a','b']}` preserving order; same for `content_mapping`.
2. `content_source:'props'` or `content_mapping:'props'` → `{kind:'props-only'}`.
3. `dataSource` object → `{kind:'canonical',dataset:<the dataSource object>}` reusing `canonical-data-source.js` helpers (`hasCanonicalDataSource`/`getCanonicalDataSource`/`validateCanonicalDataSource`).
4. Named errors (thrown `Error` with `code` property): `CONTENT_AUTHORITY_MISSING` (no branch present), `CONTENT_AUTHORITY_AMBIGUOUS` (≥2 branches: writer key + `dataSource`, or `"props"` + `dataSource`, or `"props"` in a list — a list containing `"props"` is this error), `CONTENT_SOURCE_EMPTY_LIST` (`[]`), `CONTENT_SOURCE_DUPLICATE` (same ID twice in one list), `CONTENT_SOURCE_INVALID_ID` (non-string item or ID not matching `^[a-z0-9-]+$`).
5. `consumerId(section, normalized)`: non-empty string `section.consumer` wins; else `writer` with exactly 1 source → that source; `writer` multi-source or `props-only` → throws `CONSUMER_ID_REQUIRED` naming the section position; `canonical` → the existing `canonicalDatasetStem(projection, variant)` result. Invalid `consumer` (non-string, empty, non-kebab) → `CONSUMER_ID_INVALID`.
6. Reserved token: a writer declaration whose only source is `"props"` normalizes to props-only (criterion 2), so `props` in a *list* is always `CONTENT_AUTHORITY_AMBIGUOUS`.
7. Unit tests cover every row above including order preservation and the `section.consumer` override on a 1:1 source.
8. `bun test .claude/hooks/tests/content-authority-normalizer.test.ts` passes; file lives under `.claude/hooks/tests/` so `bun run hooks:selftest` picks it up.

## 3. Read-first

- `issues/open/composition-contract/section-content-authority/{brief,design,plan}.md` (repo root checkout, read-only)
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` — module to extend; copy its CJS style and reuse its exports (`canonicalDatasetStem`, `validateCanonicalDataSource`, `hasCanonicalDataSource`)
- `.claude/skills/dev-build-astro/scripts/lib/composition/n1-source.js` — CJS style reference
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` — how CJS modules are imported under `bun test` (`createRequire` or `import pkg from` then destructure)
- `.claude/skills/design-create-compositions/kit/contracts.md` rule 13 — the authority contract this implements
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- NEW `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` — CommonJS `module.exports`; a `code`-bearing `Error` subtype or `halt`-style thrower as fits the codebase's style (sibling modules return error arrays; callers HALT — prefer returning a discriminated result `{ok:true,value}` / `{ok:false,code,message}` matching sibling style if `validateCanonicalDataSource` errors-array style dominates; pick ONE shape, document it in the file header, and make the test assert it).
- NEW `.claude/hooks/tests/content-authority-normalizer.test.ts` — bun:test cases per §2.
- No other files.

Interfaces (binding):

```text
normalizeContentAuthority(section) per §2.1-2.4
consumerId(section, normalized) per §2.5
```

## 5. Do-not

- No edits to `canonical-data-source.js`, `n1-source.js`, or any other existing file — this unit adds, never modifies. Reason: Wave 2 units own those surfaces.
- No fixtures, no spine test, no doc updates — owned by U2/U4.
- Do not invent fields beyond `consumer` and the `props` literal; the declaration contract is locked in the design.
- Return a mismatch with evidence rather than widening scope; exception: a revised brief from A.

## 6. Steps

1. Read the three lib/composition modules to copy style. Decide and document the error surface (thrown `Error.code` vs `{ok:false,code}` result) — match `validateCanonicalDataSource`'s errors-array precedent if practical, else thrown `Error` with `.code`.
2. Write `content-authority.js`.
3. Write the test file covering §2 rows 1–7.
4. Run the two commands in §7; paste output.
Advisory size: 2 files, ~8 turns.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test .claude/hooks/tests/content-authority-normalizer.test.ts
```

## 8. Done-when, evidence, report

All §2 criteria green; both commands pass; commit on detached HEAD in the given worktree, message naming the unit. The new test file needs no `Test-Change:` trailer (new file, not a changed existing one).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
