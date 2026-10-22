#!/usr/bin/env bun
// Site repair for the rendered review (satellite-review plan D10). Reads the
// site's repair entry out of the review envelope, merges every assignment
// finding into one slot map, writes the assignment with source 'review'
// validated against that renderer version's module table, re-renders and
// audits the site through renderSites, then recaptures it through the shared
// captureSite helper (same stub seam as prep: SATELLITE_REVIEW_CAPTURE_STUB=1).
// One site per invocation; the repair worker dispatches per site.
//
// Usage: bun .claude/skills/dev-render-satellite/scripts/apply-review-repair.ts <network_id> <site_id>

import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import {
  networkArtifactRoot,
  siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import {
  closeBrowser,
  type IsolatedBrowser,
  launchIsolatedBrowser,
} from "../../_shared/libraries/page-measure.mjs";
import {
  parseFindingProfile,
  parseReviewEnvelope,
  ReviewRecordHalt,
  type FindingProfile,
} from "../../_shared/libraries/satellite-review-records";
import { captureSite } from "../../_shared/libraries/satellite-site-capture";
import { renderSites, resolveRendererVersion } from "./render-sites";
import {
  loadVariantModuleTable,
  parseVariantAssignment,
  occupiedProfilesForSite,
  pickProfileForSite,
  siteThemeMode,
  VARIANT_SLOTS,
  type VariantAssignment,
  type VariantSlot,
  variantAssignmentPath,
} from "./variant-assignment";
import { loadProfilePool } from "./profiles";

class RepairHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "RepairHalt";
  }
}

