# Review A: photo-generate

Base: `81ee7dd9203a1c1cb77481f9f3072b0585428012` (AKROGON_BASE)
Reviewed head: `362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527`

Initial review, blind (B's review not read).

## Evidence

- Diff audited: `git diff 81ee7dd9..362b2f88e` — 9 files: new CLI `scripts/photo-generate.ts` (650 lines), new schema `schemas/photo-generation-plan.schema.json`, test `test/photo-generate.test.ts` (new, 14 cases), `test/photo-gate.test.ts` (+1 case), 2 fixture JSONs, `photo-gate.md`, `.env.example`, `package.json` (skills:typecheck line).
- Fixtures are byte-identical to the P3 captures (`git show 81ee7dd9:issues/chart/.../site-0{1,2}-response.json` sha256 == fixture sha256, both).
- `git log 81ee7dd9..HEAD --format='%(trailers:key=Test-Change,valueonly,unfold)'`: one valid single-line citation for `photo-gate.test.ts` on `3475126aa5`. Added test-matched paths (`photo-generate.test.ts`, the two fixture JSONs under `test/fixtures/`) are inside the frozen record — the `implement → check.review` move ran `requireFrozenCitations` cleanly.
- `implementation/report.md` maps every criterion to a kept run; the green proofs (`pg-cli-tests-final` 14/14, `pg-gate-file-final` 28/28, `verify leaf 362b2f88e... green`) are on the reviewed head. The two interim red `pg-cli-tests` runs are explained by the four real bugs fixed inside the pass (documented).
- `photo-gate.md` claims checked against live code: plan path/shape, hash print, `--approve`, `generated.jpg` path, provenance path, saved-skip wording — all accurate.
- No AREA.md changed; affected-behavior doc page is `photo-gate.md`, covered above.
- Report's count lines: none — no paid launches; consistent with zero `grants[]` and zero paid evidence needed (recorded-output rule).

## Fix

### F1 — post-send socket failures during `fetch()` are misclassified as pre-send transient and retried

`sendOnce()` (photo-generate.ts ~line 340) classifies every `fetch()` rejection that is not `AbortError`/`TimeoutError` as `kind: "presend"`, which the job loop then retries once inside the 2-request bound. In undici (Bun's and Node's fetch), a mid-request socket drop while awaiting the response also rejects `fetch()` — as a `TypeError` carrying a post-connect `cause` (`UND_ERR_SOCKET`, `UND_ERR_HEADERS_TIMEOUT`, `UND_ERR_BODY_TIMEOUT`, `ECONNRESET`, `EPIPE`). Such a rejection is a request that was sent and then failed: criterion 3 requires it be recorded `uncertain` and reported as possibly charged, and design D5/D6 say it is never retried under the same plan hash. Today's code retries it, producing a second paid request exactly where the design's `uncertain` outcome exists to prevent re-spend.

- Realistic source: a real network drop or idle-connection reset during a live paid `POST /v1/images/generations` call — the exact failure mode the design separated by send boundary.
- Consequence today: one extra paid Images API request per post-send drop, and the `uncertain` provenance/report path never records what actually happened.
- Hits: brief criterion 3 (`a request that fails or times out after it was sent is recorded uncertain and reported as possibly charged`) and criterion 4 (`a ... network error before the request is sent is retried once` — the clause's own scope excludes post-send errors).
- Repair direction: classify fetch rejections by `error.cause?.code` — connect-phase codes (`ENOTFOUND`, `EAI_AGAIN`, `ECONNREFUSED`, `UND_ERR_CONNECT_TIMEOUT`) → presend; post-connect codes (the set above) → `uncertain`, no retry; rejections with no `cause` keep the current presend reading so the planned bare-`TypeError` test stays valid. The planned test's post-send coverage lives at `res.text()` and does not cover this branch; the criterion-3 scenario it names blocks regardless of which seat repairs.

## Nits

- N1 `--approve` with no value leaves `approve` undefined → clean dry-run exit 0, while `--network` without a value hits `usage()`; asymmetric and hides an operator typo. Deferred: exits safely in the no-spend direction. Promote if an operator reports a silent non-run.
- N2 The presend retry warning `{warn:"transient", error}` carries no site/slug (the 429/5xx warning has status/request_id but no site either), the `uncertain_job` warning re-emits on every approved rerun, and warn payloads are the only output path that bypasses `redact()`. Promote the last point to a Fix if any observed error text is shown to embed request headers (then criterion 4 is reachable).
- N3 `PHOTO_JOB_FAILED` names only the last failed job's site/slug; in a multi-job run earlier failures surface only inside provenance.
- N4 `photo-gate.md` `## Output` does not list `photo-generation-plan.json`, `photo-generation.json` or `generated.jpg` — the new artifacts a reader of Outputs would look for.
- N5 `summary.ran` counts sent requests, not jobs; the name reads as jobs-run.
- N6 The plan schema permits duplicate slugs inside one site's `jobs` (second job overwrites the first's `generated.jpg` after paying for a second request) and a slug in both `jobs` and `skipped`. Only reachable through a hand- or agent-authored malformed plan today — no real occurrence observed; a malformed plan is a handcrafted input, so this stays a Nit. Promote if a real plan duplicates a slug.

## Verdict

`fix` — one Fix (F1) citing criterion 3's named scenario plus its realistic source; six Nits.
