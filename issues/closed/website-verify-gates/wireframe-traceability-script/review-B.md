# Review B: wireframe-traceability-script

Base: `33223fd34` (AKROGON_BASE). Reviewed head: `dabb2e90c`.

## Verification evidence

- `bun run test:section-traceability` → 11/11 scenarios PASS (run by workers; spot-verified output in transcript).
- `bun run skills:typecheck` → exit 0 (both new/changed scripts now in the file list).
- `AKROGON_BASE=33223fd… bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` → 1507 pass, 0 fail.
- Diff inspection: gate logic moved verbatim to `verify-section-traceability.ts` with `units[]` reads and exit 2 on missing `units`/flags/IO; fixtures script is a pure feeder spawning the real CLI with `--json`; fixture manifests converted to `units:`; `fixture-multi-stem` covers two-row pass + unbacked fail; docs updated per plan D4-D6.

## Findings

### Fix

- **F1 — `kit/quickref.md:24` still asserts the dead rule.** It states "**Rule:** One wireframe per template type. Wireframes are reused across all pages of the same type." The leaf's own contract change (done-criterion 2, plan D4) makes a template type expandable to multiple stems — SERVICE-AREA now emits county + city wireframes. `quickref.md` is the kit's quick reference pointing at `contracts.md` for mapping; a worker following it would emit one SERVICE-AREA wireframe, recreating the exact defect the seed report described. Same defect class as the sibling-doc lesson: correcting the claim in `contracts.md`/`process-wireframing.md` while the same kit states the opposite rule leaves the false claim live. Fix: reword the rule to one wireframe per manifest row/emitted stem (or defer to `manifest.yaml` authority), matching `process-wireframing.md:81`.

### Nits

- **N1 — `assert_hook_parse` broadened silently.** The feeder now parses every `wireframes/*.md` in a scenario root instead of only manifest-derived stems. Strictly broader validation, no fixture breaks, and needed for multi-stem — but it is a semantic change not called out in the plan. Acceptable as landed.
- **N2 — `wireframe-merge.md:49` says "no template types are `pending` or `in_progress`."** With multi-stem rows the check is per manifest row; the sentence still reads correctly since each row carries a `template_type`, so wording only. Not worth a repair round alone.

## Verdict

`fix` — F1 is a live contract contradiction inside the leaf's owned kit surface.
