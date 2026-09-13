# Review A: wireframe-traceability-script

Base: `33223fd343b1b84dd0aaa1eee07ab6f09d121a3b`
Reviewed head: `dabb2e90c` (`wireframe-traceability-script: extract section traceability gate, multi-stem manifest rows`)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run test:section-traceability` → 11/11 scenarios PASS (single-stem pass, multi-stem pass, multi-stem unbacked-section fail, plus all converted fixtures).
- `bun run skills:typecheck` → exit 0; both new/rewritten scripts now in the file list.
- `bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `bun run hooks:selftest` → 1507 pass, 0 fail.
- Direct gate invocation on `fixture-pass` → exit 0 `[PASS]`; on `fixture-multi-stem/unbacked-section` → exit 1 `[FAIL] UNBACKED_SECTION`; missing flag and unreadable manifest → exit 2 with usage.
- Gate logic in `verify-section-traceability.ts` is verbatim from the old fixtures script (sidecar existence, bidirectional ID parity, closed `source_tier` enum, `source_name` resolution, consensus waiver check), now iterating `manifest.units[]` rows with `status === 'complete'`; `units` absent/non-array → exit 2 naming the field. No `templates:` fallback.
- Fixtures script contains no gate logic: discovery, `expected.json` contract, `assertHookParse` (now over every `wireframes/*.md`), `spawnSync(process.execPath, [gate, …, '--json'])` per scenario.
- All 9 fixture manifests converted to `units:` rows carrying `unit_id`, `unit_type: template-type`, `path`, `template_type`, `wireframe_stem`, `status` — matching the shape `manifest-enforcement.ts` and `make-batch-handoffs.sh` consume.
- `contracts.md` documents multi-row expansion, names `manifest.yaml` authoritative, marks SERVICE-AREA/SERVICE-AREA-COMBO expandable. `finalize/section-traceability.md` delegates to the script; frontmatter inputs map cleanly to the four flags. `process-wireframing.md`, `compute-template-batches.md`, `wireframe-merge.md` reworded per-row/per-stem.
- No AREA.md files in the diff; `docs/reference-index.md` is area-level and unaffected.

## Findings

### Nits

- **N1 — `kit/quickref.md:24` stale rule.** Still states "One wireframe per template type," contradicting the new multi-stem contract (expandable template types map to multiple stems via multiple `units[]` rows). `process-wireframing.md` was updated; quickref was outside the plan's named surfaces but now disagrees with `contracts.md`. Reason: doc inconsistency, not a code defect; the authoritative contract file is correct.

## Verdict

`nits` — all acceptance criteria met, all blocking checks green, one stale doc line outside the plan's change list.

---

## Re-check after check.fix (round 1)

Reviewed head: `72436846b` (`repair review findings`), diffed against prior reviewed head `dabb2e90c`.

Repair diff is doc-only, two files:

- `kit/quickref.md`: N1 resolved — rule now reads "One wireframe per manifest row (one per emitted stem)" and names `manifest.yaml` authoritative; section-lists line reworded "per template type" → "per wireframe", consistent with the multi-stem contract.
- `finalize/wireframe-merge.md`: "no template types are `pending` or `in_progress`" → "no manifest rows" — correct, status lives on `units[]` rows.

No code changed, so blocking checks were not rerun (prior run: all green). No defects introduced by the repair. Earlier finding N1 confirmed resolved.

### Re-check verdict

`ready`

---

## Merge evidence

- Rebased `dabb2e90c`+`72436846b` onto `origin/main` `734a4ae5b` cleanly → `d5cf01e55`, `6d11aaf87`.
- Post-rebase checks (AKROGON_BASE=734a4ae5b): `hooks:parity` 36/36, `contracts:verify` ok, `test:section-traceability` 11/11, `hooks:selftest` 1507/1507 — all exit 0.
- Pushed `6d11aaf87` → `origin/main` fast-forward (`734a4ae5b..6d11aaf87`); ancestry confirmed.
- `akrogon phase merged` → `issue complete website-verify-gates`.
- Broadcast: delivered to `DISCORD_WEBHOOK_URL_2`; `DISCORD_WEBHOOK_URL_1` missing from `~/.config/akrogon/env` (only `DISCORD_WEBHOOK_URL` and `_2` exist) — target unresolvable, merge unaffected.
