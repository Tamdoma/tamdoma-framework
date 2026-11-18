# Review A: authoring-quotas

Base `7aa04d702b`, reviewed head `742eb38bc` (diff `origin/main..HEAD`, 5 commits, 21 files).

## Verdict: ready

## Evidence

- Read `plan.md` (D1–D8), `design.md`, `implementation/report.md`, full `git diff origin/main..HEAD`.
- Criterion 1: every D1-inventoried quota line removed and replaced per D2; scan test `.claude/hooks/tests/authoring-quotas.test.ts` green on head (`check-authoring-quotas-scan-1794936285986-1622995.log`, 21 pass). Positive pin holds: `skill.schema.yaml` still `min_length: 200`. Deliberate-break evidence recorded (`check-...-1794936239116`, injected `7+ items`/`40-80 words` fails).
- Criterion 2: named-source sentence present in `whole-skill-default.md` step 7 (lines after `### 7. Build Validation Checklist`), `subroutine-spec-schema.md` `### verification` **Sourcing**, `subroutine-spec-template.yaml` verification comment. States script checks name a one-right-answer source (operator words / outside standard / provider limit / schema-literal) else the model decides and records it. No wording test, as locked.
- `INSUFFICIENT_VERIFICATION` gone from both carriers; `verification` stays required non-empty → `MISSING_REQUIRED_FIELD` covers it.
- Keeps verified against plan D5: schema char bounds, `procedure_steps` ≥3, `5-10` steps, `80-150` lines, `meta-create-blueprint` `20+ characters`, `partitioned-skill-template.md:124` `10+ units` batching threshold, `creating-components.md` `3+` heuristics — none are counts of checks/verification-items/description-words.
- `docs/llm-context.md` edit (plan D4 addition): holds the only leftover `(40–80 words)` bound; removal justified and consistent with criterion 1.
- `git grep` over `.claude` (excluding fixtures/recordings/issues) shows no remaining quota literal on the authoring surface; other rule packs (`admin/architecture/design/development/testing/writing.md`), `creating-skills.md`, `_shared/common-boilerplate.md`, `principles-meta.md`, `meta-create-blueprint`, orchestrator `verification.md`/`parallel.md` carry none.
- Test-Change trailers: `f743eccba` (test added), `17d687e45` (pattern corrections — live-run evidence: `within 5-7 words` proximity rule and `procedure_steps` "at least 3 items" were false matches; scanned set unchanged; deliberate break still red), `742eb38bc` (spec-path doc flagged by the `spec/` path rule — product doc, correct trailer). No other test-matched file changed in `ae1bfa960`/`3e2114fe9`. Trailers judged against cited sources; valid.
- `akrogon verify` green on `3e2114fe9` (`check-cheap-1794936373791-1660659.log`). Earlier red on `ae1bfa960` had a leaf cause (schema version bump required), fixed in `3e2114fe9` — not known-red.
- No AREA.md in diff. Doc pointers: named-source line references no dead paths. Behavior docs: no documented behavior changed beyond the quota semantics this leaf removes.
- Scan test is a mechanical content scan of named files — a function check on literal text, not a model-choice proxy.
- No grant use, no paid calls, no `count` concerns: no launches this pass.

## Findings

None blocking.

## Nits

- N1: `SCANNED_FILES` is a fixed list; a newly added authoring file carrying a quota is not scanned until listed. Deferred: criterion 1's surface is the listed set today; promotion evidence would be a committed quota-holding authoring file outside the list.
- N2: `troubleshooting.md:102` "For 5+ items, parallel execution is mandatory" remains — a parallelism rule, not a check quota; noted for completeness only.
