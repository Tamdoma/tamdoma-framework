# Base rerun placement, slot C notes, 2026-10-10

## Stock and flows
Stock: detached base checkouts registered in the root's .git/worktrees, each with its own node_modules. Today: base3-WyLx, 2.0 GB, created 16:08 by the dist-capture-disk review seat (report.md:61), seat still busy since 17:09, nothing else owns it.
Inflow: a seat runs `mktemp -d` + `git worktree add --detach` from skill prose at every red check with no cause in the diff (check-issue:63, merge-issue:73). Fourteen records in open and closed leaves describe such runs.
Outflow: the same seat's prose step `git worktree remove --force` at the end of the same turn. The akrogon side has no outflow for it: cleanupMerged keys to the leaf worktree (next.ts:746-755), removeLeafTemp keys to leafTemp(repo, slug) (next.ts:731-735), and base3-WyLx sits beside the leaf scratch, not inside it, so neither reaches it.
Class: the checkout's lifetime is owned by a seat turn, and a seat turn can stop, time out, or move on before its last prose step. Every leak is that shape. The one akrogon-owned temp worktree, buildStack (batch.ts:95-132), has try/finally and no leak in the framework root.

## Q1 pick: yes, an akrogon verb owns the base checkout
`akrogon base-run <slug> --check <name> --base <sha> --slot <A|B>`: creates `<store>/<repo>/base-<slug>-<id>` detached at `<sha>`, runs setup and the named check through the same constructed-env runner as leaf checks (outside-inputs 1a), writes the log into the leaf folder, appends a record (base sha, check name, resolved command, exit code, log path, start, end, pid, boot_id), removes the worktree in finally. The seat cites the record instead of describing the run.
Reason: it moves the lifetime from the seat turn into one process with finally, and it makes "same command, same env" true by construction instead of by retyping. The baseline sha is an argument, recorded, never chosen here.
Cost: one verb about buildStack's size, one record file, the two skill paragraphs shrink to one line each, the migration 2a reconciler learns one more owner signal (a record with no end and a dead pid or other boot_id means sweep).
Install at the store is cheaper than today: /tmp is tmpfs, so each base install copies 1.4 GB into RAM (base3 sharp/package.json link count 1; root's is 66, hardlinked from the home cache). At the store on btrfs, copyfile reflinks from the same cache cost 0 B exclusive (install-sharing probe).

## Rejected
- O2 keep the prose protocol, rely on the reconciler alone. The reconciler cannot tell a four-minute selftest base run from a leak without an owner record, and migration 2a already requires "skip temp roots of a running attempt". The record is the verb's output, so the verb comes first.
- O3 put the base checkout inside the leaf scratch so dispatch's rmSync (next.ts:400) sweeps it. tmpfs placement (1.4 GB RAM per run, no reflink), breaks boundary 2a's one-store rule, and base3 shows seats do not keep to TMPDIR for this anyway.
- O4 one persistent base checkout per repo, reset to the sha each run. Shared mutable stock: two leaves rerunning at once collide, outputs accumulate (the 21 GB .temp class). A per-run reflink checkout is cheap enough to avoid it.
- O5 reuse the merge batch temp worktree (buildStack dir). Exists only during a merge pass; check.review reruns happen earlier and in another process.

## Evidence
- T3 check-issue SKILL.md:63 and merge-issue SKILL.md:73: seat-side mktemp, worktree add, install, run, remove, all prose. 2026-10-10.
- T3 batch.ts:95-96, :131-133: leafTemp dir, `worktree add --detach`, `worktree remove --force` in finally. 2026-10-10.
- T3 next.ts:731-735 removeLeafTemp and :746-755 cleanupMerged: both keyed to the leaf, neither names a base checkout. 2026-10-10.
- T3 config.ts:236-246 leafTemp root `/tmp/akrogon-<uid>`, override AKROGON_LEAF_TEMP_ROOT. attempts.ts:27-34, :75 record schema and append to issues/merge-attempts.jsonl. 2026-10-10.
- T2 ls /tmp/akrogon-1000 19:30: base3-WyLx registered (`git worktree list`), detached at 5cb74c3c6, clean, no .env, 429 packages, node_modules 1.4 GB, created 16:08. dist-capture-disk state.yaml: phase check.fix, busy A since 17:09. Seven batch-* dirs from 2026-10-06 whose gitfile points into a deleted akrogon test fixture repo (tests, not framework runs).
- T2 `stat -f`: /tmp tmpfs, /home/ivan btrfs. Link counts as above.
- T2 issues/merge-attempts.jsonl: 4 records today, fields attempt, repo, holder, members, built_on, tested_top, outcome, start, end, pressure. No base-run record anywhere.
- T2 grep of records: 14 files mention a base rerun; the cleanup sentences differ per seat, paths differ (`base-2hkZ`, `base3-WyLx`, mktemp under TMPDIR).

## Pitfalls
- P1 Process killed between add and finally. Removed by: the record line written before add, with pid and boot_id (readPressure already reads boot_id, attempts.ts:23); the reconciler sweeps a store entry whose record has no end and whose pid is dead or boot_id differs.
- P2 Base install lands on tmpfs. Removed by: store placement (pick).
- P3 Seats keep running base reruns by hand after the verb exists. Removed by: deleting the mktemp paragraphs from both skills, and the reconciler reporting any registered worktree outside the store and the leaf set by path and reason (migration 2a already does).
- P4 test_changed on the base is degenerate: `${AKROGON_BASE:?}` then the diff is empty. Removed by: the verb passes AKROGON_BASE=<sha> and records it; the seat's judgment stays on the result, the verb only guarantees same command and env.
- P5 Outputs written inside the base checkout vanish with it. Removed by: the verb owns the log path in the leaf folder; anything else is the check's own problem, same as a leaf.
- P6 Base run blocks the seat for the check's full duration (selftest 216 s in one record). Removed by: nothing needed; today's prose run blocks the same seat the same way. Note for Q-b.
- P7 akrogon's own tests leak batch-* dirs under the real leafTemp root when the fixture repo is deleted before finally runs. Removed by: tests set AKROGON_LEAF_TEMP_ROOT inside the fixture (helpers.ts:47 does for spawned processes; in-process paths do not). Separate small fix.

## Questions the fork does not ask
- Q-a Record file: a new issues/base-runs.jsonl, or a new outcome kind in merge-attempts.jsonl? The merge file is read by mergeTurn reuse logic, so a sibling file is safer.
- Q-b Does the base run count against the seat's busy deadline, and should the verb be foreground (seat waits) or detached (seat polls the record)? Foreground is simplest and matches today.
- Q-c Which leaf folder path holds base logs (`implementation/`, `merge/`, `review-<slot>` sibling)? Today it varies per seat.
- Q-d Should the verb refuse when the leaf's own node_modules is missing or the ancestor guard fails, mirroring boundary 2a for the base checkout? Yes by default, so a base run cannot be green for a reason a leaf run cannot be.
