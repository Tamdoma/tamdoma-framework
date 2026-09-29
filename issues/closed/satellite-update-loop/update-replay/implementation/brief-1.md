# Brief U1: update-replay fixtures (canned ideation + kill shim)

## 1. Goal

Own `.claude/workflow/scripts/fixtures/satellite-update-replay/`: the canned ideation set that makes cycle 1 emit the AC4 six-idea mix (plan D6), and the live kill shim (plan D8). No other files.

## 2. Numbered acceptance criteria

- C1: One canned file per prompt template (`new-article`, `refresh-without-rewrite`, `internal-linking`, `outbound-authority-linking`, `dilutor-refresh`) at `canned-llm-output/<sha256(template bytes)>.json`, each valid `CannedIdeationOutput`: `_schema_version "1.0.0"`, `prompt_template` naming its template, `prompt_hash` equal to the recomputed template hash. Cycle 2 reuses this identical set (same positional idea ids under the new cycle id); no second set.
- C2: The set yields the AC4 mix for cycle 1: one `new_article`; one `refresh`; one `internal_link` and one `outbound_authority` sharing one page id; one `dilutor_refresh` whose `replace_url` occurs in exactly three seeded fixture page bodies; one `dilutor_refresh` carrying the placeholder URL. Every count is within the cadence caps asserted in `run-drip-cadence.ts` (~line 745-747).
- C3: `wrangler-kill-shim` is an executable script that runs the real `wrangler` (resolved from PATH after its own dir) with identical arguments and, only when the subcommand is `versions deploy` and it exits 0, kills its parent process. Other subcommands and non-zero exits pass through untouched. Committed with mode 0755.
- C4: One `bun:test` file beside the fixtures proves C1-C3 red-then-green: hash/filename match per template, mix counts, `replace_url` occurrence count in seeded fixture pages, cap compliance, shim passthrough/kill/no-kill behavior with a fake parent and fake real-wrangler.
- C5: The section-8 report records prompt hashes, chosen site/page ids per idea, the `replace_url` plus its three pages, the placeholder URL, and the refresh target page id (U4's edit target).

## 3. Read-first list

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`: `llmIdeate` (~575-600), suggestion shapes + caps (~600-750), D24 bundle-to-idea mapping (~455-520)
- `.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/*.md` (hash input; first line `# version: x.y.z`)
- Fixture pages: `.claude/workspaces/seo/satellite-network/test/fixture-network/` (config `control/satellite-network-config.json`, site `04-content/pages/*.md`)
- Shim pattern: `WRANGLER_STUB` in `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts`
- This skill folder's `ponytail.md`
- Index only on a gap in this list.

## 4. Change list and needed interfaces

- New: `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/<hash>.json` (5 files) -> C1 C2
- New: `.claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim` (mode 0755) -> C3
- New: `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` -> C4
- Chunks that must land first: none. Paths owned: the `fixtures/satellite-update-replay/` dir only. Consumed output: none; U4 consumes this unit's C5 record.
- Binding facts: canned path the engine reads is `<networkRoot>/../canned-llm-output/<promptHash>.json` where `promptHash = sha256` of raw template bytes; engine asserts `prompt_template` and `prompt_hash` match (`FIXTURE_PROMPT_MISMATCH` otherwise). Suggestion field shapes come only from the `llmIdeate` call sites and the D24 mapping. Fixture sites are site-1..site-4; cycle ideas target site-1 for cycle 1. Dilutor `replace_url` matching is literal substring in current page bodies.

## 5. Do-not, reasons and exceptions

- Do not edit the cadence engine or prompt templates: fixture hashes must match committed bytes, and template edits would invalidate every consumer. Exception: none; a template bug is a mismatch with evidence.
- Do not invent suggestion fields: shapes come from code, and an extra field fails the engine asserts. Exception: none.
- Do not weaken the C2 mix or exceed caps: AC4/AC5 depend on the exact mix. Exception: return a mismatch (cap values + pool contents as evidence) and B revises the brief; never silently reshape the mix.
- Do not touch the run script, spec, package.json or runbook: other units own them. Exception: none.
- Restated: templates and engine are read-only; suggestion shapes are code-derived; an unsatisfiable mix returns a mismatch with cap/pool evidence instead of a weaker set; this unit's paths are only its fixture dir.

## 6. Ordered steps

1. Read the `llmIdeate` call sites + D24 mapping; derive exact suggestion shapes per template (C1 C2).
2. Read fixture site-1 pages; pick the shared link page, the refresh target page, and a `replace_url` occurring in exactly three page bodies; record choices (C2 C5).
3. Write the 5 canned files with recomputed hashes (C1 C2). Advisory size: ~7 files, under 28 turns; beyond that return a mismatch with evidence, not a partial set.
4. Write `wrangler-kill-shim` (C3).
5. Write `fixtures-verify.test.ts` first (red: run against empty/wrong fixtures), then make it green (C4). Run `bun install` in the worktree before any test. Targeted check: `bun test ./<relative path to the test file>` (the `./` prefix is required).
6. Run the section-7 command (C4).

## 7. Commands

```bash
export AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when C1-C5 hold with pasted red/green runs of the verify test plus the section-7 result. No E2E artifact (fixtures only). Limitations and unverified criteria stay explicit; the full replay run is B's post-merge job, not this unit's.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
