# Final-shape check D: library-wiring Correction 1

none. The corrected drafts carry Correction 1 exactly (11 names in `test:audit-satellite-network`, the five stay, three `/tmp` reads, reworded criteria), and every done-criterion is deliverable within `package.json` and `page-measure-runtime.test.ts`.

What I re-checked:

- The premise "these 11 predate the guard" holds. `git log -S'unwiredNewTests'` on `verify-aliases.test.ts` shows it landed 2026-10-28 (09eddff11f). The newest of the 11, `homepage-design.test.ts`, was added 2026-10-23 (e5062198c1).
- The third `/tmp` read exists: the child script of "a throw between runtime mint and browser return cleans both link and runtime dir" builds `before` and `leaked` from `tmpEntries(tmp)` plus `tmpEntries('/tmp')`.
- The break recipes point at the right files: `mintBrowserRuntime` is in `browser-owner/index.mjs` (line 112), called from `launchIsolatedBrowser` in `page-measure.mjs`.
- Criterion 3 is deliverable without a machine-wide read: the real folder is minted under `tmpdir()`, which is the child's TMPDIR, and the link under the fake XDG. Both are the test's own paths.

Not blocking: the design says the 11 date "to 2026-10-29". `git log --diff-filter=A` gives 2026-09-27 to 2026-10-23. The conclusion does not change.
