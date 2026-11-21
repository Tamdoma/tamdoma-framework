# Intake: bun-1-4-5-runtimes

## Scope

One outcome: framework:verify:cheap passes test:satellite-fixture-network on host Bun 1.4.5 at main, through the sanctioned re-record path, with no hand edit of runtimes.json and no Bun downgrade.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#768
- Operator: decision relayed by watcher t1xw into door t1xr, 2026-11-20 (pasted into this session)

## Source: Tamdoma/tamdoma-framework#768

## Observation
`checks.cheap` (`bun run framework:verify:cheap`) is red on the base commit and on a leaf head because one script fails: `test:satellite-fixture-network` exits 1. Excerpt:

```
test:satellite-fixture-network | RUN 1 FAILED
test:satellite-fixture-network | STEP_FAIL chain-per-site-design-check: CHAIN_DESIGN_CHECK_FAILED: site-2 exit 1: RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)
```

Every other script in `framework:verify:cheap` passed on both runs.

- Leaf: domain-ready-command (Tamdoma/tamdoma-framework#728)
- Head: c18fc4dcb76991137e5411bc881654483836f754 (red, then red again on one retry of the same command)
- Compared base (merge-base with origin/main): 23039a69584787a52d925862e2ceed65d43e845b (red, same failure, from `akrogon verify --known-red`)
- Host Bun: 1.4.5
- Kept logs (operator machine): `issues/open/domain-ready-command/domain-ready-command/implementation/check-cheap-1795173419884-3590314.log` (head), `check-cheap-retry-1795173453670-3604360.log` (retry), `check-cheap-1795173474205-3615093.log` (base)

## Location
`package.json` script `test:satellite-fixture-network` (`bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`), in `framework:verify:cheap`. The halt comes from `.claude/skills/dev-render-satellite/scripts/render-sites.ts:296-301`.

## Reproduction
On a host whose `bun --version` is 1.4.5, run `bun run test:satellite-fixture-network` at 23039a695. It fails every time (3 of 3 runs here).

## Expected behavior
Not provided.

## Urgency
Every leaf's `akrogon verify` is red on `checks.cheap` on a Bun 1.4.5 host. Leaves can pass only through the known-red judgment. Known workaround: run on Bun 1.4.4.

## Suspected cause
`render-sites.ts:295-301` refuses to render when `Bun.version` is not in the renderer's `runtimes.json`. `.claude/skills/dev-render-satellite/renderers/1.18.1/runtimes.json` lists only `1.4.4`, and the host has moved to Bun 1.4.5. The check works as written. The pinned runtime list is behind the host runtime.

- Whose view: agent.
- Files read: `render-sites.ts:280-305`, `renderers/1.18.1/runtimes.json`, `package.json:210`.
- Not inspected: whether renderer 1.18.1 output is identical on 1.4.5, and how runtimes.json is meant to be updated (the re-record path).
- Related reports: none found. Searched Tamdoma/tamdoma-framework with all states for "RENDERER_RUNTIME_UNTESTED", "renderer runtime untested", "renderer expectations bun" (limit 10), and my reports created since 2026-11-18 (limit 30).

## Source: operator relay t1xw 2026-11-20

Relayed by the watcher, not typed in this door:

```text
Watch: operator decision for Tamdoma/tamdoma-framework#768 (urgent). Host Bun moved 1.4.4->1.4.5 at 2026-11-20 09:51Z (pacman), so test:satellite-fixture-network halts RENDERER_RUNTIME_UNTESTED in framework:verify:cheap on base 23039a695. Every merge fails until fixed: domain-ready-command already failed at merge on it, and capture-inputs-stamped and local-recording-tie-rerecord will hit it next. Operator decision: chart #768 now as the next leaf, fastest route you allow (direct route if it qualifies). Fix: run the sanctioned path, bun .claude/skills/dev-render-satellite/test/record-expectations.ts on Bun 1.4.5; it appends 1.4.5 to each renderers/<v>/runtimes.json only when every expectation reproduces (record-expectations.ts:11, :709-714). If any expectation mismatches, that is a real renderer drift: stop and report it rather than hand-editing runtimes.json. Do not downgrade Bun. Hand off to me and I run akrogon next, then resume domain-ready-command at merge after it lands.
```

## Agent findings

- record-expectations.ts:704-714 throws `expectation mismatch` before it appends Bun.version to runtimes.json, so an append happens only after every site of that version reproduced.
- Precedent: f7c7ccc88 (2026-10-24) registered Bun 1.4.4 the same way, runtimes.json only.
- Probe at 23039a695 on Bun 1.4.5 (direct/record-expectations-1.4.5.log): exit 0 in 27 s, 56 PASS lines, 0 fail or mismatch lines; all 51 renderers 1.0.0 to 1.18.1 reproduce, `current source reproduces frozen 1.18.1`, scenarios old-pin and removed-module pass. Diff: 51 runtimes.json files, each gains "1.4.5" and nothing else.
- Rerun after the append (direct/record-expectations-1.4.5-rerun.log): exit 0, no further change.
- `bun run test:satellite-fixture-network` on the changed tree: exit 0 in 18 s (direct/satellite-fixture-network-1.4.5.log).
