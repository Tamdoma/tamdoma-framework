# Review A: package-chrome-freshness

Base `bdea35f0c` → reviewed head `c8c420900`. Initial review, blind of B.

## Scope inspected

- `.claude/skills/_shared/libraries/build-record.ts` — chrome slot unconditional hash; `exemptPackageChrome` per-key skip in `staleBuildInputs`; comment rescoped to `variant_assignment`/`chrome_plan`. Matches plan D1/D2 verbatim; `design` keeps the package-hash branch; `hashFileBytes` fallback keeps chromeless package builds recording EMPTY so the exemption stays reachable per the design's freshness limit.
- `.claude/skills/_shared/libraries/build-record.test.ts` — `makePackageSite` + 4 cases; existing expectations untouched; test commit `31937cffc` precedes product commit `cb3fe49c9` per protocol.
- `audit-evidence/manifest.json` — re-capture diff contains only `build_input_hashes.chrome` (now equal to each site's `content.chrome_json`), evidence keys and timestamps; audit payloads byte-identical.
- Callers (D3 audit spot-check): `resolve-gate.ts:113`, `preflight/index.ts:73`, `run-network.ts:120` all route through `staleBuildInputs` and see the skip; `render-sites.ts:433` writes via `currentBuildInputHashes` so new records carry the real hash; no direct `input_hashes.chrome` comparison exists in production code.
- `Test-Change` trailers: `31937cffc` (test file) and `c8c420900` (manifest under `test/` segment, matched by the path rule) both present and accurately describe the change.

## Verification evidence

- Criterion proof: `check build-record-implemented: 0` on `cb3fe49c9`, 16 pass 0 fail — criteria 1–3 each have a case in the file (new package cases + the two existing non-package chrome cases).
- `akrogon verify` first run red on the intended cause (`CHAIN_EVIDENCE_MISMATCH: build_input_hashes.chrome`), repaired by the error's own named remedy `bun run chain-evidence:capture`; second `akrogon verify` on `c8c420900`: `verify leaf c8c4209000c699361ecee2f3117c18f96f34ee0f: green`.
- Planning red evidence cited in plan.md is consistent with the diff (each violation's red maps to a condition D1/D2 satisfies).

## Docs checked

`dev-render-satellite/SKILL.md` (:129) documents only `input_hashes.design`; `quickref.md` same. `admin-satellite-approve`/`admin-satellite-reject`/`preflight.md` describe hash comparison generically. No doc asserts the removed chrome pin. No `AREA.md` in the diff. No doc behavior claims falsified, with one nit below.

## Findings

### Nit N1 — preflight.md overstates input-hash comparison for the exemption case

`dev-cf-pages-deploy/subroutines/validation/preflight.md:86` says renderer-contract preflight "compares dist to the completed `site-render` receipt plus every recorded input hash, refusing changed inputs by name." After this leaf a recorded `chrome: EMPTY_SHA256` on a package site is deliberately not compared — the design-sanctioned migration exemption. Reproduction: a package site with a pre-change build record and an edited chrome.json passes preflight while the doc claims every recorded input hash is compared. Deferred: the behavior is the brief's criterion-2 outcome, the doc names no specific key, and the consequence is precision only — an operator reading the line during an exemption case sees no refusal, never a wrong refusal. Promoted to a Fix if the wording is shown to mislead a deploy diagnosis (e.g. someone expects a chrome refusal that can never fire for legacy records) or if B judges doc accuracy blocking.

## Verdict

`nits`
