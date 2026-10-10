# Fork notes: disk-stock, slot A, 2026-10-10

## Q1 proof-34b
Pick: each proof runner deletes its consumer's contents in finally after evidence is written; the fixed path stays registered in ~/.claude.json, so trust survives. Reason: every run already wipes and rebuilds the consumer (context-acceptance-consumer.ts:5-12, :184 rmSync, git archive, own git init, bun install --frozen-lockfile), so keeping contents between runs buys nothing. Cost: about 15 runner/capture scripts touch the path; one shared helper covers them.
Rejected: keep as declared workspace (6.54 GiB exclusive for nothing, against the operator rule); move consumers to a new path (trust is path-keyed, proof 35a, needs the operator to accept trust again per path).
Evidence: btrfs du 2026-10-10: 10 consumers, 1.24 GiB exclusive each before sharing; consumer node_modules 746 MiB exclusive, issues 416 MiB, .claude 109 MiB. ~/.claude.json holds 10 trusted proof-34b paths.
Pitfalls: a crashed run leaves a full consumer, so the migration 2a reconciler or the sensor also sweeps consumer contents when no proof process holds its .flock. Evidence dir must sit outside the consumer before delete. After install-sharing 1a the consumer's bunfig copyfile makes node_modules near 0 exclusive anyway.
Question not asked: the consumer extracts all of HEAD including issues/ (416 MiB); exclude issues/ from the archive.

## Q2 issues/ in worktrees
Pick: worktrees are created sparse without /issues/. Reason: seats and akrogon reach issues through the common dir (akrogon config.ts:204-219, next.ts:287-289); 328 MiB of the 401 MiB tracked under issues/closed are committed .log files. Cost: one sparse-checkout call at worktree add and in base-run.
Rejected: keep full checkout (0.42 GiB per worktree, about 3.4 GiB today).
Evidence: git ls-files issues: 11186 files; by type log 328 MiB, md 45 MiB, zip 19 MiB.
Pitfalls: a check that reads issues/ would break; grep of .claude non-test code found none, needs a peer check of tests. Rebase conflicts inside excluded paths: git materializes them.
Question not asked: should check logs stay committed at all (repo history size)? Out of scope here.

## Q3 root .temp leftovers
Pick: one-time sweep of root .temp runtime entries, keeping committed fixtures and named evidence, then the outputs sensor keeps it clean. About 0.3 GiB besides proof-34b (proof-34b-a-consumer 267 MiB).
