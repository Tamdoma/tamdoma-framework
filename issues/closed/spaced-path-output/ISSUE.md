# Issue: spaced-path-output

- [handoff-path-lines](handoff-path-lines/brief.md): batch-lane prints each handoff path alone on its line and every reader takes the whole line, so prepare-rendered-review prints full paths from a spaced checkout.
- [ignored-path-reader](ignored-path-reader/brief.md): the checkout guards read ignored paths through one NUL porcelain parser, so ignored files with spaces in their names no longer break hooks:verify.
