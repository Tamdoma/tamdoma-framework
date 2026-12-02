# Review A — trigger-build-variables

Reviewed head: `198001547a3922b05beafebcb2150757484fcb23` (branch `trigger-build-variables`, diff vs `origin/main` `62a67b1670`).
Verify receipt: `implementation/check-cheap-1796134971808-880333.log` green at the reviewed head; `check-impl-proof-cf-workers-deploy` (669 tests) and `check-impl-proof-hooks-verify` both pass at the same head. No re-run needed: head unchanged since verify.

## Scope verified before verdicts

- All four done-criteria traced condition-by-condition against the diff: prep/schema surface, static production+preview PATCH shape and ordering before `runFirstBuild`, EmDash entries beside `SITE`/`BUN_VERSION` in bring-up and confirmed go-live, `MISSING_ENV` read placement before mutations/wrangler, dry-run/unconfirmed no-read gating, absent/empty `build_env` call shape, redaction registration through `readSecret` covering raw and JSON-escaped forms.
- Test-Change trailer claims hold: the adapted fake clients only implement the new interface member; no existing assertion meaning changed. The three fixture corrections (`workerSettings` bindings shape, unconfirmed DNS-preview chain, non-placeholder stale record) match real product behavior verified in the source.
- Every cited log exists; deliberate-break receipts show red for each of the five breaks.
- cf-transport redacts all error bodies, so the echoed-secret leak path is sealed end to end.
- `readSecret` reads process env only, matching the brief; no `.env` fallback exists.
- Doc sweep: skill pages do not describe trigger PATCH contents, so no documented behavior contradicts the diff; `preflight.md` already covers `MISSING_ENV` generically.

## Verdicts

### Fix 1 — both schema files were rewritten wholesale, burying a 12-line clause in 673 changed lines

**File:** `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (+315/−58) and `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (+358/−59)
**Evidence:** `git diff origin/main...HEAD` reindents every compact array in both files (one element per line, e.g. the `required` arrays and `enum` lists). I verified semantically in Python: after deleting the added `build_env` clause, both files are **byte-for-byte semantically identical** to `origin/main` — every other line changed is pure reformatting from a `json.dump(indent=2)`-style rewrite.
**Consequence:** `git blame` for every line of both schemas now resolves to this leaf, destroying annotation history for unchanged clauses; the real 12-line contract change is unreviewable inside the noise; and every parallel leaf touching either schema inherits spurious merge conflicts across the whole file.
**Source class:** maintainability defect with concrete, ongoing consequence.
**Repair:** regenerate both files from the `origin/main` originals with only the `build_env` clause inserted in the files' existing compact style; the resulting diff should be the clause alone.

### Nit 1 — confirmed EmDash go-live reads declared values even when `api_preserved` means no PATCH will use them

`runGoLive` gates the read on `config.worker.runtime === "emdash"` alone (deploy-core.ts:1251). A hand-edited config with `durability_model: "api_preserved"` would halt `MISSING_ENV` for a value no PATCH consumes. No realistic source exists — prep only emits `config_declared` and the lane is excluded from `dev-build-emdash` — so this stays a Nit.

### Nit 2 — the rerun half of T2.1 asserts PATCH counts but not body equality

The criterion is "a rerun sends the same set of PATCHes"; the test asserts each trigger is PATCHed twice but never compares the second round's bodies to the first. Both PATCHes come from one unconditional construction path, so a divergence regression requires a new conditional — coverage gap only, no defect behind it.

## Test and doc review notes

- New tests are strong: real-transport proofs through `createCfRestClient` against recorded fake fetch, ordering assertions by request index, zero-mutation/zero-spawn MISSING_ENV proofs, artifact scanning across halt message, error record, dispatch log, deploy.yaml and wrangler.jsonc in T3.5. No mock-the-middlemen failures found.
- `afterEach` restores `process.env` wholesale, so fixture env vars cannot leak across tests.
- No documented behavior contradicts the diff; no lesson candidates worth recording from this seat.
- Red-first evidence is genuine: the red logs at `check-plan-*` predate the implementation commit and fail on the expected missing surface.
