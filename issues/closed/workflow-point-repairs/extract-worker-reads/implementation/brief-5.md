# Sub-brief U5: live proof driver `run-extract-worker-reads-proof.ts`

## 1. Goal

Implement plan D6: a committed driver `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` that proves brief criteria 1 and 3 end-to-end — a real `data-extraction-prep` run writes `context_paths` on manifest units, `batch-lane create` emits them in `work.items`, and one real `dev-extract-batch` worker (through a sonnet-group slot, `launchSkillSession` with `skipPermissions: false`) writes page data matching its composition and `meta-lookup.json`.

## 2. Numbered acceptance criteria

1. `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --help` prints usage and exits 0 without side effects.
2. `--evidence-dir <dir>` (default `.temp/extract-worker-reads-proof`) drives the full run:
   a. rebuilds the trusted consumer via `createAcceptanceConsumer` (source root = this worktree, refuses on dirty tree)
   b. seeds a minimal fixture: `composition_maps` dir with `custom/home.json` + `templates/service.json`, a writer-content dir with a `manifest.yaml` covering 4 `status: complete` pages (1 CUSTOM `home`, 2 family pages of `page_type: service`, 1 page of a `page_type` matching no template — the SECONDARY unit) and the deliverable markdown files, a meta-mapping markdown with a `Page URL`/`Title Tag`/`Meta Description` table row per page, and an `_component-map.json`
   c. writes a `dev-build-astro` blueprint handoff for phase `development-data-extraction-prep` with `skipped_phases` for earlier phases, required inputs `component_map`/`output_path`/`composition_maps_path`/`writer_content_path`/`meta_mapping_path`/`workspace: website` and whatever else the route requires (mirror `prepareFreshSite` in `run-context-acceptance.ts`), then launches it with `launchSkillSession({ consumer, skipPermissions: false, model: 'claude-sonnet-5-5', effort: 'high' })`
   d. asserts the produced `manifest.yaml` units carry `context_paths` per class: custom unit names `custom/home.json`, the family representative names `templates/service.json`, the secondary unit names no composition, and every unit names `src/data/shared/meta-lookup.json`
   e. runs `batch-lane create` and asserts the emitted `work.items` carry the same `context_paths`
   f. seeds a writer deliverable for `home` plus enough `.spec` state for dispatch (follow the `canonicalState`/`enterBlueprint`/`seedHookState` pattern from `run-context-acceptance.ts`), then launches one session invoking skill `meta-batch-slot-6` with the emitted CUSTOM-unit handoff path
   g. asserts the written data file exists under `<output_path>/src/data/pages/` (or wherever the extraction contract places `home`), that its section keys and `component` IDs match `custom/home.json` sections, and that `meta.title`/`meta.description` equal the `meta-lookup.json` entry for `/`
   h. writes `<evidence-dir>/evidence.json` recording: consumer revision, session records (ids, model, dispatched handoff paths), the emitted handoff JSON, the manifest units, the written data file path, each assertion result, wall-clock seconds per live call, and the captured argv (model, date, capture command)
3. On any failed assertion the script exits 1 naming the failing check; successful run exits 0.
4. The driver never writes `.env` files, never passes `--dangerously-skip-permissions`, and never runs `git` mutations on the source worktree.

