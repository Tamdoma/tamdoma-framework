# Framework developer checks

This folder is not shipped in a release. In a framework checkout, run the
full hook verification with `bun run hooks:verify`. The release
`package.json` does not carry that script, so client projects never inherit
the framework's own test lanes.
