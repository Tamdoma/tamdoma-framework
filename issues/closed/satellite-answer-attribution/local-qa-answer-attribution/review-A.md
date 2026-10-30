# Review A — local-qa-answer-attribution

Base `bdea35f0c6` · reviewed head `bee577fdb` (wave-0 test commit `533c05cf03` + implementation `bee577fdb`).

## Verdict: nits

## Evidence

- `akrogon verify` on the head: green (`verify leaf …: green`, receipt-reused tree `c04adf4f8a9f`).
- Criterion proofs kept by run-check: `check render-attribution-green-2: 0` (criteria 1–4, 5/5 pass), `check audit-attribution-green-2: 0` (criterion 5, six `ANSWER_ATTRIBUTION_VIOLATION` cases + `clientInText` + `pooled` + `manifestClientUrl` `CLIENT_ORIGIN_VIOLATION`), `check chain-evidence-capture-2: 0`, `check fixture-network: 0` (criterion 6), `check renderer-expectations-bun143: 0` (1.13.3 reproduces on the project's 1.4.3 binary; runtimes.json carries both).
- Report (`implementation/report.md`) runs the commands `plan.md` names; no planned test skipped or filtered. Two expectation corrections are one-wrong-expectation fixes with cited real sources in `Test-Change:` trailers (removed-node `undefined` in the normalized list; `rendererPin`'s build-record wording) — legitimate, verified against real output.

## Judged decisions

- D1: `RENDERER_VERSION` → `1.13.3`; frozen dir, closure, expectations, runtimes both Buns; earlier dirs untouched (byte-identity check green).
- D2: shared module exports match the plan exactly; both consumers import it; `isLocalQaAnswerAuthorId` matches on fragment only (criterion-2 foreign-URL render green proves it).
- D3: strip runs inside `fillSchemaPayload`, gated `siteType === "local_qa"`; deletes `author`/`url` on every `Answer` (incl. `suggestedAnswer` nesting), drops `answer-author`-fragment nodes and `{"@id"}` refs; every other value passes through. `stripRefs` fragment clause is redundant with the strip pass but matches plan text verbatim.
- D4/D5: `assertAnswerAuthorOrigin`/`answerAuthorTypes`/`ANSWER_AUTHOR_SHAPE_INCONSISTENT` deleted; dilutor `CLIENT_ORIGIN_VIOLATION` retained and proven by the `manifestClientUrl` case. New rule is package-gated (`hasSitePackage`), runs per ld+json payload on every built page, halts `siteId filePath:prop rendered by <pin>, repin to <newest>`; Answer-prop scan precedes the walk so `author` is named for a reinserted author block.
- D6: `patchLocalQaAuthors` and its only call deleted; trace claim confirmed against `schema-mapper.ts` (`Person` whenever `expert_name` set, early return otherwise).
- D7: both SKILL.md sentences landed; `1.13.2`→`1.13.3`. `test-audit-satellite-network/SKILL.md` names the subroutine generically and stays accurate.
- D8: fixture rewrite matches plan; post-removal default + per-surface reinsertion options.

## Nits

- N1 — `jsonLdPayloads` (audit-core.ts L1833) is now dead: its only caller was the deleted `answerAuthorTypes`. Deleting it would be tidier; no behavioral consequence, no criterion affected. Deferred: a six-line private helper's removal is cosmetic churn this leaf can leave for whoever next touches the file.
- N2 — the `stripRefs` `answer-author`-fragment clause in site-dist.ts is unreachable (the strip pass already drops every matching record before `stripRefs` runs). Kept intentionally per plan D3's literal wording; no consequence.

## AREA.md / docs

No AREA.md in the diff. Changed-behavior docs (both SKILL.md files) match the diff; no wrong claims found.

## Fixes

None.
