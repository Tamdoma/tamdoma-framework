# Design: hosting-inventory

## Binding decisions, verbatim
From [hosting-assignment](../../../../chart/satellite-hosting-assignment/forks/hosting-assignment.md):
- Operator answer 2026-10-18, verbatim: "the entire team needs to know this. We need a simple db or ledger on D1 to keep track of it and a simple command to fetch it on demand. Discuss this with slot b. Simplest, most elegant solution that works. You can challenge my idea".
- Ledger details are A's pick in autopilot from [ledger-merged](../../../../chart/satellite-hosting-assignment/slots/ledger-merged.md) items 1-14 and 16-22 with B's [rebuttal](../../../../chart/satellite-hosting-assignment/slots/ledger-rebuttal-B.md) R1-R3 adopted. Item 15 (import from consumer roots) is replaced by the sheet import below.
- Account: a Cloudflare account used only for the ledger, because a D1 Edit token reaches every D1 database in its account (operator 4a/4b, 2026-10-18). Permanent database `tamdoma-hosting-ledger`, uuid `8e52253b-504c-45ab-98e1-5865c42fcae1`, created 2026-10-19 on the operator's "q1 yes".
- Operator 2026-10-19, verbatim: "f1  this is okay, let it go. f2 - this is for the satellite networks only | q1 yes, q2 a, q3a". The sheet lists satellite sites only, so `other_sites` is 0. The Fredericksburg HVAC shared account is recorded, not moved.
- A's pick 2026-10-19: sheet rows are legacy assignments under `legacy/<network_label>`. Account env names follow the intake convention `CF_<first 8 of account_id, upper case>_ACCOUNT_ID` and `_API_TOKEN`. The database is found by name.
- A's picks 2026-10-19 from B's implementer review ([inventory-review-B](../../../../chart/satellite-hosting-assignment/slots/inventory-review-B.md) F1-F7): `network_key` lives in the network `ledger.json` as `hosting_network_key` and networks without it keep today's path. Release with the same evidence ref is a no-op, so teardown reruns recover. A pin to a disabled account is rejected. Item 11 (no purchase simulation for labelled networks) holds without a code change, because the picker returns the sticky label first, and a producer-to-reader criterion proves it.
- Carried lock from frozen-assignment (merged): init freezes one distinct account per site before the hash, and the existing-ledger path is unchanged ([frozen-assignment brief](../../../closed/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md)).

Rejected: a shared Git file or the sheet as the authority (no write-time uniqueness, A,B). A Worker in front (no command-scoped permission need yet, A,B). A third `networks` table (the rows are the record, A; B conceded). Importing legacy networks from consumer roots as well as the sheet (counts sites twice, A).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: D1 REST on disposable databases in the ledger account for criteria 1, 2, 2a, 3 and 6 under the grant, and one import into the permanent database for criterion 7.
- Local stages: init, teardown, purchase and deploy tests use an in-memory ledger client. Existing init callers get dummy credentials and a fixture origin.
- Session estimate: minutes per disposable-D1 run. Estimate, not a timeout.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/libraries/hosting-ledger/` (library and `cli.ts`), the fresh-ledger path in `.claude/skills/arch-plan-satellite-network/scripts/init.ts` and its callers' test wiring (`arch-plan-satellite-network/test/init.test.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`), the `hosting_network_key` field in the satellite-ledger type and schema, `buildCfWorkerDeleteHandoff` in `admin-satellite-network-decommission/scripts/teardown-core.ts`, `run-delete-worker.ts`, the producer-to-reader test over `dev-cf-domain-purchase/libraries/purchase-approval.ts` and `dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/`, `arch-plan-satellite-network/SKILL.md` and the satellite-network runbook pool section.

Literal interfaces: D1 REST `GET /accounts/<id>/d1/database?name=`, `POST /accounts/<id>/d1/database/<uuid>/query` with `sql`/`params` or `batch`, and for tests `POST /d1/database` and `DELETE /d1/database/<uuid>`. The CSV header `account_id, account_name, website, network_label, status`. Config fields `infrastructure.cf_hosting_pool[]` (`cf_hosting_label`, `account_id`, `account_id_env`, `api_token_env`) and `per_site_overrides[].overrides.cf_hosting_label`.

States and their consumers: `assignments` rows are read by assign (score, guard, retry adoption), list and release. `hosting_network_key` in the network ledger is read by the teardown handoff builder. The labelled config is read by purchase approval and deploy through their existing sticky label path.

Release ref for Worker teardown: `worker-delete:<account_id>/<worker_name>`, written to the delete log before the D1 release.
