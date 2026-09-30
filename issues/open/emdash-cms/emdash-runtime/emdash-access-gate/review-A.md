# Review-A: emdash-access-gate (check.review)

Base: `384c2599f50283875587ec62d9128e34dddadc17`. Reviewed head: `759bdf2cb`.
Mode: blind initial review (no peer contact). No AREA.md in the diff, so the area-file rule does not apply.
Unchanged doc pages checked: `emdash-env.template` (no new env vars), `deploy-log.schema.json`
(`custom_domain_results.status` stays a free string), skill AREA.md files. No documented behavior
changed on those pages.

## Verdict: fix (1 finding, 2 parts; 6 nits)

## Fix

### F1: two leaf behaviors have no committed fast test

Rule: a failure the leaf's code can cause, left untested, fillable by a fast test.

(a) Wire format of the five new cf-rest Access methods. Committed tests assert request bodies only
at the `CfRestClient` seam (what access-gate.ts passes the fake client). Nothing committed asserts
the method, path, JSON body, or result mapping of `createAccessServiceToken`, `createAccessApp`,
`getAccessApp`, `deleteAccessApp`, or `deleteAccessServiceToken`. Verified: the only committed
`/access/*` wire assertions cover the pre-existing GET lists (emdash-profile.test.ts:786-808, L4's).
U1's shape check ran in /tmp and was deleted per its brief. A typo'd path or body field would pass
every committed test and surface only at the next live run. Sibling cf-rest methods all have
fetch-stub wire tests in emdash-profile.test.ts, so the pattern and seam exist. This defect class
already manifested once in this leaf (missing `type` field, live error 12130). Cites done
criterion 1 ("Request bodies match the proven shapes").

(b) Intermediate record writes in `openGate`. The design rule ("writes the record right after the
first create, and updates it after each create") is what makes crash recovery possible, but the
committed test asserts only the final write. A regression that writes once at the end would pass.
Fast fill: fail the second app create and assert the record file already holds `token_id` plus the
first app id. Cites the design crash-recovery rule via criterion 2/4 (recovery depends on it).

Repair scope: add tests only, following the existing fetch-stub and fake-client patterns. No design
or interface change. Suggested placement: (a) beside the sibling cf-rest wire tests in
emdash-profile.test.ts or in access-gate.test.ts; (b) in access-gate.test.ts.

## Nits

- N1: `proveGate` persists the proof only into the in-memory record; the CLI writes the file after
  prove, but direct library consumers (L8/L13 per the brief) get the proof onto disk only via
  `closeGate`'s write. A crash between prove and close loses proof evidence (recovery still works).
  One doc-comment line on `proveGate` stating the persistence contract would close the ambiguity.
- N2: readback destination comparison is key-order-sensitive (`JSON.stringify` equality). It passed
  live twice, so this is robustness only; a field-wise comparison would survive an API
  serialization-order change.
- N3: CLI polish, all loud pre-mutation failures, no wrong behavior: `close` takes no
  `--project-root`, so a relative `--project-config` resolves against cwd while `check` resolves it
  against `--project-root`; a missing record/config file surfaces as a raw ENOENT stack instead of
  `INVALID_CONFIG`; `--allow`/`--bypass` are silently ignored with `--plan worker`.
- N4: SKILL.md says `check` runs "against a throwaway gate surface". The tool runs against any
  configured surface; "throwaway" described only the live proofs. Neutral wording would avoid
  misleading L8/L13 agents.
- N5: the already-open guard uses strict `closed_at === null`; a record missing the key entirely
  would be overwritten and orphan the previous gate. Machine-written records always carry the key,
  so `!existing.closed_at` is pure hardening.
- N6: plan.md's Needed-interfaces sketch still shows the pre-N1 `workerGatePlan(workerTag,
  adminEmail)` arity and worker plan without `baseUrl`; code follows N1. Sync the sketch so L8's
  planner copies the right shape. (Plan-doc fix, rides with the repair.)

## What was verified

- Read: plan.md with N1-N10, design.md owned surfaces/rules/exclusions/dependencies, report.md,
  check-issue ponytail.md. Design exclusions hold: no setup claim/import/`SETUP_COMPLETE` (setup
  probes assert only the Access redirect), no freeze-window choice (paths come from flags), no
  preflight permission check.
- Read in full: access-gate.ts (305 lines), run-access-gate.ts (208), access-gate.test.ts (657);
  reviewed the cf-rest, halt-codes, schema, quickref, SKILL.md, package.json, and stub diffs.
- Ran: `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` → 22 pass, 0 fail.
  Full skill suite → 242 pass, 1 fail, the failure being exactly the report's known pre-existing
  `prep review files leave the consumer build output unchanged` (clean-base reproduction on record
  in the report; untouched review-wrapper surface).
- Ran: `bun run skills:typecheck` → exit 0, zero errors.
- Live recheck (read-only, counts only): Access apps 0, service tokens 0, worker scripts 30 with
  no `emdash-gate-proof`. Cleanup holds; nothing leaked.
- Fixture: N5 shape, `closed_at` set, 11 prove rows (9 N4 expectations plus 2 recorded edge-propagation
  retries), 3 app IDs plus token proven absent, zero `client_id`/`client_secret`/`CF-Access` matches.
  It embeds the operator's TAMDOMA test admin email in `plan.adminEmail`, disclosed in the report
  and allowed by the plan's secrecy rule (credentials only).
- Mocks: tests fake transport seams (fetch, CfRestClient boundary, sleep) with real units under
  test; no unit-under-test mocks, no prose/wording assertions beyond fixed halt codes. Writer and
  checker share the one `GatePlan` derivation; no second copy of a rule (the CLI's yaml loader
  replicates deploy-core's private pattern with a documented reason and a deliberate $id difference).
- Lesson claim checked against its evidence: the missing-`node_modules` tsc cascade is documented
  with both states reproduced; the file sits on the lane for squash at merge per repo history.

## Not findings

- Single-attempt pass polling and POST bodies without content-type match N4/D5 exactly and passed live.
- `attachCustomDomain` returning the echoed hostname: single caller, free-string schema field, live-proven,
  fail-first tested. Honest minimal change; the report already notes a future rename may follow.
- U3/U4 worker typecheck evidence friction is explained by the lesson and needs no action.
