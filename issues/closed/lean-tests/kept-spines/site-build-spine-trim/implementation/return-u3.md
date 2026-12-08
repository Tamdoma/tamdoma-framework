# U3 return — schema spine trim

Final commit: `3774ec39df3f6775eebddc24c90fbdf880436313` (single commit on the creation commit; no WIP commits existed, so no squash was needed).

Ledger: `implementation/ledger-u3.md`. After-run junit XML: `implementation/after-u3-schema-spine.xml` (29 cases).

## Changed files and reasons

- `.claude/hooks/tests/schema-spine.test.ts` — trimmed 38 → 29 cases per the binding keep list: producer recordings collapsed to one merged case each (dispatch/pin/DONE + handoff inputs + meta-mapping rows), worker recording collapsed with the output-files assertions folded in, noindex folded into the build case (ledgered MERGE); dropped stage table (R-REC), stage-10 staged-emit-only duplicate (R-DUP per plan), negative-matrix SCHEMA_PLANNED_ROUTE_MISSING duplicate of the stage-11 case (R-DUP), plus R-DETAIL/R-REC pins inside the merges ($schema, argv/cwd, meta.json keys, existsSync). Validator hoist (D8): `check-seo-plan.ts` over all three producer stages in `beforeAll` at start position.
- `.claude/hooks/tests/fixtures/schema-spine/` — transcripts stripped (96.8% byte reduction, all four ≥95.7%); 40 files deleted (capture payload dumps ×12, `.astro` build cache ×2, accidental `.build-published.json`, `.gitkeep`, unread wholesale-copy duplicates of frozen `family/`/`fixture-site/` files under `recordings/worker/output/site` and `recordings/worker/inputs`, `recordings/producer-local/output/facts.json`, `stages.json`, unread `family/ia/local.md`+`national.md`). 148 → 108 files, 3.5MB → 348KB. No restorations needed — every reader green on first pass.
- Nothing outside the two owned paths.

## Tests run

- `check u3-pre-schema-spine: 0` — base green (38 pass) before edits.
- `check u3-after-trim-schema-spine: 0` — 29 pass after trim; normalized junit diff vs `baseline/schema-spine.xml` exactly matches ledger-u3 (4 merged names added, 11 baseline names gone, itemized in the ledger).
- `check u3-red-validator-tamper2: 1` — criterion-4 tamper proof: one byte in `recordings/producer-local/output/schema-recommendations.md` (`"body"` → `"bofy"` in the `/contact/` schema-sources entry) → beforeAll fails the file ahead of the first stage case, 0 cases run. Restored, sha256 = HEAD verified.
- `check u3-red-output-files: 1` — criterion-5 planted red: deleted `recordings/worker/output/site/src/pages/index.astro` → first failure exactly at the stage-7 output-files arm of the collapsed recording case. Restored, tree clean.
- `check u3-stripped-schema-spine: 0` — green after transcript strip.
- Deletion-run readers, all exit 0: `u3-delrun-schema-spine` (29), `u3-delrun-batch-lane-fixtures` (26), `u3-delrun-batch-library-map` (6), `u3-delrun-handoff-resolver` (150), `u3-delrun-ia-spine` (206), `u3-delrun-keyword-intent` (17), `u3-delrun-recording-driver-cleanup` (12), `u3-delrun-validate-handoff-schema` (323, wait-bucket green), `u3-delrun-section-reader` (12), `u3-delrun-meta-row-edits` (10), `u3-delrun-meta-content-coverage` (9); second pass after the late `output/facts.json` deletion: `u3-delrun2-schema-spine`/`u3-delrun2-ia-spine`/`u3-delrun2-meta-row-edits`/`u3-delrun2-meta-content-coverage` all 0.
- `check u3-typecheck: 0` — `bun run hooks:typecheck` green (criterion 3).
- `check u3-final-schema-spine: 0` — final green with junit; XML copied into the implementation folder.
- `check u3-verify-committed: 0` — green on the committed state.
- Frozen-input integrity: `capture.ts` sha256 `baeb50dd…` = git HEAD; `family/`, `fixture-site/`, `scripts/` byte-unchanged except the two `family/ia` deletions, which capture.ts never reads; `recordings/producer-local/output/schema-recommendations.md` sha256 = HEAD.

## Known limitations

- `check-seo-plan.ts` does not compare the schema-plan route key set against the page plan: corrupting a schema-plan route key passes the validator clean (first tamper attempt, `check u3-red-validator-tamper: 1`, red only downstream at stage-4/5 consumers). The criterion-4 proof uses a byte inside validator coverage (schema-sources section). Ledgered; no patch per do-not rules.
- `bun test` reports a file-level `beforeAll` failure as `(fail) (unnamed)` with `Ran 1 test` — the tamper-red log shows no per-case rows. Exit code is correct (1); naming is Bun's.
- Transcript `api-request-blob`/user/attachment rows survive only as bare `{type, agentId, sessionId}` envelopes. If a future consumer needs their payload content, the recordings are byte-frozen history — the fields are unrecoverable without re-recording (same tradeoff U2/U6 accepted).

## Unverified criteria

None. All six criteria hold with run-check citations above.
