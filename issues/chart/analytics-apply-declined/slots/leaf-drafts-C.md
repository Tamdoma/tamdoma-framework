# Leaf drafts review, slot C (analytics-apply-declined)

Repo read at main d8815709c (drafts' stated base), 2026-10-17. Draft paths relative to the scratchpad `aad-leaves/` folder. One disagreement; the other two leaves reviewed below it.

## analytics-apply-run / execute-entry

D1. Criterion 3's "before any call to a Google API host" is not guaranteed by anything in the draft, because the receiving procedure's internal step order is never stated.
- Draft: `execute-entry/brief.md` criterion 3 ("stops with a named mismatch error before any call to a Google API host, with the three `GOOGLE_OAUTH_*` variables set to placeholder values") and design Leaf architecture ("It then runs `api/resolve-target`, `api/workspace-resolver` and `apply/execute-api-sequence` in that order" is said of the apply branch, with the compare described only as what the procedure does with the artifact and desired state).
- Evidence: with placeholder OAuth values present, everything downstream of a wrong order reaches for Google early and for a different reason: `api/resolve-target`'s existing branch derives canonical paths from the public IDs and halts `TARGET_NOT_FOUND` (`.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md:67,182`), and the apply sequence's own flow performs token and workspace API operations as its first acts (`subroutines/apply/execute-api-sequence.md`, Phase 5 body in `SKILL.md:361-375`). If the procedure resolves the target or touches credentials before comparing, criterion 3's session either calls `oauth2.googleapis.com` with a placeholder secret (failing the no-Google-call assertion) or stops at resolve-target with a target error that masks the mismatch error the criterion exists to prove.
- Change: state the order in the brief's What, not only in the plan: the receiving procedure's first step loads the branch artifact and `gtm-desired-state.json` and compares them (the mismatch halt), before `resolve-target`, before any credential or token step, and before `workspace-resolver`. Criterion 3 then tests a stated order instead of the agent's improvisation of it.

## analytics-apply-run / preflight-inputs

No disagreements. I checked in particular: the validator refuses a missing election on the preflight route alone because the election is declared on `check-credentials` (the route's only entry), not at skill level, so plan-route handoffs are untouched; the two live cases are the pattern of `run-apply-change-proof.ts` (real session, plain-code verdict, transcript scanned for `AskUserQuestion`, which the current Step 4 doc still instructs at `check-credentials.md:224-232`); and criterion 2's "writes no business file" is reachable because check-credentials' only write today is the branch artifact under `deliverable_dir`.

## gate-path-binding / declared-type-binding

No disagreements. The two points I went in expecting to fight are already handled in the draft text: `dist_root` keeps `resolveGateDistRoot` untouched, and suffixed placeholders resolve after substitution (`declared-type-binding/brief.md` What, criterion 2), which is the order the current binder's whole-template replacement (`skill-completion.ts:1053-1072` at 3bbc65b06) requires.
