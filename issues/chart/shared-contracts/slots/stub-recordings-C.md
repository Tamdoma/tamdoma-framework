# Stub recordings, slot C notes, 2026-10-10

Blind notes. Repo at HEAD b7ff45e46, inspected 2026-10-10. Tiers: operator = binding decision or correction; practitioner = repo inspection with path:line, or a dated reporter observation; model = general knowledge without a repo anchor.

Scope under Taken 3a: recordings exist only for version-pinned outside tools. In this repo exactly one outside tool is pinned: Wrangler, in two pins (dev-cf-pages-deploy/data/wrangler-version.txt 4.54.0; dev-cf-workers-deploy/data/wrangler-version.txt and wrangler-emdash-version.txt 4.143.1). systemctl, git, bun and node carry no pin. The question therefore reduces to: which Wrangler argv surfaces get recordings first, where they live, and what re-records them.

## Q1 Which pinned commands get recordings first

### Pick

Record the Wrangler argv surfaces the two pinned skills actually call, in this order, each keyed to its pin:

1. `wrangler --version` and `wrangler whoami --json` on 4.54.0 (dev-cf-pages-deploy). The stub at test/offline-cloudflare/index.ts:156-160 answers `whoami` with account JSON; the reporter (#whoami, satellite-deploy-truth INTAKE, 2026-10-06) shows 4.54.0 answers `Unknown argument: json` plus help text and exit 1. This is the one case where a stub answer is known to be false, so it goes first. The recording decides the whoami-replacement fork with evidence instead of a probe.
2. `wrangler d1 export <db> --remote --output <file>` on 4.143.1, two answers: success (export-raw.sql already is this recording, admin-emdash-fleet/test/fixtures/README.md: "Real D1 export, recorded 2026-10-02 with wrangler 4.143.1. Never edit it by hand. Re-record instead.") and the FTS5 refusal (`D1 Export error: cannot export databases with virtual tables (like FTS5)`, emdash-fleet-snapshot INTAKE, 2026-10-07). The refusal is what backup-site.ts:148 and run-restore-drill.ts:219 never saw in a test.
3. `wrangler deploy --config <path>` stdout on both pins (pages-deploy deploy-core.ts:268,274,285, shutdown-core.ts:212; workers-deploy argv list), since both skills parse the "Current Version ID" lines the stub currently invents (offline-cloudflare/index.ts:171-173).
4. The remaining 4.143.1 argv the fleet and workers skills use (`r2 bucket|object ...`, `kv namespace create|delete`, `secret put`, `deployments`), recorded as one batch against a throwaway account because the runner is shared (admin-emdash-fleet/scripts/run-register.ts:11 imports createWranglerRunner from dev-cf-workers-deploy).

Reason: the two pinned skills have exactly one fake each today and both are wrong in the way Taken 3a names. offline-cloudflare answers from hand-written code labelled "the wrangler 4.54.0 CLI surface" (index.ts:3-4) without ever having run 4.54.0; deploy-core.test.ts:485-505 replaces Bun.spawn and returns `{}` for every non-version argv. Recording the surfaces those fakes already claim to cover turns two invented contracts into checked ones, and the pin key makes the 4.54.0 versus 4.143.1 split visible instead of silent.

Cost: a Cloudflare account and a throwaway D1 database with an FTS5 table are needed once per pin to capture items 1 to 4. No wrangler is installed on this machine (PATH has none; workers-deploy requires project-local node_modules/.bin/wrangler, wrangler-runner.ts:21,35). Recording is an operator-run step, not a CI step.

### Rejected

- Record every outside command the skills spawn (git, systemctl, bun, node, gh). Foreclosed by 3a and wrong on its own terms: no pin means no key, so the recording cannot say which version it is true for. systemd stays a real test at emdash-fleet-unattended (B F2 in the fork Findings).
- Record fetch-level Cloudflare REST answers instead of CLI argv. The preload at offline-cloudflare/index.ts:7-10 already fakes fetch; REST has no version pin in this repo, so a recording of it has no re-record trigger. Keep REST at the scenario level (3a "real reports choose test conditions").
- Record only the failing cases (whoami refusal, FTS5 refusal). A fake that replays refusals but invents successes still lets deploy-core parse stdout the real tool never prints. Success and refusal per argv are one recording set.
- Start with 4.143.1 because it is newer. The false stub is on 4.54.0, and satellite deploys halt on it today.

### Evidence

- offline-cloudflare/index.ts:3-4 header claims the 4.54.0 surface; :75 `WRANGLER_VERSION = "4.54.0"`; :156-160 whoami answers account JSON. Practitioner.
- satellite-deploy-truth INTAKE whoami observation, 2026-10-06: stderr `Unknown argument: json`, help lists only `--account`; preflight/index.ts:87 calls `["whoami", "--json"]`. Practitioner report.
- admin-emdash-fleet/test/fixtures/README.md: a real 4.143.1 recording with capture command and date; emdash-fleet-snapshot INTAKE, 2026-10-07: `cannot export databases with virtual tables (like FTS5)`; fixture has no FTS table. Practitioner.
- dev-cf-workers-deploy/test/deploy-core.test.ts:485-505: Bun.spawn replaced, `{}` for every argv but --version. Practitioner.
- wrangler-runner.ts (workers) :21 project-local binary, :153-161 exact version match; wrangler-runner.ts (pages) :24-27 bare `wrangler` on PATH, :96-104 exact version match. Practitioner.
- admin-emdash-fleet reuses the workers runner (run-register.ts:11, run-setup.ts:9) and has no pin file of its own. Practitioner.
- Taken 3a. Operator, 2026-10-10.

### Pitfalls

- Two pins for one tool diverge (4.54.0 vs 4.143.1), so one argv needs two recordings and the fake must pick by pin. Removed by keying every recording directory on the pin string and making the fake read the skill's pin file at install, the same read deploy-core.ts:39 (pages) and wrangler-runner.ts:153 (workers) already do.
- Recordings leak account ids, URLs with signed query strings, or tokens (restore-drill.test.ts:542-546 already tests a leaky `d1 export` stdout). Removed by recording through the runner's redaction (wrangler-runner.ts redact at :159) and by a check that refuses a recording containing `X-Amz-` or an account id other than the fixture's.
- A stub keeps hand-written branches beside recordings and drifts again. Removed by making the fake load answers only from the recording directory; an argv with no recording is an unmatched call (the seam already logs unmatched calls, index.ts:11), and unmatched fails the test.

## Q2 Where recordings live

### Pick

Beside the pin that keys them, in the skill that owns the pin: `<skill>/data/recordings/wrangler-<pin>/<argv-slug>/{stdout,stderr,exit,meta.json}`, with `meta.json` holding the exact argv, the capture command, the date and the redaction applied. dev-cf-pages-deploy and dev-cf-workers-deploy each own one directory. admin-emdash-fleet records nothing of its own; it reads the workers-deploy directory through the runner it already imports, and its export-raw.sql moves into `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/d1-export/` with its README as the meta.

Reason: the re-record trigger is the pin file, so the recording must sit where a pin bump is a one-directory change. It follows the precedent of the schema file living with the writer (reads-declaration Taken 1a) and of export-raw.sql's README, which already states pin, date, capture command and "never edit by hand". `.claude/workflow/scripts/recordings/` holds framework-proof recordings of the framework's own output (variant-count-proofs), not outside tools; mixing them would give two re-record rules in one tree.

Cost: export-raw.sql and its four test readers (export-tool.test.ts:8, restore-drill.test.ts:14, backup-site.test.ts, backup-store.test.ts) change path. The offline-cloudflare seam gains a loader and loses its hand-written answers.

### Rejected

- One repo-wide `recordings/` root. Loses the pin adjacency; a bump in a skill's data file would have to find its recordings elsewhere.
- Inside `test/fixtures/` of each skill (where export-raw.sql is now). Fixtures are hand-made test conditions (3a "real reports choose test conditions"); recordings are real answers. Keeping them in one folder is how a hand-edited "recording" happens.
- Record into the consumer repo at deploy time. The consumer is where the bugs surfaced; the framework's tests must hold the truth before a consumer runs.

### Evidence

- admin-emdash-fleet/test/fixtures/README.md recording header and capture command. Practitioner.
- .claude/workflow/scripts/recordings/variant-count-proofs read by check-variant-count-proofs.ts:49; hooks/tests/fixtures/*/recordings used by check-context-acceptance.ts:40, run-internal-gate-function-proof.ts:28: framework-output recordings, not outside tools. Practitioner.
- reads-declaration Taken 1a: schema lives with the writer, readers import across skills. Operator, 2026-10-10.

### Pitfalls

- The fake's loader reads from a path the skill script also reads (data/). Removed by keeping recordings under data/recordings and never importing them from production code; a contracts-verify finding fails any non-test import of a recordings path.
- Recording files are large (export-raw.sql is a full D1 dump). Acceptable; one dump per pin. Removed as a growth risk by recording the smallest database that still has the shape (the README already does this with the kit site).

## Q3 What re-records on a pin bump

### Pick

A framework:verify finding, not a script that runs on its own. Each recording's `meta.json` names the pin it was captured with. contracts-verify (already in framework:verify:fast, package.json:166) reads each skill's pin file and fails `recording-pin-stale` when any recording under that skill names a different pin, and `recording-missing` when a stub argv branch has no recording for the current pin. The bump itself is the operator running the capture command stored in meta.json against a throwaway account, then committing pin and recordings in one change. No automatic re-record: it needs credentials and a real account, and an unattended run against Cloudflare is a real change outside a test.

Reason: the pin file is already the single source for the version check at runtime (wrangler-runner.ts:153-161; pages wrangler-runner.ts:96-104). Making the same file gate the recordings means a bump that forgets to re-record cannot merge, which is the systemic stop the operator correction asks for. The export-raw.sql README already says "re-record instead"; this turns the sentence into a check.

Cost: one more contracts-verify walk over two directories. An operator bump needs the capture to be run by hand once per pin.

### Rejected

- Re-record automatically in CI on bump. Needs a live account and token in CI and writes to Cloudflare; foreclosed by "real change" rules and by the absence of wrangler on CI hosts.
- Re-record on a schedule or when upstream publishes a release. Pin drift is the operator's choice; a recording is true for its pin forever, so nothing needs to happen until the pin moves.
- Trust the stub to track upstream by hand (current state). This is the loop that produced the false whoami answer.

### Evidence

- package.json:166 framework:verify:fast runs contracts:verify; issues/config.yaml checks.contracts and merge_checks.verify. Practitioner.
- deploy-core.ts:39 (pages) and wrangler-runner.ts:153-161 (workers) read the pin and halt on mismatch at runtime. Practitioner.
- Two pins differ today (4.54.0, 4.143.1), so a bump of pages-deploy to 4.143.1 is already overdue and would be the first re-record. Practitioner.
- Operator correction: systemic fix over local patch. Operator, 2026-10-10.

### Pitfalls

- A recording captured on a dirty or non-throwaway account carries real resource names. Removed by meta.json recording the account label used, and the capture command naming the throwaway config (as the README's `wrangler.capture.jsonc` already does).
- An argv whose output varies per run (version ids, timestamps) will not byte-match. Removed by recording the real shape and having the fake substitute only the fields the stub's world controls (the seam's state.json already owns version and deployment ids, index.ts:11-12); the recording fixes the text around them.
- Recordings cannot prove what the tool does to the world (a 4.143.1 `d1 export` that succeeds proves the text, not that restore round-trips; systemd unit parsing). Per 3a, those get real tests at the owning chart: restore drill at emdash-fleet-snapshot, unit start on a path with spaces at emdash-fleet-unattended, a real satellite deploy at satellite-deploy-truth.

## Questions the fork does not ask

- Q1 Do the two pins converge to one before the first recording set, given admin-emdash-fleet already runs on 4.143.1 through the workers runner and pages-deploy is the only 4.54.0 user?
- Q2 Does the offline-cloudflare fetch preload (REST answers) stay hand-written under 3a, or does the REST surface get a pin of its own (API version header) so it can be recorded too?
- Q3 Who runs the capture and where do the credentials come from: an operator-only skill route, or a documented manual step in the recordings meta?
- Q4 Is the workers-deploy Bun.spawn replacement in deploy-core.test.ts replaced by the same seam as pages-deploy, so one fake serves both pinned skills?
