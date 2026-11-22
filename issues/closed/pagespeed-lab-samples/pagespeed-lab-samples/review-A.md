# Review A: pagespeed-lab-samples

Slot A check.review, 2026-11-21. Base `53807cd9a09d8dfa094ec80faa4c3263d68189fc`, reviewed head `765e7f2a1b` (receipt `verify leaf 765e7f2a1b…: green`). Files: `README.md`, `collect.ts`, `shared.ts`, `pagespeed.test.ts`.

## Evidence

- Plan/decisions D1–D10 implemented as written: sidecar `{lab[url][strategy]: {open, attempts[{slot, fetch_time, counted}], spread}}`, counted = measured + unique `fetch_time` (null always counts), closure at 5 attempts or 2 measured-duplicate extras, sidecar persisted before `pagespeed.json`, projection rebuild, `RETRIED_STATUSES` fallback for pre-change folders, `processed = !retried && !anySampleSlotOpen`.
- Criteria mapping verified against tests: C1 round-order + median (positions assertion), C2 dup/extras/no-fetchTime, C3 page_error attempts vs api_error/quota non-attempts + internal retry budget, C4 post-quota measured+open + remaining-attempts resume + untouched-from-zero, C5 0-call rebuild of stale pending slots, C6 sidecar-deleted old folder (5 calls api_error, 0 on measured), C7 parse+rank shape. Each criterion has a case that fails on its violation; no criterion lacks proof.
- `labPass` traced: quota-mark writes projection for sampled slots, `quota_exhausted` for untouched; `doneThisRun` prevents an erroring API from looping (api_error ends the slot's run, keeping today's handling); `checkIdenticalFailure` semantics unchanged (attempted counts calls).
- Report cites commands, commits, worker evidence, logs; count audit clean (no grants, no paid/live ops, local stubbed fetch only).
- Docs: README updated for the new behavior; one affected human doc, named in plan; no AREA.md in diff; no index pointers changed. No documented behavior left stale.

## Findings

### Nit 1 — open sidecar entry for a removed URL holds `processed` false forever

`anySampleSlotOpen` iterates all of `samples.lab`, not just slots present in `file.urls`. If `raw/internal_all.csv` is regenerated mid-collection dropping a URL whose sidecar slot is still `open`, the loop can never see it (eligibility iterates `file.urls`), so `processed`/`not_fully_covered` stays false forever. Deferred: `not_fully_covered` is only collect's result output — no consumer (rank, ingest, triage) reads it — and reaching the state needs regenerating crawl input into an existing run, which no documented step does. Promote to Fix if a real flow regenerates `internal_all.csv` into an existing run folder.

### Nit 2 — `projectLabSlot` on an `open` entry with zero attempts writes `undefined`

The quota-mark branch calls `projectLabSlot(sampleSlot)` without the `attempts.length > 0` guard the rebuild loop has. A hand-edited sidecar with `open:true, attempts:[]` would serialize `"mobile"` away and break `parsePagespeedFile` on the next run. Deferred: the writer never creates a zero-attempt entry (entries are created only inside the attempt-record path), so reaching it needs manual sidecar corruption — a parser-level shape the boundary validator accepts, not a realistic source. Promote if any writer path gains a `??=` entry before its first push.

## Verdict

`nits` — criteria proven, no Fix-grade defect found.
