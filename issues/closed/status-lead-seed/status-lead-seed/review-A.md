# Review A: status-lead-seed (initial, blind)

Base: `db45017f0a` — Reviewed head: `1af7c97c24`

## Verification evidence

- `git diff db45017f0a..HEAD` read whole: 7 files — seed deleted (45 lines), two one-sentence doc edits, LESSONS.md line removal, history `Applied` append, test repoint, new scan file (97 lines).
- `akrogon verify` green receipt on `1af7c97c24` exists (`check-cheap-1796212530998-1138512.log`, exit 0); the three scan cases and `builder constants` pass inside it — confirmed by reading the kept log.
- Grep run verbatim on the head worktree: `grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings` → **6 hits, all inside `thank-you-seed-removal.test.ts`** (header comment line 4, seedPath line 52, message line 53, needle line 59, message line 63, plus phrase literals `thank-you seed` / `thank-you lead seed` / `thank-you page seed` at lines 2 and 72). Nothing else under `.claude/`.
- `gtm.md` placement claim verified: `generate-status-pages.mjs` inlines `kit/status-lead.js` into the head slot, and `status-lead.js`'s own header says it runs after the GTM snippet before DOM Ready. `ga4-direct.md` claim verified: `generate_lead` emission lives only in `kit/status-lead.js` (`gtag('event', 'generate_lead', lead)` line 37); the doc itself holds no emission literal. Both edited sentences are true.
- Lesson retirement legitimacy: repo-wide grep for `script[src*=` outside recordings finds the pattern only in `consent-lifecycle` fixture inputs (`loader-mention-pass`, `operation-mentions-pass` — static scanner inputs for `verify-consent-lifecycle.js`, never copied into sites) and in `extracted-gtm.spec.ts` line 73, a legitimate assertion that the GTM loader tag exists exactly once. The transport-branching-on-sniff mechanism existed only in the deleted seed; no copyable source of it remains. Retire exit (removal) is genuine.
- Deliberate break evidence for criterion 1 read in `check-open-event-items-break-1796212464236-1105488.log`: the real `builder constants` test red when pointed at a scratch copy with the renamed literal, green after revert. Direct demonstration as the brief names it.
- Test-Change trailers present on `20fdb8c974` for both test files with correct citations.

## Findings

### Fix F1 — scanner test file itself violates criterion 2's named observable

Criterion 2 states: "A grep of `.claude/` for `kit/thank-you.astro`, excluding `**/recordings/**`, finds nothing" and the observable result is "no file under `.claude/` names `kit/thank-you.astro`". On the reviewed head the grep finds exactly one file: `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` (6 hits listed above). The file also literally contains all three seed phrases the criterion says the surfaces must not say — though only in its own scan arrays, not in the three named surfaces, so that clause is met.

- **Source:** the criterion's own named outcome — blocks by citation, no realistic source needed.
- **Consequence today:** the brief's proof command cannot run verbatim: it returns hits and must be hedged with a hand-written exception for the enforcement file, so the named observable "grep finds nothing" is never true on the tree the leaf ships. Any future reader running the brief's proof as written sees red.
- **Criterion hit:** done-criterion 2.
- **Tension recorded for the repair seat:** the literals exist because the scan tests enforce criteria 2–3, and no clean resolution exists — obfuscating the needle by string concatenation is worse code, deleting the scan file loses the regression guard (though the brief's own proofs — the repointed green test, the deliberate break, the report grep — are satisfied without it), and no test suite exists outside `.claude/` to relocate it to. The plan documented the self-exception deliberately (D5), but the criterion's text admits no exception.

### Nit N1 — plan's "repo-wide" verification grep covered only `kit/`

`plan.md` Verification at planning claims "Repo-wide sniff check" but the command shown greps only `.claude/skills/dev-build-astro/kit/`. The broader pattern does exist elsewhere in the repo (consent-lifecycle fixture inputs, see verification above), which the plan's every-reachable-path reasoning does not mention. Deferred because the conclusion is unchanged — fixtures are scanner inputs, not propagation paths — and no criterion depends on the narrower grep. Evidence that would promote it: a copyable (non-fixture) source of the transport-sniff branching surviving the deletion. None found in review.

## Verdict

`fix` — one Fix (F1), one Nit (N1).
