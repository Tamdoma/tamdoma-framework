## office-phone-set

- **LR1.** No done-criterion proves Taken 1’s union. An implementation that ignores `--phone` whenever the record exists passes the listed membership cases. Run the checker with office numbers A/B, distinct main number C and outsider D. Require A/B/C to pass and D to fail. With the same record and no scalar, C must fail.
- **LR2.** The action fixture runner ignores the proposed business-directory flag. `test/verify-action-check-fixtures.js` forwards only six named flags and resolves four of them as fixture paths. Include this runner in the leaf’s owned surfaces and pass the new flag as a fixture path. Criterion 2’s “no contact finding” must be “no phone finding”. `checkBinding` checks email independently and the existing `writer-email-mismatch` fixture passes only `--email`.
- **LR3.** The design’s `.claude/workflow/scripts/handoff-resolver.ts` does not exist. `draft` is in `.claude/hooks/infrastructure/handoff-resolver.ts`. The office-record readiness command also contains a placeholder and shell syntax that cannot run. Replace it with the actual invocation. I ran this read-only and got the three listed office phones and `false` for the rooted spelling:

  ```sh
  bun -e 'import { GBP_FILE, factsFileExists, readGbpProfiles } from "./.claude/skills/admin-add-business-records/scripts/business-facts"; const dir = "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/shared/business"; console.log(JSON.stringify({phones: readGbpProfiles(dir).offices.map(o => o.phone), rooted: factsFileExists("/.spec/shared/business/", GBP_FILE)}))'
  ```

## recorded-photo-identity

- **LR4.** Criterion 1 stops its command sequence at `site-media-publisher.ts map` yet claims the derivative was published. The `map` CLI writes the map JSON only. Follow it with `publish` using the same inputs. Compare the bytes at the mapped public URL against `output_hash` for each path kind.
- **LR5.** The design assigns duplicate resolution to `resolveDestinations`, but `collect::push` drops a repeated *identity* before that function runs. A missing-slots CUSTOM repair copies the pool’s no-slash `source_identity`; an ordinary pool pick can use the identical string. The two assignments pin different hashes and revisions. `planMedia` emits only one `entries[identity].source_hash/revision`. Specify one canonical published pool entry for that shared key, validate each assignment against its own path-kind hash, and prove both assignment orders produce the same map.

## template-family-key

No defect.

## binding-form-rule

- **LR6.** Criterion 5 says every live replay reports zero findings. Taken 4 requires preserved **exit verdicts**. `internal-gate-function.test.ts` checks the recorded exit code and output marker for fidelity and composition coverage. It does not count binding findings. Keep the zero-finding assertion for the binding/extraction runs that measure it and require the internal-gate replay’s recorded verdict. Its extracted-entries readiness row also has two observation dates, 2026-11-21 in `date` and 2026-11-20 in `result`. Use the date of A’s matching run.

## built-fragment-targets

- **LR7.** The proposed “outcome is ok” mechanism skips the seed’s main case. `link-resolution.js::hrefTarget` returns `skip` for every leading hash, and `verify-href-gate.js::verifyProject` continues before calling `resolveHref`. Explicitly resolve a non-special fragment-only href against the current built document in href-gate. The design also misidentifies `verify-nav-closure.js` as a consumer of `resolveHref`. It calls `hrefTarget` and `walkChain` directly. Keep its self-test as a regression check for the shared helpers.
- **LR8.** “A text directive is not an id” has no proof and gives two possible results for a mixed fragment. Extend the href-gate self-test with a pure text directive and `#section:~:text=term`. The pure directive needs no id. The mixed link requires `id="section"`; assert both the present and missing cases.
