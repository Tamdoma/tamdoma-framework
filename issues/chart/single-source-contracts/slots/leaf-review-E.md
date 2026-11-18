# Leaf review: single-source-contracts drafts, slot E

Reviewed as implementer against the forks' `## Taken`, final-shape P1-P11 with corrections K1-K9, at head `7923277b28` (working head `9797fd04e6`; the two intervening chore commits touch none of these leaves' files except unrelated SKILL.md text). Disagreements only.

## fidelity-role-source

- F1 (design.md:19): the new test has no wired home inside Owned. Owned lists the two source files "and the leaf's new test (the plan picks its home beside the dev-build-astro script tests and the package script that runs it)", but `package.json` is not owned, and dev-build-astro script tests are wired per file there (e.g. `test:sb-composition-page-map` names its one test file). A test dropped beside them without a `package.json` edit runs in no suite. The only glob home is `.claude/hooks/tests` (`hooks:selftest` runs `bun test ... ./.claude/hooks/tests`). Rewrite the Owned line: name `package.json` (one script entry) as owned, or fix the test home to `.claude/hooks/tests`.

## env-example-sources

- E1 (brief.md:17, done-criterion 2): the criterion claims "the message names `.env.example`", but its proof cannot show that. Binding P1 removes the only assertions on the hint sentence (`emdash-profile.test.ts:460`, `:557` today assert the template path in the message; What item 1 deletes exactly those assertions). After that, `test:cf-workers-deploy` passes whatever the hint says. Rewrite: either drop "and the message names `.env.example`" from the criterion (the binding chose not to assert the sentence), or change the proof to the leaf report showing `EMDASH_ENV_DOC_HINT`'s new value and one printed halt message, read by the reviewing seat.
- E2 (design.md:24): "(the verifier's repo-root argument or a scratch tree)" offers machinery that does not exist. `verify-secret-env-index.ts:192` reads only `--self-test` from argv; `:196` takes the root from `process.cwd()`. The fork observation already records the real constraint ("the verifier takes its repo root from cwd, so the broken-row run needs a scratch tree"). Rewrite: strike the repo-root-argument option; the plan runs the broken case in a copied tree or by perturbing the row in the leaf worktree and restoring it before commit.

## resolver-synopsis

No objection.

## skill-template-patterns

- S1 (brief.md:15, done-criterion 1): the proof grep cannot return nothing after this leaf's own edits. At head, `grep -nE "/\.spec/\[workspace\]/context|_batch-assignments\.yaml|subroutine_path|deliverable_path"` over the four files also hits `meta-create-skill/kit/partitioned-skill-template.md:102`, the example catalog row whose key-outputs cell is `_batch-assignments.yaml`. That row is not a `unit_execution` pattern and not removed-field teaching; editing it belongs to `catalog-columns` (which removes that column), so the criterion as written either fails on a correct implementation or pulls the other leaf's edit into this one, against the independent split. Rewrite the proof grep to the pattern keys the criterion is about: `(spec_path|manifest_path|batch_assignments)_pattern|subroutine_path|deliverable_path`. That returns exactly the block lines and the four `deliverable_path` lines at head, and nothing after the leaf's edits, in either merge order.

## satellite-command-set

No objection.

## dead-variant-conditions

- V1 (brief.md:15, done-criterion 1): the proof grep is unscoped in a way that misleads. "Grep for `subroutines:` and `target:` under `variants`" has no plain-grep form; run literally over the four files, `subroutines:` still hits after a correct deletion: `write-content/SKILL.md` has 7 hits and `dev-build-astro/SKILL.md` 8, one more than their dead variants in each case, the extra being live `context_loading.targets.subroutines` — the same live structure K4 had to protect in the templates leaf. Rewrite the proof to a scoped command, e.g. `grep -A1 -E "^\s+- when:"` over the four files returning no `subroutines:` or `target:` line, so the report cannot be read as requiring the live maps' deletion.
- V2 (brief.md:16, done-criterion 2): criterion and proof disagree. The criterion states "Static producer-consumer binding proofs for the four skills are unchanged"; the proof passes when the records are "equal or names each difference with the reason", so the criterion as stated cannot fail. Binding P8 asks for record-and-name, not guaranteed equality, and deleting 23 variants is expected to remove their undetermined branches (`validate-producer-consumer-bindings.ts` treats each variant as one, per design.md:18), so differences are the normal outcome. Rewrite the criterion to the binding: every class or finding difference between base and head is a removed dead-variant branch, each named in the leaf report, and no finding changes for any other reason.

## catalog-columns

- C1 (brief.md:15, done-criterion 1): the proof grep as written can never return nothing inside this leaf's owned files. `grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude` at head matches 204 files: 53 `.md` and 1 `.yaml` (all inside the owned SKILL.md and producer set — verified: no `.md`/`.yaml` hit outside it) plus **150 `.jsonl` recorded transcripts** under `.claude/hooks/tests/fixtures/**/recordings/`. Those transcripts quote catalog text from recorded sessions; they are replay fixtures, not catalog surfaces, and editing them is outside Owned and breaks their recorded form. The fork observation's grep avoided this by including only `*.md *.yaml *.ts *.js *.json`. Rewrite the proof grep with those includes (or exclude `hooks/tests/fixtures`), keeping the criterion text as is.
