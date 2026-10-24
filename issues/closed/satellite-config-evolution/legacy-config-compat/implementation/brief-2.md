# Brief 2: ban resolver over inline and legacy-path sources

## 1. Goal

Per plan decisions D3 and D4: one ban resolver in `proposal-inputs.ts` takes the whole `drip_cadence` block, reads the legacy `banned_outbound_domains_path` file when present, and both cadence call sites pass the block. The retired `site_domain_list_path`, `page_inventory_path_pattern` and `page_inventory_freshness_threshold_days` keys are accepted in the type but never read.

## 2. Numbered acceptance criteria

1. `bannedOutboundDomains(drip)` returns the deduped lowercased inline `banned_outbound_domains` when present and no path key is set.
2. With only `banned_outbound_domains_path`, it resolves the path — relative against the repo root from `repoRoot()` (honours `CLAUDE_PROJECT_DIR`), absolute as given — reads the file, and returns its string `domains` array lowercased and deduped; `{ "domains": [] }` returns `[]`.
3. Refusals name the cause: both keys present → `INVALID_INPUT` naming both keys; neither present → `MISSING_INPUT` naming the ban keys (must still include the substring `banned_outbound_domains`); missing file → `MISSING_INPUT` naming the resolved path; unparseable JSON or no string `domains` array → `INVALID_INPUT` naming the resolved path.
4. `proposal-context.ts` prints the path-sourced domains in `banned_domains`; `run-drip-cadence.ts` enforces them with `BANNED_DOMAIN_TARGET`. Both call sites pass the cadence block, not the array.
5. `DripCadenceConfig` gains `readonly banned_outbound_domains_path?: string`; the three never-read keys are not added to the type.

## 3. Read-first list

- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` — `DripCadenceConfig` (line ~19), `bannedOutboundDomains` (line ~231), `assert`/`DripCadenceError`, `loadProposal`'s `try/catch` parse pattern.
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts` line 59 and `run-drip-cadence.ts` line 442 — the two call sites.
- `.claude/hooks/infrastructure/paths.ts` — re-exports `repoRoot` from `_shared/libraries/repo-paths`; already in the cadence module graph through `network-paths.ts`, so no new dependency.
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — the planned legacy block at the end (read-only for you; never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly three paths:

- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts`
  - `DripCadenceConfig` gains `readonly banned_outbound_domains_path?: string`.
  - Change the signature to `bannedOutboundDomains(drip: DripCadenceConfig): readonly string[]`:
    - both `banned_outbound_domains` and `banned_outbound_domains_path` present → `assert(false, "INVALID_INPUT", ...)` naming both keys;
    - inline present → existing dedupe-lowercase body;
    - path present → `resolve(repoRoot(), drip.banned_outbound_domains_path)` (import `repoRoot` from `../../../hooks/infrastructure/paths` and `resolve` from `path`); `assert(existsSync(resolved), "MISSING_INPUT", resolved)`; parse with a `try/catch` SyntaxError → `DripCadenceError("INVALID_INPUT", resolved + ": " + message)` mirroring `loadProposal`; `assert(Array.isArray(parsed.domains) && every string, "INVALID_INPUT", resolved)`;
    - neither → `assert(false, "MISSING_INPUT", "drip_cadence.banned_outbound_domains or banned_outbound_domains_path")` or equivalent containing `banned_outbound_domains`.
  - Update the leading comment so it states the policy source is the inline list or the legacy path file.
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts` — line 59: `bannedOutboundDomains(cadence)`.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — line 442: `bannedOutboundDomains(config.drip_cadence)`.

The sibling unit edits the schema JSON only; no file overlap, no shared test resource, no ordering.

## 5. Do-not, reasons and exceptions

- Do not edit the planned tests (`run-fixture.ts`, `legacy-config-compat.test.ts`) — a red or wrong planned test returns a mismatch to A.
- Do not read or act on `site_domain_list_path`, `page_inventory_path_pattern`, `page_inventory_freshness_threshold_days` — they are accepted-but-ignored; reading them breaks criterion 6.
- Do not make a missing or malformed legacy file return `[]` — a silent empty policy drops the ban list (drip-inputs Taken 3: missing list fails).
- Do not merge the authority pool's `banned_domains` or require the list non-empty — that pre-dda95eaaa behavior is retired.
- Do not touch `run-satellite-update-replay.ts` — its consumer config is always canonical.
- Do not edit the schema file or README — those belong to the sibling unit; the exception is a revised brief from A.

Reasons restated: the cadence scripts read config JSON raw, so the resolver is the only guard at this boundary; silent fallbacks and reads of retired keys are the defect class this leaf exists to prevent. Return a mismatch instead of changing scope.

## 6. Ordered steps

1. In the worktree, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once (the worktree has no node_modules).
2. Edit `proposal-inputs.ts` per section 4.
3. Edit both call sites.
4. Run `akrogon run-check --name u2-resolver -- bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`. Expected: the four ban-resolver tests pass; the frozen-config reader tests stay red until the sibling schema unit lands — expected, not your defect.
5. Run `akrogon run-check --name u2-cadence -- bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`. Expected: fully green — the cadence path reads config JSON raw and never schema-validates, so your resolver alone satisfies every legacy leg.
6. Commit on the detached HEAD with a scoped message naming the leaf slug, e.g. `feat(legacy-config-compat): resolve ban policy from inline list or legacy path`.

Advisory size: 3 files, under ~15 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first)
- `akrogon run-check --name u2-resolver -- bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`
- `akrogon run-check --name u2-cadence -- bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`

Run no other suite; A owns the rest.

## 8. Done-when, evidence and report

Done when criteria 1–5 hold, both commands show their expected results, and your commit is on the detached HEAD. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
