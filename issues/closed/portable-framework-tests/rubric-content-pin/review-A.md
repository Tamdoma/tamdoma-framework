# Review A: rubric-content-pin

Base `048383df93`, reviewed head `9e72d8b9fc` (commits `2d810372e` tests, `f2a550be1` product+fixtures, `9e72d8b9f` Test-Change trailer record, empty). `akrogon verify` green on `f2a550be1`; trailer commit changes no file.

## Judged against

plan.md D1–D11, brief criteria 1–4, design owned-surfaces/exclusions, report.md evidence.

## What I checked

- `gitBlobId` framing (`blob <len>\0` + bytes, sha1 hex) matches `git hash-object` semantics; agreement test covers empty/1-byte/repeated/random inputs. Single export point, shared by driver and pin (criterion 4).
- `rubricBlob` computed after `launchFor`, before `startedAt`/launcher — "immediately before launch" holds; D8's mid-launch rewrite proves the recorded id is pre-launch. `spec.kind === 'rendered-review'` gate is the only writer of `rubric_blob`; `runKind` is the sole evidence writer (checked: evidence object built once, written once).
- `copyEvidenceToFixtures` moved to `main`'s loop — an exported `runKind` call cannot overwrite committed recordings; `main` behavior identical (same order, same `fixtureRelFor`). `KindRow` keeps `kind`+`fixtureDir` for the print/failed filter.
- Pin path has no commit resolution: `git show` gone, remaining spawns are `hash-object --stdin` (content addressing, clone-safe) and `bun DRIVER` (dry-run). `rubricPinFailures` collects, never short-circuits; undefined → "missing", anything else ≠ expected → named mismatch; `pinFailureText` appends re-derive + `rubric_blob` guidance. Criterion 2's "names each" and "tells the author" both exercised by the negative test.
- Depth-1 clone run (`check c1-depth1-clone-pin`): `97d9a9ebb…` absent via `git cat-file -e`, pin green — the exact criterion-1 boundary, file:// transport so depth-1 is real.
- Criterion 3: evidence.json diff is `+ "rubric_blob"` ×4 only; `source_revision`/`re_derived` untouched; README dated notes kept as history, undated binding-rule sentences corrected, pin note appended naming the carried id.
- Exclusions respected: no `package.json` script wiring, no rubric edit, no `re_derived` writer, no recorded-output changes (standing design).
- No AREA.md/docs page changed; changed behavior is internal to the proof driver + pin test. Documented-behavior line: no agent-facing doc claims altered beyond the README pin instructions, which now match the code.
- Grants: none; no covered launches; count audit trivially clean.
- 46/46 tests in the touched file green; typecheck clean; trailer record satisfies the fixture-path Test-Change rule (evidence.json/README under `tests/fixtures` match `src/test-files.ts`).

## Findings

### Nits

- **N1 — stub/distinct-15 README**: the 2026-10-27 dated note's undated closing sentence now says the pin binds `rubric_blob`, which did not exist at that date; a reader could read it as the mechanism at re-derivation time rather than today. Deferred: the immediately following appended paragraph states the current binding plainly, and the dated notes are historical records anyway. Promote to Fix only if an author actually re-binds via `re_derived.revision` following that line — no current instruction does.

No Fixes. Every criterion proof green on this head; all plan decisions implemented; design exclusions honored.

## Verdict: nits
