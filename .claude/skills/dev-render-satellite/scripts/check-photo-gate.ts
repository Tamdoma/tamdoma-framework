// photos-placed-this-visit gate: reads the network-level target record
// photo-gate.ts writes each run and checks every recorded target holds a
// schema-valid 06-images/photos.json written at or after the phase's
// phase_entered_at minus the 100 ms tolerance, printing one
// PHOTO_GATE_INCOMPLETE line per failure. A dispatch ending at
// awaiting_reply cannot advance the walk without the operator's reply.
// The gate reports, never halts: failure lines on stdout, exit 1 on any.
// Usage: check-photo-gate.ts <network_id>

import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { readEffectivePhaseSnapshot } from "../../../hooks/infrastructure/phase-actor";
import {
	networkArtifactRoot,
	siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { affectedSites } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
	readNetworkLedger,
	readSatelliteConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

const TOLERANCE_MS = 100;
const RECORD_REL = "00-network/photo-gate-targets.json";

// photos-file.ts's validator pattern: cached per schema file version because
// photos.schema.json carries $id and a shared compiler rejects recompile.
const photosValidators = new Map<
	string,
	{ mtimeMs: number; size: number; validate: ValidateFunction }
>();

function photosValidator(schemaPath: string): ValidateFunction {
	const key = path.resolve(schemaPath);
	const schemaStat = statSync(schemaPath);
	let entry = photosValidators.get(key);
	if (
		!entry ||
		entry.mtimeMs !== schemaStat.mtimeMs ||
		entry.size !== schemaStat.size
	) {
		const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
		const compiler = new Ajv2020({ allErrors: true, strict: false });
		entry = {
			mtimeMs: schemaStat.mtimeMs,
			size: schemaStat.size,
			validate: compiler.compile(schema),
		};
		photosValidators.set(key, entry);
	}
	return entry.validate;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

function failureLine(site: string, file: string, code: string): void {
	process.stdout.write(`PHOTO_GATE_INCOMPLETE: site=${site} file=${file} code=${code}\n`);
}

/** Fail every affected site with one code against the record path; the
 * fallback affected set exists because record-level failures cannot prove
 * which sites this visit targeted. */
async function failAffected(
	networkId: string,
	file: string,
	code: string,
): Promise<number> {
	const config = await readSatelliteConfig(networkId);
	const ledger = await readNetworkLedger(networkId);
	for (const siteId of affectedSites(ledger, config)) {
		failureLine(siteId, file, code);
	}
	return 1;
}

async function main(args: string[]): Promise<number> {
	if (args.length !== 1) {
		process.stderr.write("usage: check-photo-gate.ts <network_id>\n");
		return 2;
	}
	const networkId = args[0] as string;

	// Fail-closed clock: without the phase entry time the visit is unprovable.
	const effective = readEffectivePhaseSnapshot();
	const phaseEnteredAt =
		effective.kind === "snapshot" ? effective.snapshot.phaseEnteredAt : null;
	if (phaseEnteredAt === null) {
		return failAffected(networkId, RECORD_REL, "PHOTO_ENTRY_CLOCK_MISSING");
	}

	const networkRoot = networkArtifactRoot(networkId);
	const recordPath = path.join(networkRoot, RECORD_REL);
	let record: unknown = null;
	if (existsSync(recordPath)) {
		try {
			record = JSON.parse(readFileSync(recordPath, "utf8"));
		} catch {
			record = null;
		}
	}
	const valid =
		isRecord(record) &&
		record.network_id === networkId &&
		Array.isArray(record.site_ids) &&
		record.site_ids.length > 0 &&
		record.site_ids.every((id) => typeof id === "string");
	// Absent, unparseable, foreign or malformed records cannot prove the
	// visit, and neither can one whose write predates this visit's entry.
	if (!valid || statSync(recordPath).mtimeMs < phaseEnteredAt - TOLERANCE_MS) {
		return failAffected(networkId, RECORD_REL, "PHOTO_TARGETS_STALE");
	}

	const validate = photosValidator(
		path.join(SKILL_DIR, "schemas", "photos.schema.json"),
	);
	let failed = false;
	for (const siteId of (record as { site_ids: string[] }).site_ids) {
		const photosRel = `${siteId}/06-images/photos.json`;
		const photosPath = path.join(siteArtifactRoot(networkId, siteId), "06-images", "photos.json");
		if (!existsSync(photosPath)) {
			failureLine(siteId, photosRel, "PHOTOS_FILE_MISSING");
			failed = true;
			continue;
		}
		let raw: unknown = null;
		let parseable = true;
		try {
			raw = JSON.parse(readFileSync(photosPath, "utf8"));
		} catch {
			parseable = false;
		}
		if (!parseable || !validate(raw)) {
			failureLine(siteId, photosRel, "PHOTOS_SCHEMA_INVALID");
			failed = true;
			continue;
		}
		if (statSync(photosPath).mtimeMs < phaseEnteredAt - TOLERANCE_MS) {
			failureLine(siteId, photosRel, "PHOTOS_FILE_STALE");
			failed = true;
		}
	}
	return failed ? 1 : 0;
}

if (import.meta.main) {
	process.exitCode = await main(process.argv.slice(2));
}
