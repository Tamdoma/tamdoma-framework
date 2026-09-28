# Review A: isolated-variant-workers

Base: `15e2c8d1606893a8acaddf89889e115f0f70b4e2`
Reviewed head: `f64e29c70da1be15c380ee111b319632c036e618`
Phase: check.review (initial, blind)

## Verdict: fix

## Findings

### Fix

**F1 — `design-variant-batch` can no longer execute repair units; live `repairs_with` contract broken.**

The Work-section rewrite dropped all repair-mode handling:

- Turn 1 reads only `batch.reads.create` keys (`tokens_path, content_files, ia_path`). Repair items require `reads.repair` keys (`path, spec_path, tokens_path, content_files, ia_path`) — `path` (the file to fix) and `spec_path` (the revised brief) are never read.
- Turn 2 lost the repair sentence the base file carried ("For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags..."). That sentence was added by the merged sibling leaf `rendered-variant-review` (its plan D13) and is sibling-owned per this leaf's design exclusions.
- `inject.create` correctly skips repair items (D1), so no `## Unit brief:` is injected for them — verified by rendering a repair-item handoff: zero `## Unit brief` sections. Combined with "never Read `spec_path` again", the repair worker has no brief at all.
- The subroutine still declares "The same subroutine governs repair units, where `path` names the existing file to fix", and `check-batch-reads.ts` validates repair items against `reads.repair` — but the worker instructions contradict both.

Live surface: all three website blueprints carry `mockups-impeccable-audit` → `repairs_with: design-variant-batch`, and `make-repair-handoffs.sh` emits `repair: {kind, items}` units for this skill. A repair dispatch would generate (check-batch-reads passes) but the worker is told to "Build the unit" while reading only create keys.

Done criterion: A1 (batch skill block + Work) plus the design exclusion that `repairs:`/`reads.repair` remain functional sibling-owned surface. Repair: restore repair-mode handling in Work (mode-aware Turn 1 reads per `batch.reads`, Turn 2 repair sentence, `spec_path` read allowed for repair units), mirroring `design-compose-batch` wording.

### Nits

**N1 — `contracts.md` per-variant checklist dropped the `asset_map` content-first line.** `asset_map` remains a live input (`SKILL.md:41`, `page-builder.md:31`, `variant-assembler.md:144,217` still validate it). D6 scoped the checklist edit to CDN/Tier/Google drops plus Lens-safe/inline-motion/font additions; this deletion is outside that scope and leaves builder self-check inconsistent with assembler validation.

**N2 — `resolveRepoPathWithOps` resolves non-marker leading-slash paths as filesystem-absolute, not repo-absolute.** Plan D1 says inject paths are "repo-relative or repo-absolute with leading `/`, resolved under repo root". A `spec_path` like `/integrations/x.md` resolves to the filesystem root instead of `<repo>/integrations/x.md`, and diverges from `check-batch-reads.ts` `resolveUnderRepo` which treats every leading-slash path as repo-relative. Latent only: the planner writes `.spec/...` relative paths.

**N3 — Work section wording conflict.** "Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field names them" conflicts with the on-demand permission for `.claude/skills/design-create-mockup/libraries/motion-reference.md`, which is a library file never named in `work.items`. The on-demand sentence precedes and should win, but the text contradicts itself.

## Verification evidence

