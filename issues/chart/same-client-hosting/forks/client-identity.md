# Client identity for account separation

## Question

Q1: What does "same client" mean when init picks Cloudflare accounts: the consumer repo already in every network key, or a client host stored on each ledger row?

### Carries

- INTAKE.md Source Tamdoma/tamdoma-framework#525 (Expected: two networks of one client or money site never share an account, or init halts naming the collision).
- issues/chart/fixture-clock/slots/map-merged.md section 7 Fork Q1: C repo-origin prefix; B, D normalized `client.primary_site` host on rows; A open.
- Operator values (INTAKE.md operator source): simplicity, remove over add, systems thinking.

## Findings

- better-than-training · `.claude/skills/_shared/libraries/hosting-ledger/index.ts` `networkKeyForOrigin` (read 2026-11-02): every fresh row's `network_key` is `<owner>/<repo>/<network_id>`; the report's keys are `MDConsultingNY/metro-pain-centers/<network_id>`.
- better-than-training · same file `assign` `candidateValue`: the only exclusion is `network_key = ?` (same network). Changing it to "same `<owner>/<repo>/` prefix" keeps within-network distinctness as a special case, so one rule replaces the current one.
- better-than-training · `/home/ivan/Work/personal/MDConsultingNY/` holds one folder per client and `Metro Pain Centers` has origin `MDConsultingNY/metro-pain-centers` (inspected 2026-11-02): one consumer repo per client.
- better-than-training · `assignments` schema has no client column; legacy sheet rows use `legacy/<network_label>` and carry no client in any form.
- Pitfall: SQL `LIKE` treats `_` as a wildcard and repo names use `_`; `org/repo` must not match `org/repo-2`. Removed by an exact prefix comparison (`substr(network_key, 1, length(?)) = ?`) on the prefix including its trailing `/`, derived from the same `networkKeyForOrigin` output, never re-parsed.
- model-knowledge (no stronger source found; searches: repo docs for "one client per repo", "client repo", 2026-11-02): no framework doc states one client per repo; the folder layout is the evidence.

## Taken

A's pick (autopilot) 2026-11-02: 1a. The client is the consumer repo: the `<owner>/<repo>/` prefix of `network_key`, compared exactly. The same-network exclusion in `assign` becomes the same-repo exclusion. Reason: no schema change, every existing fresh row already carries it, and one rule replaces the current one. Rejected: 1b a normalized `client.primary_site` host column (new column and migration, existing rows unknown until backfilled, legacy rows still unknown). Cost accepted: a client split across two repos is not detected, and a repo rename hides its old rows (the sibling-config read in forks/pre-ledger-siblings.md covers same-repo siblings after a rename). Standing dissent: B, D (map-merged section 7) preferred the host column.
