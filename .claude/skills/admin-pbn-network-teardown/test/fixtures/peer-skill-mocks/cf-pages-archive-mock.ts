#!/usr/bin/env bun

// Fixture peer contract: .claude/skills/dev-cf-pages-deploy/SKILL.md archive-project target 1.0.0

interface CfPagesArchiveHandoff {
  readonly inputs: {
    readonly mode: "archive-project";
    readonly site_id: string;
    readonly project_name: string;
    readonly simulate_stage2_failure: boolean;
    readonly simulate_archive_partial_failure: boolean;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

const handoffPath = process.argv[2];
if (handoffPath === undefined) throw new Error("handoff path required");
const handoff = JSON.parse(await Bun.file(handoffPath).text()) as CfPagesArchiveHandoff;
if (handoff.inputs.mode !== "archive-project") throw new Error("invalid archive mock mode");

const failedUnbind = {
  operation: "unbind_custom_domain",
  status: "failed",
  manual_followup: {
    required: true,
    instructions: "Retry unbind in Cloudflare Pages.",
    residual_risk: "Domain may still resolve to archived project.",
  },
  operator_acceptance: null,
};
const acceptedUnsupported = {
  operation: "suspend_deploy_hooks",
  status: "not_supported_by_api",
  manual_followup: {
    required: true,
    instructions: "Confirm deploy hooks are disabled in dashboard.",
    residual_risk: "Future deploy could be triggered manually.",
  },
  operator_acceptance: {
    accepted: true,
    accepted_at: "2026-05-09T12:00:00.000Z",
    accepted_by: "fixture-operator",
  },
};
const succeeded = (operation: string): object => ({
  operation,
  status: "succeeded",
  manual_followup: null,
  operator_acceptance: null,
});
const operations = handoff.inputs.simulate_stage2_failure
  ? [failedUnbind, succeeded("suspend_deploy_hooks"), succeeded("rename_project")]
  : handoff.inputs.simulate_archive_partial_failure
    ? [failedUnbind, acceptedUnsupported, succeeded("rename_project")]
    : [succeeded("unbind_custom_domain"), succeeded("suspend_deploy_hooks"), succeeded("rename_project")];

await Bun.write(handoff.outputs.log_path, `${JSON.stringify({
  site_id: handoff.inputs.site_id,
  hosting_platform: "cloudflare_pages",
  project_name: handoff.inputs.project_name,
  worker_name: null,
  operations,
}, null, 2)}\n`);
