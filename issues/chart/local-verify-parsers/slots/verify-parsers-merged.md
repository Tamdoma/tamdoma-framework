# Merged notes: verify-parsers (A + B)

Sources: A's research in the fork, [verify-parsers-B.md](verify-parsers-B.md). Tags show which slot holds each point. Inspected main 4d6c1ff7f, 2026-10-27.

## Q1 (#419) schema gate base

- 1a (A): the gate resolves `--base`, then `AKROGON_BASE`, then the current branch's upstream (`@{upstream}`), recording `base_input: @{upstream}` with the resolved SHA in evidence; with none of the three it keeps the UsageError. Reason: upstream is an explicit git setting, not local main, and a stale (unfetched) upstream only widens the compared range, so it errs to red, never to green. Lifecycle and merge runs keep their supplied base because env wins. Cost: narrows the 2026-10-10 lock's "with neither, it fails" for checkouts that track a branch; the missing-base fixture moves to a no-upstream repo.
- 1b (B): no code change; root runs supply `AKROGON_BASE=<ref>` or `--base`. Reason: the lock already decided this, and no authorized baseline makes a no-input green meaningful. Cost: #419's expectation stays unmet and cheap stays red on a bare root run.
- 1c (B, as an option A could propose): a declared standalone caller passes `--base origin/main`. Cost: a script flag overrides `AKROGON_BASE` (flag wins), so worktree runs would lose their supplied base.
- Rejected (A,B): local main (lock), `HEAD`, skipping or catching the UsageError (green without checking), moving the gate out of cheap (lock 1a; B withdrew its map pick).
- Evidence: operator lock cheap-checks.md 2a (A,B); `resolveBase` and `schema-gate.fixtures.ts` missing-base case (A,B); bare run exits 1, `--base origin/main` exits 0 with base, SHA, HEAD and merge base recorded (B measured); root branch tracks `origin/main`, 0 ahead (A).
- Pitfalls: an applied stack comparing against its own advanced main, removed by env/flag precedence over upstream (A,B); disguising a policy change as lock compliance, removed by recording this as a narrowing of the lock in Taken (B; A agrees).

## Q2 (#420) spam detection lists

- 2a (B; A adopts): extract the `text` fence inside the `## Detection list` section with installed `markdown-it` (already used by write-satellite-content and the renderer); keep comma phrase and token semantics; a missing or empty list raises `RebuildRefusal("KIT_RESOLUTION_MISS", <file>)` instead of `""`. Reason: removes the hand regex and its silent empty result. Cost: a small token walk.
- 2b (A, initial): `\r?\n` in the regex plus the refusal. Rejected (B; A agrees): keeps a second Markdown parser.
- Rejected (A,B): renormalizing the tree only (one checkout); YAML sidecars (kit contract change).
- Evidence: regex reads 5/7/5 phrases on LF, 0/0/0 on CRLF; markdown-it fence tokens read 5/7/5 on both (B measured); 1764 `i/lf w/crlf` files here and `test:backlink-toxicity-spam-kits` exits 1 (A reproduced).
- Pitfalls: picking a `text` fence from another section, removed by scoping to the section up to its next peer heading (B); proving only the parser, removed by the four named backlink checks passing on a CRLF kit copy (A,B).

## Q3 (#425) staged-run fixtures

- 3a (B; A adopts): the three fixtures launch the real runner as argv, `spawnSync('bun', [stageRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'])`, deleting the synthetic `verify` script strings. Reason: no path ever becomes shell source. Cost: the fixtures stop exercising their synthetic alias; the production alias keeps its own assertion.
- 3b (A, initial): shell-quote the interpolated path. Rejected (B; A agrees): keeps the shell boundary and escaping rules.
- Evidence: runner launches stages with argv; a symlinked runner under a spaced directory reproduces module-not-found, and argv launch there gives exit 1 core skipped, 7 red core, 0 green (B measured).
- Pitfalls: a space only in cwd does not exercise the defect, removed by putting the runner path itself under a spaced directory in the proof (B).

## Q4 (#428) prose sentences

- 4a (B; A adopts): `rawPageSentences` takes prose blocks from installed `markdown-it` tokens (paragraphs and list items without markers, link labels kept, URL targets, footer, code and headings dropped, inline emphasis text kept), then splits each block with installed `sentence-splitter`. Deletes the punctuation split and most strip regexes. Reason: the same parser the renderer uses decides what is prose; decimals and bare domains stay inside their sentence. Cost: token traversal code.
- 4b (A, initial): reuse humanizer `splitParagraphs`. Rejected (B; A agrees): splits raw Markdown, so emphasis can merge two sentences, it treats a whole list item as one sentence, and it brings skip-marker and table policy.
- Rejected (A,B): more regex exceptions; a minimum word count (hides real short repeats like "Write the answers down."); comparing about pages only (drops the all-page floor).
- Evidence: A's probe and B's probe both show no `1.`, `4.`, `skinspirit.` or `com).` fragment; B's probe separates sentences after emphasis and keeps `Dr. Smith`; markdown-it 15.0.2, sentence-splitter 4.4.1.
- Pitfalls: different link targets on identical prose, removed by keeping labels and dropping targets (B); fragment-only tests, removed by a criterion over full cross-site findings with the reported list, decimal and domain lines plus one real short repeat still flagged (A,B).

## Q5 (#438) manifest status binding

- 5a (B): sync walks the parsed YAML (source-aware `yaml` package, new direct dependency) over the root `units` sequence only, and patches each direct unit's `status` scalar and the root `updated` scalar by source range; counts come from the same direct units. Reason: binds by node path, not by the last `- unit_id:` seen; unrelated text stays byte-identical. Cost: one dependency.
- 5b (A): keep the line walker but open a record only at the indent of the `units:` sequence items. Reason: three-line fix, no dependency. Cost: still infers structure from indentation (B rejects as a guess).
- 5c (B, rejected): js-yaml load plus dump rewrites formatting outside sync's mutation contract.
- Rejected (A,B): deleting manifest statuses or sync (producer and reader contracts, recorded transcripts).
- Evidence: no TypeScript decision reads manifest unit status; `unitStatus` is the authority (A,B); B measured a nested member manifest where the parent stays `complete` with no outcome record, the member's own status is rewritten, and counts cover the wrong rows.
- Pitfalls: parse errors on external YAML, removed by refusing before any write (B); scoped `--units` and stale outcomes, removed by keeping `unitStatus` and selection as is (A,B).

## Points where slots differ

- Q1: A 1a upstream as third base source; B 1b no change under the lock.
- Q5: A 5b indent rule; B 5a structural parse with `yaml`.
