#!/usr/bin/env bun

// Fixture peer contract: .claude/skills/dev-cf-domain-purchase/SKILL.md target 1.0.0

type RetirementMode = "let_expire" | "retain" | "transfer_out_pending";

interface DomainRetirementHandoff {
  readonly inputs: {
    readonly mode: "retire-domain";
    readonly site_id: string;
    readonly purchase_log_path: string;
    readonly retirement_mode: RetirementMode;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

interface PurchaseLog {
  readonly purchase_id: string;
  readonly site_id: string;
  readonly domain: string;
  readonly auto_renew_returned?: boolean;
}

const handoffPath = process.argv[2];
if (handoffPath === undefined) throw new Error("handoff path required");
const handoff = JSON.parse(await Bun.file(handoffPath).text()) as DomainRetirementHandoff;
if (handoff.inputs.mode !== "retire-domain") throw new Error("invalid domain purchaser mock mode");
const purchase = JSON.parse(await Bun.file(handoff.inputs.purchase_log_path).text()) as PurchaseLog;
const autoRenewStatus = purchase.auto_renew_returned === true ? "on" : purchase.auto_renew_returned === false ? "off" : "unknown";
await Bun.write(handoff.outputs.log_path, `${JSON.stringify({
  site_id: handoff.inputs.site_id,
  domain: purchase.domain,
  purchase_id: purchase.purchase_id,
  retirement_mode: handoff.inputs.retirement_mode,
  auto_renew_status: autoRenewStatus,
  warning: autoRenewStatus === "on" && handoff.inputs.retirement_mode === "let_expire"
    ? "auto-renew is on; operator must disable it manually in Cloudflare dashboard"
    : null,
}, null, 2)}\n`);
