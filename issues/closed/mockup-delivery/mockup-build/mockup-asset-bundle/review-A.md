# review-A: mockup-asset-bundle

Base `9722632da1f732838e7a627376ec23a97ad38ad5`, reviewed head `7f1526128e29fb6f4b869eea7fe1b8b41959f405`.

## Verdict: ready

## What was inspected

Full diff `9722632da..7f1526128` (69 files, +3706/−47): `mockup-bundle.ts` (staging + adapter), `validate-orchestrator-work.ts` worker-binary-write branch, the 9-file `design-create-mockup` instruction sweep, `record-mockup-bundle.ts`, `mockup-bundle.spec.mjs`, committed recordings/evidence, `media-intake-spine.test.ts` stage-4 blocks, `mockup-bundle.test.ts`, `default-browser-policy.ts` allowlist line.

## Findings

None. No Fix, no Nit.

## Evidence per criterion

- **C1** (prefix-safe folders at both mounts): `e2e/mockup-bundle.spec.mjs` loads each folder at `/<name>/` and `/mockup-bundle/homepage-mockups/<name>/`, asserts zero escapes and zero media/asset 4xx-5xx. Committed `evidence/mockup-bundle/server-logs/*.json` show only in-prefix requests; spine test re-asserts this replayed.
- **C2** (provenance, hash equality): `stageMockupBundle` re-hashes each copied file against the map and writes `assets/provenance.json`; AC1 test + recorded `recordings/mockups-finalize/artifacts/*.provenance.json` match real bytes.
- **C3** (staged first, binary writes refused, stale pool → optimizer): `readFreshMap` applies the same currency bar as `validate-photo-intake.ts` (membership, source hashes, RECIPE_VERSION, output bytes) and reruns the optimizer once when stale. `validateWritePath` refuses `WORKER_BINARY_EXTS` inside `caller.agentId`-declared windows; transcript scan shows zero binary Write/Edit across both batch sessions.
- **C4** (logos byte-identical): optimizer copies logos verbatim; staged logo `assets/photos/logos/logo-54d079bb.png` hash-equals source bytes; AC1 asserts.
- **C5** (pool rerun doesn't change a bundle): bundle bytes are copies; AC5 test reruns the pool under a second output and asserts byte-identical.
- **C6** (adapter returns bundle bytes; replaced pool still resolves; missing derivative named): `resolveReviewedBundle` reads only `bundleDir`, verifies every hash, throws `MOCKUP_BUNDLE_DERIVATIVE_MISSING: <delivered_path>`; AC6 tests cover deleted pool, missing file, corrupt bytes, missing/malformed provenance.
- **C7** (no doc states resolve-under-media_path): AC9 scan green; live `input-resolution.md` still owns the input (unchanged, correct); `design-variant-batch` carries no media_path rule text.
- **C8** (recorded real, metadata committed): `fixtures/mockup-bundle/README.md` names model/date/revision/command; `walk.json` + 4 `session.json` + transcripts committed; tier pins verified via `checkChildTier` at record time and replayed.
- **C9** (spine stage 4 real): 4 real test blocks; `stage-4-mockup-bundle.standin.json` deleted with cited `Test-Change:` trailer.

## Checks run for review

- `bun run hooks:selftest` → 3045 pass, 0 fail (run during implement after the allowlist repair).
- `bun run hooks:parity` → 23 pass; `bun run contracts:verify` → ok; `bun run hooks:typecheck` → clean.
- Doc-surface sweep: no remaining `resolves under media_path` phrasing outside legit input-key mentions; AREA.md untouched (none in diff); recordings carry no secrets.

## Notes for the record

- `record-mockup-bundle.ts` spawns the optimizer via `process.execPath` (bun) — correct under the bun runtime contract.
- `resolveReviewedBundle` trusts provenance `delivered_path`s (no `..` guard): bundle contents are already the trust boundary; no extra authority gained. Deferred, not filed.