## 3. Read-first list

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `checkConsumerTrust`, `CONSUMER_ROOT`; reuse, do not copy
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SkillLaunch`, `SessionRecord`
- `.claude/workflow/scripts/run-context-acceptance.ts` — patterns to mirror: `canonicalState`/`activateWorkspace`/`enterBlueprintState` (:826-861), `skippedPhaseNames` (:877-888), `seedHookState` (:420-435), `prepareFreshSite` handoff shape (:718-790), `releaseSessionLease`
- `.claude/skills/dev-build-astro/SKILL.md` — `data-extraction-prep` route inputs (subroutine table :339+)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — Steps 1, 4.5, 4.6 (the manifest shape you seed expectations for)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` :184-199 — meta-mapping table format
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/pass-county-grouped/composition-maps/custom/homepage.json` — minimal valid `composition-v1` example
- `.claude/skills/_shared/constants/batch-slot-pool.json` — sonnet group = `meta-batch-slot-6..10` (`claude-sonnet-5-5`/`high`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (new file).

Interfaces:
- `createAcceptanceConsumer(options?: { root?: string }): Promise<{ root, revision, env }>` — default root resolves to the worktree the script file lives in; pass `root` explicitly as `path.resolve(__dirname, '../../..')` for clarity.
- `launchSkillSession({ consumer, prompt, model, effort, skipPermissions: false }): Promise<SessionRecord>` — record `dispatches` carry `skill`, `agent_id`, `child_transcript_path`, `handoff_path`.
- `batch-lane create <manifest> <assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> dev-extract-batch` — run via `Bun.spawnSync(['bun', ...], { cwd: consumerRoot })`; the manifest lives at `<output_path>/manifest.yaml` and assignments beside it under `.spec` context dir (`/.spec/workspaces/website/context/development/<project>/_content-batch-assignments.yaml`); both written by the prep session.
- Session lease: `bun .claude/workflow/scripts/release-session-lease.ts` between sessions, mirroring `run-batch-lane-trace.ts` lines ~607-612.
- Prompt shape: `Invoke the Skill tool with skill "<skill>" and args "<handoff-rel>". Then stop.` — `args` repo-relative with leading `/`.
- The worker child's model is the invoked skill's frontmatter pin: `meta-batch-slot-6` = `claude-sonnet-5-5`/`high`. The launcher's `--model` covers the orchestrating session; record both.

Must land first: U1 (Step 4.5 rule), U2 (reads declaration). Consumed by: nothing (proof tooling).

## 5. Do-not, reasons and exceptions

- Do not modify `createAcceptanceConsumer`, `session-trace`, or any `_shared` script — reuse as-is; exception: a real defect in them is a mismatch back to A.
- Do not write fixture content with real credentials; the consumer builder and this script must skip `.env*` on any directory copy (the D&R copy convention does this).
- Do not depend on files outside the repo (`/home/ivan/Work/personal/...` D&R paths) — the fixture is generated inside the consumer, self-contained; exception: none.
- Do not weaken assertions to pass — if the live worker's output format differs from expectation, the fix is a more faithful assertion keyed on the composition contract, not a looser one; mismatch back to A if unresolvable.
- The SECONDARY unit needs no composition entry but still carries `context_paths` (possibly only meta-lookup or `[]`) — assert key presence, not length; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the read-first files; note which `run-context-acceptance.ts` helpers are exported vs file-local — copy only what you need (file-local helpers like `canonicalState`, `seedHookState` are small; duplicating ~60 lines beats importing a 1500-line driver's internals).
2. Write the driver skeleton: argv parse (`--evidence-dir`, `--help`), `createAcceptanceConsumer`, seeded fixture writers.
3. Add prep dispatch + manifest/context_paths assertions.
4. Add `batch-lane create` + `work.items` assertions.
5. Add worker session launch + output assertions.
6. Add evidence.json writer and console summary.
7. `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --help` works; `bun run hooks:parity && bun run contracts:verify` passes; commit the file. Do NOT run the live proof yourself (A runs it after all waves land on the lane; the script needs the leaf's committed doc changes inside the consumer archive).

Advisory size: 1 file ~350-500 lines, under 30 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify`

Plus `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --help` printing usage.

## 8. Done-when, evidence and report

Driver committed; `--help` output pasted; checks output pasted. Live-run evidence is A's step 3 job — report it as unverified by you.

Changed files and reasons: `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (new, committed as f5e0717a1 on worktree extract-worker-reads-u5) — the D6 driver: consumer rebuild via createAcceptanceConsumer, self-contained fixture (composition-maps custom/home + templates/service + _navigation-spec + _vocabulary-manifest, writer-content manifest + 4 deliverable pages, meta-mapping table, _component-map), blueprint prep handoff for development-data-extraction-prep with skipped_phases, launchSkillSession with skipPermissions:false at claude-sonnet-5-5/high, manifest context_paths assertions per unit class, batch-lane create + work.items equality assertions, one meta-batch-slot-6 worker session on the home-unit handoff, data-file assertions (sections keys/component IDs vs custom/home.json, meta.title/description vs meta-lookup.json['/']), evidence.json writer.
Tests run: `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --help` prints usage, exit 0; bogus flag exits 2; `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity` — 17 pass 0 fail; `bun run contracts:verify` — contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutine frontmatter, unchanged); `bun run hooks:typecheck` — clean.
Known limitations: the driver was never run live (A's step); likely live-run friction points are the prep agent's navigation parity (seeded _navigation-spec.json is minimal), the agent's classification read of writer manifest page_type vs unit_type (both fields are seeded identically), and whether the worker emits .ts or .json for the home unit (readDataFile handles both, unparseable shapes become named assertion failures).
Unverified criteria: 2a-2h and 3 (the live run, all manifest/item/output assertions, and evidence.json content) are unverified by me — the proof is A's post-commit step; criterion 1 (--help) verified; criterion 4 verified by construction (no .env writes, skipPermissions:false, no git mutations on the source worktree).
