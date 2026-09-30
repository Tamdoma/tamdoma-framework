# 2026-09-30: Preserve CLI-owned export files

Case: emdash-deploy-profile review B at 3154a25d3819075ffddd3e4ce7e2506d87125773.

Evidence: Wrangler 4.143.1 d1 export writes SQL to --output and emits progress on stdout. exportToFile then wrote stdout over that file. A real isolated local D1 export contained CREATE TABLE and the seeded row before wrapping. The wrapped output contained console output and no CREATE TABLE. The unit fixture supplied invented SQL on stdout, so it passed while preserving the wrong behavior. The remote CLI path also prints a presigned URL separately from its downloaded SQL file.

Learning: trace which process owns the exported file before wrapping a CLI. If --output already writes the artifact, preserve it and capture or discard logs separately. Verify a file-writing command with a real local run or an executable fixture that writes the artifact and emits distinct console text.

Repair re-check at 15a379736185dfb2ee101521cfce04d2df8516a5: removing the stdout overwrite preserved SQL, but the new existence check used the agent cwd rather than the CLI project cwd. A real executable fixture wrote projectRoot/export.sql successfully while exportToFile reported EMDASH_RESOURCE_CREATE_FAILED for relative export.sql. CLI ownership includes the path's resolution directory. Resolve and check subprocess artifacts from the subprocess cwd, and exercise both relative and absolute output paths.
