# Intake: small-contract-fixes

## Scope

Destination framework (registered key `framework`). Two contract defects where a producer and its consumer disagree or a status claims success the result does not show: the handoff resolver adds `inputs.workspace` that the go-live schema rejects (#949), and seo-spider doctor and pull report ok while the VPS cannot resolve hosts (#952). Grouping is A's, at the signposts (issues/chart/emdash-suite-truth/forks/signposts.md, pick 8a).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#949 (mirrored seed issues/seeds/949-resolver-drafted-blueprint-go-live.md)
- GitHub: Tamdoma/tamdoma-framework#952 (mirrored seed issues/seeds/952-seo-spider-doctor-passes-and-pull.md)
- Operator: door t1xr message 2026-12-01 (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#949

# Resolver-drafted blueprint go-live handoffs halt INVALID_HANDOFF: resolver adds inputs.workspace, go_live schema rejects it

Source: Tamdoma/tamdoma-framework#949
URL: https://github.com/Tamdoma/tamdoma-framework/issues/949

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

A blueprint-mode `deployment-go-live` handoff drafted by `handoff-resolver.ts draft dev-cf-workers-deploy --mode blueprint --blueprint local-business-website --phase deployment-go-live --workspace website` halted `INVALID_HANDOFF` at `validation/preflight` before any external call: `data/inputs must NOT have unevaluated properties`. The drafted handoff carried `inputs.workspace: "website"`. Removing that one key by hand made the same handoff pass and the phase completed. A direct-mode go-live handoff without `workspace` passed earlier the same day.

## Location

- `.claude/hooks/infrastructure/handoff-resolver.ts` ~745-750: `mergedInputs.workspace = input.workspace` whenever `--workspace` is supplied (all skills, all modes).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` ~126-143: the `go_live` branch lists no `workspace` property and sets `unevaluatedProperties: false`; `workspace` is defined only in the prep branch.
- Workflow: website blueprint `deployment-go-live` (local-business-website, with the redirect-continuity extension contributing `[workspace]`-interpolated inputs).

## Reproduction

1. Active workspace `website`, phase `deployment-go-live`.
2. Draft with the command above (`--workspace` is needed so `[workspace]` interpolates in the extension-contributed redirect paths).
3. Write `draft_handoff` and invoke `dev-cf-workers-deploy` with it.
Frequency: every blueprint-mode go-live drafted with `--workspace`.

## Expected behavior

A resolver-drafted blueprint go-live handoff passes the deploy handoff schema without hand edits.

## Urgency

Every blueprint go-live fails on its first attempt. Workaround: delete `inputs.workspace` from the drafted handoff before dispatch. No live change happens on the failed attempt.

## Suspected cause

The resolver injects `inputs.workspace` for every skill when `--workspace` is passed, and the deploy schema's `go_live` (and possibly other non-prep) branches forbid unknown inputs. Contributing condition: the resolver needs `--workspace` to interpolate `[workspace]` in extension paths, so the flag cannot simply be omitted. Other deploy actions with `unevaluatedProperties: false` may be affected the same way (not checked).
Whose view: agent; confirmed by an independent QA read of both files.
Files read: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (installed consumer copies in Tamdoma/buffalo-exterminators, synced from this framework).
Not inspected: other skills' handoff schemas with closed `inputs`.
Related reports: Tamdoma/tamdoma-framework#451 (closed; added resolver workspace injection into inputs, which is the behavior that now collides with the closed go_live schema). Searched Tamdoma/tamdoma-framework, all states: "handoff-resolver workspace" (limit 10), "go_live INVALID_HANDOFF" (limit 10), own reports since two days back (limit 30).

## Source: Tamdoma/tamdoma-framework#952

# seo-spider doctor passes and pull reports ok: true while the VPS cannot resolve any hostname; the crawl yields one status-0 row

Source: Tamdoma/tamdoma-framework#952
URL: https://github.com/Tamdoma/tamdoma-framework/issues/952

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

`bun run integration seo-spider doctor` returned `ok: true` on every step (env, ssh-key, ssh-binary, scp-binary, connectivity, sf-cli, licence, eula, version, disk-space). The following `seo-spider pull --url https://buffaloexterminators.com --config technical-audit-v1` then returned `ok: true` and exit 0 twice, each run's `manifest.json` saying `status: complete`, while `internal_all.csv` held one row: `https://buffaloexterminators.com/` with status `0 Name Not Resolved`. The Screaming Frog crawl log showed `java.net.UnknownHostException` for the target and for `www.screamingfrog.co.uk` / `analytics.screamingfrog.co.uk`. The site resolved and served 200 from the operator machine. Cause on the VPS: the IPv4 DNS servers of the real adapter (`Ethernet Instance 0`) were empty; setting 1.1.1.1/8.8.8.8 on it fixed resolution.

The technical-seo-audit crawl phase (C2) caught the empty export and halted `CRAWL_FAILED`, so no wrong findings were produced; the cost was a passed preflight checkpoint and a wasted crawl dispatch.

## Location

- `integrations/seo-spider/shared.ts` ~1308-1507: doctor steps; none checks name resolution or outbound HTTP from the VPS.
- `integrations/seo-spider/shared.ts` ~730: `writeManifest` always writes `status: 'complete'` regardless of `url_count` or per-URL status.
- `integrations/seo-spider/commands/pull.ts` ~50: `pull` always returns `ok: true` after `executeCrawlAndFetch`.
- Workflow: seo/technical-seo-audit phases seo-spider-preflight and seo-spider-crawl.

## Reproduction

1. A Windows VPS whose active adapter has no DNS servers (SSH by IP still works).
2. Run `seo-spider doctor`: all steps pass.
3. Run `seo-spider pull --url <site> --config technical-audit-v1`: `ok: true`, manifest `status: complete`, one status-0 row.
Frequency: every run while VPS DNS is broken.

## Expected behavior

Doctor fails when the VPS cannot resolve and fetch a public hostname, and a pull whose crawl reached no URL (all rows status 0, or zero HTTP responses) does not report success.

## Urgency

The preflight checkpoint is approved on a false pass, and the crawl phase spends a dispatch before the problem shows. Workaround: check `Resolve-DnsName <site>` on the VPS before crawling; the skill's C2 check stops the phase.

## Suspected cause

Doctor verifies the SSH link and the Screaming Frog install but never exercises the VPS's own outbound name resolution, and the manifest/pull success status is fixed rather than derived from crawl results. Contributing condition: a VPS with a WSL virtual adapter can carry DNS servers on the wrong adapter, which looks configured in a casual check.
Whose view: agent.
Files read: `integrations/seo-spider/shared.ts`, `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/commands/doctor.ts` (installed consumer copies in Tamdoma/buffalo-exterminators, synced from this framework); crawl log `.spec/workspaces/seo/logs/testing/test-audit-technical-seo/2026-11-30-10e1a871-87c5-477f-8d93-7768bcc31685.md` in the consumer.
Not inspected: `resolve` command behavior on the same condition; Linux VPS variants.
Related reports: Tamdoma/tamdoma-framework#788 (closed; another preflight check that passed without verifying a crawl prerequisite, PAGESPEED_API_KEY). Searched Tamdoma/tamdoma-framework, all states: "seo-spider doctor" (limit 10), "seo-spider DNS" (limit 10, none), own reports since 2026-11-29 (limit 30).

## Source: operator door message 2026-12-01

I pulled 30 new issues from GitHub. You need to get them, consolidate them, and categorize them. Use the currently active consultants Fable and AGY in this tab. Full autopilot mode, even the signposts. Think about the problems from a systems perspective. Always lean towards removing redundancies while you are consulting with consultants. I do not want to stack code on top of code on top of code just to solve problems. Make all of the solutions elegant, clear, and functional. Function over form. Reducing complexity in the codebase is the key. Think about it as a systems thinker. Think about all the reinforcing and balancing loops as well as all of the stock and flow analysis. See the targets, too. For every chart when you release it, use Akrogon next and notify the watcher agent in w-framework

## Agent findings

- 2026-12-01 pull at 2026-12-01T07:43:22Z: split by A at the signposts; this chart holds #949 #952. Signpost 5a steers both: success derived from the result, the producer does not add keys the consumer's schema rejects.
- Needs sheet row N1 (pending, conditional, #952): seo-spider VPS SSH env for one read-only doctor run, needed only if a remote doctor step is added (issues/chart/emdash-suite-truth/forks/signposts.md `## Needs`).
