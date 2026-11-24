# unit-outputs, slot A blind notes (2026-11-23, HEAD cd021adb3d)

System view: a unit's status is computed from bytes any worker can write. The completion record hashes whatever sits on disk when the recording batch finishes (`unit-outcomes.ts`, `revisionsMatch` feeding `current`), so a clobber before the record is laundered into `complete`, and a clobber after it degrades to `pending`. The order of two workers decides the status, not the content. The content binding already exists: `assemble-page.ts` stamps `generation.body_sha256` into the evidence, and `finalize-network.ts` halts `EVIDENCE_UNSTAMPED` on a missing stamp only (it never compares the hash to the body). So the sensor is late (finalize) and half-built (presence, not match).

## Q1 (#800) what makes a unit complete

Pick: one function owns "this page unit's evidence is its own content": evidence parses, carries `generation`, and `generation.body_sha256` equals the sha256 of the assembled final body for that slug. Completion of a write-satellite-batch page unit is recorded only when it holds (the step that records the outcome calls it), and finalize's `EVIDENCE_UNSTAMPED` scan calls the same function instead of its presence test (3a: writer and checker share the rule). `unitStatus` keeps its currency rule, which already turns a clobber after recording into `pending`. Together: a clobber before recording fails the record; a clobber after it fails currency. Order no longer matters.
Rejected: a placeholder detector (`"0"` hash, 121 bytes): a text match standing in for content; any other bad write passes. A content check inside generic `unitStatus` (it serves every lane; evidence semantics belong to the satellite lane). Rely on finalize alone (late: units already `complete`, rounds spent).
Evidence: `unit-outcomes.ts` `unitStatus`, `revisionsMatch`; `finalize-network.ts` unstamped scan (`doc.generation !== undefined` only); `assemble-page.ts` generation stamp and `anchor_judgment_body_mismatch` check; `write-satellite-batch/SKILL.md` assembly section ("Never rewrite evidence/ or pages/ output after ASSEMBLY_OK"). Not yet located: which code records the batch unit outcome (posttool `skill-completion.ts` or `batch-lane.ts`) and whether it can call a lane-owned check; open for the merge.
Pitfalls: the final body is the assembled form (client link injected), so the hash compares against what assembly hashed, not the raw body file; the function reuses assembly's own computation. Done-criterion: a batch whose unit evidence was replaced by another worker before the batch recorded leaves that unit `pending` at sync with a reason naming the unit; the same replacement after recording also reads `pending`; untouched units stay `complete`.
Leaf: `unit-complete-by-content`.

## Q2 (#800) writes outside the worker's own units

Pick: Q1 is the guarantee; the write window is narrowed only if it is cheap and real. The window admits a worker caller inside any live covering window (`validate-orchestrator-work.ts` header). A Write/Edit to another live batch's evidence is admitted today. Narrowing to the caller's own dispatch window removes a misfire of an existing hard-safety guard (4a) without a new hook. It cannot see a shell loop, which was the reported case, so it is not the fix; Q1 is.
Rejected: a Bash write parser (shell is not parseable to one right answer; a guard that misses `for f in ...; do echo > $f` gives false assurance); per-unit file locks (machinery).
Open for the merge: can the hook resolve a worker caller to its own dispatch (agent id to `skill_dispatches` entry) without new state? If not, drop the narrowing and record it.
Leaf: with Q1 if kept, else none.

## Q3 (#856) reads outside the consumer repo

Pick (leaning, needs proof): a read boundary at the harness, not prose. A PreToolUse refusal for worker callers on Read/Grep/Glob paths outside the consumer repo root plus the session scratch, and for Bash, the harness sandbox's filesystem read restriction if Claude Code supports denying a parent directory while allowing the repo; otherwise a Bash-side guard is not reliable and the boundary covers file tools only. `arch-discover-providers` declares `Read, Write, Bash, WebSearch`; the reported reads were shell (`cat`/`ls` of a sibling repo), so a file-tool-only boundary does not stop the case.
Also consider: provenance at the producer. `build-pools.ts` and `build-providers.ts` accept any entry with an https `source_url` and `observed_at`. A rule that every observation's `source_url` was returned by this session's own WebSearch results would catch reuse whatever tool read it, but it needs the session's search results as an input the script can read, which may not exist. Open for the merge.
Rejected: prose "do not read other networks" (per-skill prose, past mistake 4; the r2 handoff said it and still shared 2 topics).
Charting proof needed: the exact harness setting (sandbox filesystem read deny) observed refusing a `cat` of a sibling path while allowing the repo, run with the worker's identity (free, local).
Leaf: `worker-read-scope`.
