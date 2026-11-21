# Implementation report: pagespeed-doctor-setup

Serial-solo run (plan has one wave, one unit); A implemented directly, no workers.

## Changed files

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` — S1 runs `bun run integration pagespeed doctor` beside `seo-spider doctor`; S2 reads "If either doctor fails", "Re-run the failing doctor", "until both doctors pass"; S4 names both doctor commands as the ready condition; frontmatter description names both doctors.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — setup command block gains `bun run integration pagespeed doctor`; `phases/whole-skill-setup` subroutines-table row names both doctors.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `### seo-spider-preflight` gains `- Run \`bun run integration pagespeed doctor\``.
- `integrations/tests/seo-spider-subroutines.test.ts` — committed first at `bb11d5699` (planning pass, `Test-Change:` trailer); extends the setup-scope case to read S1 and the blueprint preflight intent.

Not edited: `kit/orchestration.md`, `kit/quickref.md` ("doctor-first" generic, still true); `integrations/pagespeed/` (doctor behaviour excluded by design).

## Refresh

Branch was already on `origin/main` tip `3c82a850ed` (= `AKROGON_BASE`); rebase no-op after the product commit. Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`, head `ffe51a90197d7eeead00a5c77ec314e2d65bf941`.

## Commands and results

- `flock ... bun install --frozen-lockfile --backend=copyfile` — 803 packages (fresh worktree), green.
- Criterion 1 proof, red at planning (pre-edit): `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` — 1 fail as intended (`pagespeed doctor` absent from all three surfaces). `check criterion-tests-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pagespeed-preflight/pagespeed-doctor-setup/implementation/check-criterion-tests-red-1795273921277-2876988.log`
- Criterion 1 proof, green on head: same command — 24 pass, 0 fail, 408 expects. `check criterion-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pagespeed-preflight/pagespeed-doctor-setup/implementation/check-criterion-tests-1795273970735-2888901.log`
- `akrogon verify` on committed head `ffe51a901`: **green** (`verify leaf ffe51a901...: green`).
- Doc-claims check (lesson 2026-09-26): grep `-i doctor` across the three touched files plus kit — every command-level claim now names both doctors; generic "doctor-first"/"required checks" wordings remain true for two doctors.

## Done-criteria

1. S1, `SKILL.md` command block, blueprint preflight intent each hold `bun run integration pagespeed doctor`; removing it from S1 fails the owned case — proven by the criterion-tests log above (red shown at planning on the missing command; the S1-slice assertion isolates S1 removal).
2. S4 names both doctors — implemented ("Do not proceed until both `bun run integration seo-spider doctor` and `bun run integration pagespeed doctor` pass and the target URL is known."); reviewing seat reads the wording, no literal asserted.

## Known limitations

- Doctor is a presence check: a present-but-wrong `PAGESPEED_API_KEY` still surfaces at crawl C3 (design-stated limit, not a defect).
- No paid or live operations; no credentials used; no grants drawn on.

## check.fix — 2026-11-21 (review-B F1)

- Handed to A: F1 (test expectation correction) — the SKILL.md command assertions searched the whole file, so the pagespeed command could pass from a note outside the setup block.
- Repair: narrowed the three command assertions to the fenced block after `SEO Spider setup and crawl commands:`. Deliberate break (command moved to a troubleshooting note, product file edited then restored): red, `check f1-break-red: 1 implementation/check-f1-break-red-1795274237550-3089841.log`. Green on restored head: `check f1-green: 0 implementation/check-f1-green-1795274239128-3091574.log`.
- Commit `f2e11483c` with `Test-Change:` trailer citing review-B F1 and the skill-block log. Refresh: `origin/main` still `3c82a850ed`, rebase no-op; base unchanged, head `f2e11483c`.
- `akrogon verify` on `f2e11483c`: green.
