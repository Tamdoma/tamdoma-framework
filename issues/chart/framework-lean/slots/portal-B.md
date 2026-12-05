# Portal readiness return, slot B (framework-lean)

Slot B, 2026-12-03. No other file edited.

Answer: doable. The transport already exists and works against the old portal. What is missing is the step that writes the payload.

## 1. What the framework has today

- F1 · Transport. `integrations/portal/` pushes to the portal agent API: `push-report` to `/v1/reports`, `push-update` to `/v1/updates`, `push-resource` to `/v1/resources`. It also pulls client answers and credentials (`pull-request-responses`, `pull-client-credentials`). Status is active (`integrations/portal/README.md`). Each push reads one JSON file and sends it unchanged.
- F2 · No producer. No skill, blueprint or workflow file calls those push commands (grep over `.claude/skills`, `.claude/workspaces`, `.claude/workflow` found none).
- F3 · Change logs. `.claude/skills/cast-draft-changelog/` writes a client-facing markdown change log and ties every claim to changed files.
- F4 · Reports. `cast-satellite-status-report` writes one HTML status page per network. The audit skills (`test-audit-technical-seo`, `test-audit-backlink-portfolio`, `test-audit-live-site`, `test-audit-journey-strategy`) write reports as deliverables.
- F5 · Other client-facing output. `admin-client-handover` builds a clean site package. `dev-lens-connector` runs client review rounds through `integrations/lens/`.
- F6 · Rule already written: the app must not know the framework, and `integrations/<slug>/` owns all mapping (`integrations/docs/app-api-contract.md`, Framework Unawareness).

## 2. Smallest mechanism

- Envelope: one JSON file per finished phase. Fixed part, filled by a script from the phase record: client, workspace, blueprint, phase, status (not started, started, finished, matching the whiteboard), time, files (path, kind, hash). Free part, written by a model: a short client-facing summary and a markdown body. Optional chart rows for reports.
- Where it is written: a blueprint step at phase end, run as a skill. Not a hook, because the summary needs a model and hooks have short time budgets.
- How it leaves: the step drops the file in an outbox folder under the project's `.spec/`. A separate push runs `bun run integration portal push-update` or `push-report`. The push is a live outward effect and keeps its write acknowledgment.
- Strictness: the old portal rejects any unknown key (`portal-old/packages/shared/src/reportEnvelope.ts`, `exactKeys`). The rebuild is the moment to accept a free body and ignore unknown keys.

The cut-down must keep:

- K1 · `integrations/portal/` and the integration runner. F2 means a reachability scan will call it dead. It is not.
- K2 · `cast-draft-changelog` and the report-writing skills in F4.
- K3 · A phase-end record with phase, status and outputs. If walk control is rebuilt (S9 in my second return), this record must survive.
- K4 · Declared outputs per phase in blueprints, so the file list comes from data.

It should add, later and in its own chart: the producer step and the outbox.

## 3. Portal repo

`/home/ivan/Work/infra/tamdoma/portal` has no README and no code yet: only `.git` and `userinput/` (`intakeprompt.md`, `old-portal-spec.md`, `tamdoma-app-standard.md`). The only live contract is the old portal's API in F1.

## 4. Proposed signposts question

P1 · How does this session treat the portal hand-off?

- P1a (recommended) As a kept requirement only. The session marks K1 to K4 "kept for portal" and builds nothing. The envelope and producer get their own chart once the new portal's API exists.
- P1b Build the producer step and outbox in this session, against the old portal's API.
- P1c Leave it out until the portal exists.
- Steers: whether `integrations/portal/` and the change log skill are safe from cuts, and whether walk control keeps a phase-end record. P1b risks building against an API that is about to be replaced.

Needs: none new for P1a. P1b needs the portal keys in `.env` and the operator's word for each live push.
