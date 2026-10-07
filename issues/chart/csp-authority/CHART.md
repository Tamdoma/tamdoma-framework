# Chart: csp-authority

## Destination
Production CSP contains only origins the live site uses; review and staging origins never ship.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `csp-authority` (sources #175):
  - `csp-contribution-compiler`, blocked-by verifier-boundaries `dist-root-binding`
  - `csp-effective-policy-check`, blocked-by `csp-contribution-compiler`
- Botpoison delivery and its contribution stay with the open form-uploads chart. The compiler consumes whatever forms.yaml declares.

## Spine

### CSP chain spine (B)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The CSP spine test lives under `.claude/hooks/tests/`. csp-contribution-compiler creates it with stages 1-6. csp-effective-policy-check adds stages 7-8. (B)

Model stages replay recorded real runs made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort. Sonnet 5.5 passed the tier check and Haiku fails it (record: [launcher proof](../verifier-boundaries/slots/launcher-proof-2.1.292.md)). Each recording carries source, revision, date and capture command, and is re-recorded, never hand-patched. (B)

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Analytics security hints (security-hints.md) emit typed contributions, with no final header and no Lens or preview origin (B) | csp-contribution-compiler (B) | Replay of a recorded real arch-create-analytics-config security-hints run on the fixture site (B) |
| 2. Forms, fonts and embeds contributions: forms.yaml (Formspark plus Botpoison) and the build's font and embed sources (B) | csp-contribution-compiler (B) | real (B) |
| 3. Compilation: `compileCsp(contributions, posture)` (B) | csp-contribution-compiler (B) | real (B) |
| 4. Fixture Astro build: the build owner writes the compiled policy before the build. The built headers belong to the published build identity read through `inputs.dist_root`. (B) | csp-contribution-compiler (B) | real build (B) |
| 5. Deploy-config emission: dev-cf-workers-deploy emit-deploy-config (`scripts/run-prep.ts`, `dry_run`) ships the built headers byte-equal without recompiling, with analytics on and off (B) | csp-contribution-compiler (B) | real, dry run, no external mutation (B) |
| 6. Worker-generated response header path: every Worker-generated response the emitted config can serve carries the compiled policy through the explicit path (B) | csp-contribution-compiler (B) | real, the emitted Worker code called in process with a request (B) |
| 7. Effective-policy check on built output: every external request the built pages make is allowed for its request kind, and no review-only grant ships (B) | csp-effective-policy-check (B) | real (B) |
| 8. Served-policy check: the same checker on served response headers (B) | csp-effective-policy-check (B) | Replay of the raw served-response capture (status line and headers per route) saved by the leaf's live Worker run of the stage 5 emitted config, with source, date and command. Until that run, the stage holds hand-written cases labelled hand-written, shaped on the cf-worker door proof's three response kinds: `/` 200 with the `_headers` CSP, `/index.html` 307 with the `_headers` CSP, and a Worker-first route with its own CSP. (B) |

Red cases (B):
- A contribution that compiles but is missing from the emitted deploy headers turns stage 5 red. (B)
- A Worker-generated response whose CSP differs from the compiled policy turns stage 6 red. (B)
- A served response whose effective policy blocks a request the built check allowed turns stage 8 red. (B)

Rule owners (B):
- csp-contribution-compiler owns the contribution format, the compiler, build materialization, deploy-config shipping and the Worker header path. security-hints.md states the contribution format the compiler reads. (B)
- csp-effective-policy-check owns the effective-policy rule. The compiler and the check import one directive model. (A,B)

The live Worker run is not a merge requirement. Its capture enters blocking checks only through stage 8's replay. (A,B)

## Forks taken
- [CSP assembly owner](forks/csp-owner.md): typed contributions, one pure compiler materialized by the build owner, effective-policy check on the built site (1a).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
