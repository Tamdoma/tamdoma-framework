# Version-entry matching by string suffix shadows the true version

## Case

docs-connector-contract's search-selection jq picked the first result whose `versions[]` entry satisfied `. == $req or endswith($req)` against the raw entry string. An entry like `astro_16.3.1` satisfies `endswith("6.3.1")`, so a result carrying only `16.3.1` would be selected over a later result holding a true `6.3.1`.

## Evidence

Review A N1 and review B N2: the suffix clause lives in the SELECTED jq in `connectors/context7.md`; within-result matching uses `extract_ver` numeric-tuple equality and is exact, so the shadowing only affects which result is picked. Rated a Nit because no current caller passes a non-latest version and the report recorded the limitation.

## Learning

Match version entries by their extracted numeric tuple (`extract_ver`/`sort -V` semantics), never by string suffix on the raw entry — prefixed entries (`name_X.Y.Z`) make `endswith` a false positive for any shorter requested version.

Applied 2026-12-01 by commit a5d055955c: script-side version selection with endswith was removed; .claude/skills/_shared/subroutines/connectors/context7.md:230 requires exact equality
