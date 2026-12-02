# 2026-09-28: quoted grep evidence must be re-run verbatim

## Case

`remove-legacy-route` implementation report, criterion-3 classification.
The report quoted `grep -rln "dev-anonymize-dom|blueprints/...|legacy-anonymizer" .claude package.json`
as the search command. `grep` without `-E` treats `|` literally, so the
command as quoted could only match a file literally containing that pipe
string — i.e. no output at all — while the report presented a real hit
list.

## Evidence

Verbatim re-run produced zero hits; `grep -rlnE` produced the hit set the
report classified (keep-set files, negative tests, excluded vendored
bundle). The classification was correct; the recorded command was not
reproducible.

## Learning

Reproduce quoted evidence commands verbatim before trusting a hit set.
A silently-empty BRE alternation is indistinguishable from "no hits
found"; a negative-check command that cannot match is worse than no
command.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/967
