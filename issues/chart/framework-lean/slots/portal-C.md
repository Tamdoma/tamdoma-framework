# Portal readiness — Slot C (`framework-lean`)

**Short answer:** Yes, this is straightforward — the framework already ships an active portal API bridge and client-facing generators, just without a skill wiring them together yet.

## 1. What the framework already has

- **Active portal integration bridge:** `integrations/portal/` (`config.yaml`, `README.md`, `commands/{doctor,push-report,push-update,push-resource}.ts`) already runs through `bun run integration portal <cmd>` (`integrations/_runner.ts`) under `integrations/docs/app-api-contract.md` (framework-unaware HTTP API, short-lived bearer token exchange, explicit `--agent-acknowledged-write true` guard). It posts `ReportEnvelope` (`/v1/reports`), `UpdateInput` (`/v1/updates`), and `LinkResourceInput` (`/v1/resources`). **Gap:** no skill in `.claude/skills/` calls `integrations/portal` yet.
- **Client-readable generators:** `.claude/skills/cast-draft-changelog/` (client changelogs verified against changed files), `.claude/skills/cast-satellite-status-report/` (self-contained `STATUS.html`), `.claude/skills/admin-client-handover/` (clean handover zip + `DEPLOY.md`/`INVENTORY.md`), audit report skills (`.claude/skills/test-audit-{backlink-portfolio,technical-seo,journey-strategy,live-site}/`), and `.claude/skills/_shared/libraries/{report-emitter,report-structure.md,report-build-method.md}`.
- **Clean client/internal split & connector precedent:** `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` (`<!-- METADATA -->`) already separates client-facing content from internal notes; `.claude/skills/dev-lens-connector/` + `integrations/lens/` proves the connector-skill pattern.

## 2. Smallest transfer mechanism & cut-down guardrails

- **Envelope:** One lightweight JSON file (or YAML-frontmatter Markdown) with a small fixed header (`id`, `client`, `workspace`, `blueprint`, `phase`, `kind: report|update|resource`, `status`, `created_at`, `files[]`) plus a **model-written plain-language `summary`** and **free-form `body`** (Markdown/HTML stripped at `<!-- METADATA -->`). That keeps routing deterministic while letting a model explain outcomes in client-friendly terms.
- **Where written:** As an optional blueprint-end or phase-end step via one reusable `cast-*` / publisher skill (not inside a blocking hook, so non-portal runs stay untouched and free-form summaries never stall walks).
- **How it leaves the factory:** Write the envelope file locally first (durable artifact/audit trail), then push over HTTP via `bun run integration portal push-report|push-update|push-resource --input <file>` (or sync the local outbox directory via git/API if the new portal prefers pull). The portal stays framework-unaware per `integrations/docs/app-api-contract.md`.
- **Must NOT delete during `framework-lean`:** `integrations/_runner.ts`, `integrations/portal/`, `integrations/docs/app-api-contract.md`, `.claude/skills/cast-draft-changelog/`, `.claude/skills/cast-satellite-status-report/`, `.claude/skills/admin-client-handover/`, `.claude/skills/dev-lens-connector/`, `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`, and `.claude/skills/_shared/libraries/report-emitter/`. No new portal code is needed during the cut-down — just keep those seams intact.

## 3. Portal repo check (`/home/ivan/Work/infra/tamdoma/portal`)

Exists as a git repo with **no `README.md`**; top-level layout holds only `.git/` and `userinput/`. No app code or ingest API contract is present yet, so `integrations/docs/app-api-contract.md` and `integrations/portal/` remain the only concrete boundary on disk.

## 4. Proposed signposts question

Worth one short guardrail question so the dead-wood sweep does not delete `integrations/portal/` (which has zero skill callers today) or `cast-*` skills:

### Q8. How should `framework-lean` handle client-portal readiness?
- **8a (Recommended):** **Protect the existing bridge, build nothing new yet.** Exempt `integrations/portal/`, `integrations/_runner.ts`, `integrations/docs/app-api-contract.md`, `cast-*` skills, and the `<!-- METADATA -->` convention from dead-wood deletion; defer any new publisher skill or envelope schema until `/home/ivan/Work/infra/tamdoma/portal` has an API contract.
- **8b:** **Define one minimal outbox envelope convention now** (local file drop at blueprint end, no live push) while slimming the rest of the framework.
- **8c:** **Treat `integrations/portal/` as dead wood** if no skill calls it, and rebuild the bridge later when the new portal exists.
- **Steers:** Whether zero-caller portal plumbing and `cast-*` skills survive dead-wood pruning, and whether `framework-lean` stays a pure cut-down.
