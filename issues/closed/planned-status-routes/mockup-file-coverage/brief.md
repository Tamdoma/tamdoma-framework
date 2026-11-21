# Brief: mockup-file-coverage

## What

Port #752 item 2 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit 61909e327: `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` `checkComponentCoverage` reads a single HTML file when `--mockup-path` is a file and walks the folder otherwise. `component-map.js` already accepts both.

Observable outcome: `verify-astro-architecture.js <project> --mockup-path <file.html>` runs check 7.

## Why

#752: `subroutines/phases/pre-page-gate.md` passes a valid HTML file path, and main's `walkFiles(mockupPath, '.html')` threw `ENOTDIR` on it (B reproduced on the recorded fidelity project). Passing the folder instead would measure a different input (slots/contracts-rebuttal-B.md F3).

## Done-criteria

1. #752 Done when, clause 3 ("`verify-astro-architecture.js <project> --mockup-path <file.html>` runs check 7"): with a file path the check counts that file's sections only; with a folder path it walks the folder as before. Proof: `npm run -s test:sb-arch-source-checks`.
