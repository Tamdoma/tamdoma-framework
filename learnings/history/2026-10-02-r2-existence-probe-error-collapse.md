# R2 existence probes and error classification

Date: 2026-10-02

Case: The emdash-fleet-backup review retained Nit N1. `objectExists` in `.claude/skills/admin-emdash-fleet/scripts/libraries/backup-store.ts` returns false for every `DeployHalt` from a remote GET. `uploadBackupObject` then attempts a PUT, so authorization or transport failures are treated as proof that the key is absent.

Evidence: The reviewed source at `cb677aae23d5fa58be0e70f90cdb254a17389af8` has the catch-all DeployHalt classification. No protected overwrite or incorrect successful result was demonstrated. The configured R2 lock supplies existing-object protection, so this remains a Nit rather than a blocking finding.

Learning: Remote absence is one response class. Preserve authorization and transport errors instead of treating them as absence. At the boundary, classify the actual missing-key response and propagate other failures. Promote this case to a Fix only with the concrete violation or wrong success required by the recorded review.
