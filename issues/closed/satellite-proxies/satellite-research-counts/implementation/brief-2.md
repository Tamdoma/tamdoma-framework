# Worker brief 2 — satellite-research-counts U2: optional --min-providers + docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-research-counts-u2` (detached HEAD `937902c7df`). Commit your chunk there.

## 1. Goal

Remove the sourceless default of 12 provider minimums (plan D7; brief criterion 2; design V10 P17): provider discovery only halts `PROVIDER_SEARCH_INSUFFICIENT` when `--min-providers` was explicitly passed and the count falls short. Docs stop advertising a default.

## 2. Acceptance criteria

- `build-providers.ts --min-providers` absent → the per-city `found < minProviders` halt never runs; build exits 0 on `observations-under-min.json`.
- `--min-providers N` present → validation (`positive integer`) and the halt behave exactly as today.
- `BuildOptions.minProviders` and `CliArgs.minProviders` become `number | undefined` (`minProviders?: number`); `buildProviders` skips the check when undefined. Passing explicit numbers (existing tests) keeps working.
- Docs: `SKILL.md` (:119 "(default 12)", :159, plus :163 wording if needed), `kit/quickref.md` (:10 "default 12", :66 table), `subroutines/finalize/build-providers-file.md` (:23 "(script default is 12)") — all corrected to "optional, no default; when provided the build halts below it". `search-providers.md` unchanged if already accurate (verify: it reads "at least `min_providers`" — fine).
- CLI usage string (:562) unchanged or clarified; `runCheck` path passes `args.minProviders` through unchanged.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `BuildOptions` (:96), `found < opts.minProviders` halt (:420-424), `parseArgs` default `?? 12` (:478-479), `CliArgs` (:452), `main`/`runCheck` passthrough (:533, :573).
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — committed cases: `under-min_providers` with explicit flag halts; `no --min-providers flag builds an under-count geography` passes.
- `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/finalize/build-providers-file.md`, `subroutines/discovery/search-providers.md` — doc sites.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- `build-providers.ts`: `BuildOptions.minProviders?: number`; `CliArgs.minProviders?: number`; in `parseArgs` replace the `?? 12` default with `undefined` when the flag is absent, validating only when present; guard the halt with `opts.minProviders !== undefined && found < opts.minProviders`. Call sites at :533 and :573 pass the value through unchanged.
- Doc edits per section 2. Keep wording tight; the handoff input `min_providers` stays optional and pass-through.
- Owned paths: `scripts/build-providers.ts`, `SKILL.md`, `kit/quickref.md`, `subroutines/finalize/build-providers-file.md` (+ verify-only `search-providers.md`). Shared test resource: none. Prerequisite: none.

## 5. Do-not, reasons and exceptions

- Do not edit `*.test.ts` — locked; wrong/red planned test → mismatch. Exception: revised brief from A.
- Do not remove the halt itself — the flag path must still halt (locked criterion half).
- Do not touch any other script, schema or doc — sibling units own them.
- Return a mismatch with evidence instead of changing scope; exception: revised brief from A.

## 6. Ordered steps

1. Edit `build-providers.ts` (optional field, parse, guarded halt).
2. Run targeted test below; both cases green.
3. Edit the three docs.
4. Commit on the detached HEAD: `feat: make --min-providers optional with no default`. Advisory: ~4 files, under 16 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, first).
- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` — 72 pass including the two min-providers cases.
- Keep output via `akrogon run-check --name u2-<x> -- <cmd>` and cite `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Suite green; docs carry no "(default 12)". Commit ID returned with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