type AssignmentFinding = {
  kind: "assignment";
  slots: Partial<Record<VariantSlot, string>>;
  failure: string;
  profile?: FindingProfile;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// The envelope boundary carries items untyped; a repair worker only accepts
// assignment findings, each with a slots map over VARIANT_SLOTS (D8/D9).
const parseAssignmentItems = (
  unitId: string,
  items: unknown[],
): AssignmentFinding[] =>
  items.map((entry, index) => {
    const field = `items[${index}]`;
    if (!isRecord(entry) || entry.kind !== "assignment") {
      throw new RepairHalt(
        "REVIEW_REPAIR_INVALID",
        `site=${unitId} ${field}: expected an assignment finding`,
      );
    }
    const slots = entry.slots;
    if (!isRecord(slots)) {
      throw new RepairHalt(
        "REVIEW_REPAIR_INVALID",
        `site=${unitId} ${field}.slots: missing`,
      );
    }
    const parsed: Partial<Record<VariantSlot, string>> = {};
    for (const [slot, module] of Object.entries(slots)) {
      if (!(VARIANT_SLOTS as readonly string[]).includes(slot)) {
        throw new RepairHalt(
          "REVIEW_REPAIR_INVALID",
          `site=${unitId} ${field}.slots.${slot}: unknown slot`,
        );
      }
      if (typeof module !== "string" || module === "") {
        throw new RepairHalt(
          "REVIEW_REPAIR_INVALID",
          `site=${unitId} ${field}.slots.${slot}: expected non-empty module id`,
        );
      }
      parsed[slot as VariantSlot] = module;
    }
    const failure = typeof entry.failure === "string" ? entry.failure : "";
    // The envelope carries the judged tuple untyped; the records parser's
    // halt names items[i].profile.<field> and is re-raised as a repair halt.
    const profile =
      entry.profile === undefined
        ? undefined
        : (() => {
            try {
              return parseFindingProfile(entry.profile, `${field}.profile`);
            } catch (error) {
              if (error instanceof ReviewRecordHalt) {
                throw new RepairHalt(
                  "REVIEW_REPAIR_INVALID",
                  `site=${unitId} ${error.message.slice(error.code.length + 2)}`,
                );
              }
              throw error;
            }
          })();
    return {
      kind: "assignment",
      slots: parsed,
      failure,
      ...(profile === undefined ? {} : { profile }),
    };
  });

/**
 * One merged slot map over the whole assignment (D13): findings override the
 * site's current slots, missing slots fall back to the seeded assignment for
 * the site's renderer version. Conflicting module ids for one slot halt
 * ASSIGNMENT_CONFLICT naming site and slot; a module outside the site's
 * renderer version table halts VARIANT_ASSIGNMENT_INVALID.
 */
export function mergeRepairSlots(input: {
  siteId: string;
  items: AssignmentFinding[];
  base: Record<VariantSlot, string>;
  modules: Record<VariantSlot, readonly string[]>;
}): Record<VariantSlot, string> {
  const merged: Record<VariantSlot, string> = { ...input.base };
  for (const slot of VARIANT_SLOTS) {
    const proposed = [
      ...new Set(
        input.items
          .map((item) => item.slots[slot])
          .filter((module): module is string => module !== undefined),
      ),
    ];
    if (proposed.length > 1) {
      throw new RepairHalt(
        "ASSIGNMENT_CONFLICT",
        `site=${input.siteId} slot=${slot} modules=${proposed.join(",")}`,
      );
    }
    if (proposed.length === 1) merged[slot] = proposed[0];
  }
  for (const slot of VARIANT_SLOTS) {
    if (!input.modules[slot].includes(merged[slot])) {
      throw new RepairHalt(
        "VARIANT_ASSIGNMENT_INVALID",
        `site=${input.siteId} slot=${slot} module=${merged[slot]} not in renderer module table`,
      );
    }
  }
  return merged;
}

export async function applyReviewRepair(
  networkId: string,
  siteId: string,
): Promise<{ slots: Record<VariantSlot, string> }> {
  const networkRoot = networkArtifactRoot(networkId);
  const siteRoot = siteArtifactRoot(networkId, siteId);
  const envelope = await parseReviewEnvelope(networkRoot);
  // Find by unit id across kinds: a non-assignment entry for this site is
  // a REVIEW_REPAIR_INVALID rejection, not a missing entry. Chrome entries
  // carry unit id site/chrome, so they never shadow the assignment entry.
  const entry = envelope.repairs.find((repair) => repair.unit_id === siteId);
  if (entry === undefined) {
    throw new RepairHalt(
      "REPAIR_ENTRY_MISSING",
      `site=${siteId}: no repair entry in ${networkRoot}/08-review/repairs.json`,
    );
  }
  if (entry.kind !== "assignment") {
    throw new RepairHalt(
      "REVIEW_REPAIR_INVALID",
      `site=${siteId}: repair kind ${JSON.stringify(entry.kind)} is not assignment`,
    );
  }
  const items = parseAssignmentItems(siteId, entry.items);
  if (items.length === 0) {
    throw new RepairHalt(
      "REVIEW_REPAIR_INVALID",
      `site=${siteId}: repair entry carries no findings`,
    );
  }

  const rendererVersion = await resolveRendererVersion({ siteRoot, siteId });
  const modules = loadVariantModuleTable(rendererVersion);
  const assignmentPath = variantAssignmentPath(siteRoot);
  if (!existsSync(assignmentPath)) {
    throw new RepairHalt(
      "REPAIR_ENTRY_MISSING",
      `site=${siteId}: no variant-assignment.json; repair applies to an already-built site`,
    );
  }
  const currentFile = await parseVariantAssignment(siteRoot);
  const slots = mergeRepairSlots({ siteId, items, base: currentFile.slots, modules });

  // A judged profile tuple redraws the profile through the real spreader:
  // the current one is recorded as a look-alike, so it joins occupancy to
  // keep the draw from returning it, and the redraw requires a pool. When no
  // item carries one, a 1.0.0 record repaired under a pooled renderer still
  // gains its seeded profile now: 1.1.0 records require the field, and
  // repair is the write that migrates the record.
  const profilePool = loadProfilePool(rendererVersion);
  const redraw = items.some((item) => item.profile !== undefined);
  if (redraw && profilePool.length === 0) {
    throw new RepairHalt(
      "REVIEW_PROFILE_UNAVAILABLE",
      `site=${siteId}: renderer ${rendererVersion} ships no profile pool; upgrade the site's pinned renderer to a pooled version`,
    );
  }
  const profile = redraw
    ? pickProfileForSite({
        siteId,
        networkSeed: networkId + "|" + siteId + "|profile-repair",
        pool: profilePool,
        occupied: new Set([
          ...occupiedProfilesForSite(siteRoot, rendererVersion),
          ...(currentFile.profile === null ? [] : [currentFile.profile]),
        ]),
        mode: siteThemeMode(siteRoot),
      })
    : (currentFile.profile ??
      (profilePool.length > 0
        ? pickProfileForSite({
            siteId,
            networkSeed: networkId + "|" + siteId + "|repair",
            pool: profilePool,
            occupied: occupiedProfilesForSite(siteRoot, rendererVersion),
            mode: siteThemeMode(siteRoot),
          })
        : null));

  const assignment: VariantAssignment = {
    _schema_version: profile === null ? "1.0.0" : "1.1.0",
    site_id: siteId,
    renderer_version: rendererVersion,
    source: "review",
    slots,
    profile,
  };
  await writeFile(assignmentPath, `${JSON.stringify(assignment, null, 2)}\n`);

  // The landed renderSites options object replaced the plan's null upgrade arg;
  // an empty options object renders the one site with no upgrade.
  await renderSites(networkId, [siteId], {});

  const stub = process.env.SATELLITE_REVIEW_CAPTURE_STUB === "1";
  const browser: IsolatedBrowser | null = stub
    ? null
    : await launchIsolatedBrowser();
  try {
    await captureSite(siteRoot, browser);
  } finally {
    if (browser !== null) await closeBrowser(browser);
  }
  return { slots };
}

const main = async (): Promise<void> => {
  const [networkId, siteId] = process.argv.slice(2);
  if (!networkId || !siteId) {
    process.stderr.write(
      "usage: apply-review-repair.ts <network_id> <site_id>\n",
    );
    process.exit(2);
  }
  const { slots } = await applyReviewRepair(networkId, siteId);
  process.stdout.write(
    `repaired ${siteId}: ${VARIANT_SLOTS.map((slot) => `${slot}=${slots[slot]}`).join(" ")}\n`,
  );
};

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write(
      (error instanceof Error ? error.message : String(error)) + "\n",
    );
    process.exit(1);
  });
}