- `bun run hooks:parity`: 17/17 pass. `bun run contracts:verify`: `contracts: ok` (pre-existing backlink-portfolio warnings only). `bun run hooks:selftest`: 1593 pass, 0 fail — includes 6 new `variant-builder-no-browser` stdin cases through both entry points and 6 `direct-variant-route` tests.
- `bun run skills:scan`: 82 compliant, 0 failures. `bun run sections:scan`: 0 violations.
- Rendered all 3 fixture handoffs (`--render meta-batch-slot-N`): each shows its own `ISOLATED-MARKER-ALPHA-0N` only (sibling markers 0), `## Unit brief:`, `## Contracts`, `## Subroutine: build/variant-builder` present, zero deleted-doc strings.
- `check-batch-reads.ts design-variant-batch` exits 1 on both negative fixtures, naming unit/key/path (`missing required key tokens_path`, `ia_path path not found`).
- Deleted-name grep (`gsap-patterns|motion-patterns|animation-strategy|variant-html-template|whole-skill-homepage-variants`) over `.claude/` and `docs/`: empty.
- `framework:verify` failures reproduced and confirmed pre-existing: `lint` errors are `useNodejsImportProtocol` on untouched lines (engine.ts:15-16 predate the diff; the diff adds only line 31); `test:schema-version-bumps` fails on `browser-pack.schema.yaml` changed by parent commit `940e37600`, not this diff.
- `injected-bytes.json` shape matches D12 (`sources[]` with base/after bytes, `workers[]` with declared/effective/evidence); artifacts under `.temp/homepage-variant-process/isolated-variant-workers/`.
- Hook rule: `appliesTo: {tools: ['*']}` + in-run filter is a correct adaptation — engine matches tool names exactly or `'*'` only (engine.ts:115-117); plan's literal `[Bash, mcp__claude-in-chrome__*]` prefix form is not supported. Bound path verified: `skill_dispatches[].skill` holds the slot name, `resolveDispatchIdentity` maps to worker via `slot_dispatches`; pending path keys `skill_dispatches` by normalized handoff path, matching `bindDispatchAgent`'s window key.
- Fixture shape, generator output (3 handoffs × 1 item), font-delivery gate (`check-font-delivery.ts` in variant-assembler Step), blueprint 3-phase splits, domain-routing 4 stages, mini-blueprint optional `route`: all verified.

## Docs check

`docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` name no deleted paths and make no claims contradicted by the diff. `parallel.md`/`handoff-schema.md` references remain accurate. No documented-behavior defects beyond F1/N1.

---

## Re-check after check.fix r1 (slot A)

Repair head: `4055f5c1d` (diff from reviewed head `f64e29c70da1be15c380ee111b319632c036e618`, 5 files, +11/-6).

### Earlier findings

- **F1 — resolved.** Turn 1 is now mode-aware (`batch.reads.repair` when the unit carries `repair`, else `batch.reads.create`); `path` is read only for repair units; the `spec_path` ban is scoped to create units and repair units read their revised `spec_path`; Turn 2 restored the repair sentence verbatim. Repair-item handoff render still injects no `## Unit brief` (correct per D1) and the worker instructions now match `reads.repair` + `check-batch-reads` semantics.
- **N1 — resolved.** Checklist line restored, reworded to staged `asset_paths` (the new manifest field) while keeping the prominence/portrait/proof checks.
- **N2 — resolved.** Leading-slash inject paths that don't exist on the filesystem now resolve under repo root. Residual nuance (non-blocking): a leading-slash `/.spec/...` inject path bypasses `TAMDOMA_TEST_SPEC_ROOT` and resolves to the real repo `.spec`; no producer writes leading-slash `spec_path` today.
- **N3 — resolved.** The never-read rule now carves out "the on-demand reads above".

### New defects introduced by the repair

None. The `existsSync` branch in `inject-context.ts` is narrow: it only redirects leading-slash paths that fail filesystem-absolute resolution, preserving prior behavior for all other inputs. The manifest.yaml comment and AREA.md line are accurate doc updates.

### Verification evidence (re-check)

- `bun run hooks:selftest`: 1593 pass, 0 fail. `bun run hooks:parity`: 17/17. `bun run contracts:verify`: `contracts: ok`.
- Re-rendered all 3 fixture slot handoffs: own marker only, zero sibling markers, exit 0. Repair-item handoff renders with zero `## Unit brief` sections as designed.

### Verdict: ready

---

## Merge evidence (slot A)

- Rebase: `origin/main` `dbde15c49` — clean, no conflicts. Prior reviewed head `f64e29c` + repair `4055f5c` rebased to `f20ae84ca` + `e82caed8a`. Upstream `effort-dispatch-guard` touched `hook-state-tracking.ts`/`pretool-skill.ts`/`posttool-skill.ts`; verified `claimSlotDispatch`, `resolveDispatchIdentity`, `resolveDispatchByAgent`, `resolveDispatchByWindowKey`, `bindDispatchAgent` unchanged in contract (bind now also records `skill`/`expected_pin`, compatible).
- Checks post-rebase (AKROGON_BASE=dbde15c49): `hooks:parity` 17/17 pass; `contracts:verify` ok (pre-existing warnings); `hooks:selftest` 1726 pass 0 fail; `hooks:verify` pass (checksums clean, coverage scan PASS, mojibake PASS).
