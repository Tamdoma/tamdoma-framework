#!/usr/bin/env bun
/**
 * Homepage-design phase prep (plan D4/D5/D10, notes N1/N2/N8).
 *
 * Classifies every affected site, writes the prep ledger, the batch-lane
 * manifest, the emitted handoffs, the repair-allowance blocklist and the
 * renderer upgrade pin under <network_root>/00-network/.
 *
 * Staged and idempotent (N1): when 00-network/homepage-directions.json is
 * absent the run emits only the network-plan handoff plus a manifest carrying
 * the plan unit; when directions exist the run emits this run's site units.
 * A re-run over the same state emits the same files; request files are
 * consumed by writing consumed_at once their handoff is emitted, and an
 * existing handoff is retained only for the same revision.
 *
 * Usage:
 *   bun design-prep.ts <network_id> [--root <artifact_root>]
 *
 * --root exists for tests: config is read from <root>/network.json and every
 * config site counts as affected (the fixture carries no ledger). Production
 * resolves config and ledger through network-paths and affectedSites.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as yaml from 'js-yaml';
import { repoRelativePath } from '../../../hooks/infrastructure/paths';
import {
	networkArtifactRoot,
	networkConfigPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
	readNetworkLedger,
	readSatelliteConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { DESIGN_MIN_RENDERER } from '../../dev-render-satellite/scripts/homepage-design-render';
import { writeJsonAtomic } from '../../_shared/libraries/atomic-write';
import { DESIGN_REPAIR_ALLOWANCE } from '../../_shared/libraries/homepage-design';
import {
	BLOCKED_VARIETY_ROWS_SCHEMA,
	mergeBlockedVarietyRows,
	type BlockedVarietyRow,
} from '../../test-audit-satellite-network/scripts/verify-rendered-review';

const BLUEPRINT = 'satellite-network-v2';
const PHASE = 'network-homepage-design';
const SKILL = 'design-satellite-homepage';

function usage(): never {
	console.error('usage: bun design-prep.ts <network_id> [--root <artifact_root>]');
	process.exit(2);
}

const args = process.argv.slice(2);
const rootFlagIndex = args.indexOf('--root');
const rootFlag = rootFlagIndex >= 0 ? args[rootFlagIndex + 1] : undefined;
const positional = args.filter((arg, index) => arg !== '--root' && (rootFlagIndex < 0 || index !== rootFlagIndex + 1));
if (positional.length !== 1 || (rootFlagIndex >= 0 && rootFlag === undefined)) usage();
const networkId = positional[0];

interface NetworkSites {
	sites: { site_id: string }[];
	client?: { industry?: string };
}

interface RootConfig {
	config: NetworkSites;
	siteIds: string[];
	configInputPath: string;
}

const artifactRoot = rootFlag !== undefined ? rootFlag : networkArtifactRoot(networkId);
const netRel = 'seo/satellite-network/' + networkId;
const networkRel = join(artifactRoot, '00-network');
const handoffsDir = join(networkRel, 'homepage-design-handoffs');
const displayCopyDir = join(networkRel, 'display-copy-handoffs');
const specsDir = join(networkRel, 'homepage-design-specs');
const directionsPath = join(networkRel, 'homepage-directions.json');
const manifestRel = netRel + '/00-network/homepage-design-manifest.yaml';
const directionsRel = netRel + '/00-network/homepage-directions.json';
const logDirRel = '.spec/workspaces/seo/satellite-network/' + networkId + '/design-logs';

async function loadNetwork(): Promise<RootConfig> {
	if (rootFlag !== undefined) {
		const raw = JSON.parse(readFileSync(join(artifactRoot, 'network.json'), 'utf8')) as NetworkSites;
		return {
			config: raw,
			siteIds: raw.sites.map((site) => site.site_id),
			configInputPath: join(artifactRoot, 'network.json'),
		};
	}
	const config = await readSatelliteConfig(networkId);
	const ledger = await readNetworkLedger(networkId);
	return {
		config,
		siteIds: affectedSites(ledger, config),
		configInputPath: repoRelativePath(networkConfigPath(networkId)),
	};
}

// batch-lane sync binds path:/status: to the enclosing column-0 '- unit_id:'
// item and string-matches the unquoted path value, so the manifest needs the
// canonical fixture style: column-0 items, two-space keys, plain scalars
// (same rule prepare-briefs' renderManifest follows).
const PLAIN_SCALAR = /^[A-Za-z0-9_/.:@-]+$/;
const yamlScalar = (value: string): string => (PLAIN_SCALAR.test(value) ? value : JSON.stringify(value));

interface ManifestUnit {
	unit_id: string;
	unit_type: string;
	path: string;
	spec_path: string;
}

function renderManifest(units: ManifestUnit[], updated: string): string {
	const lines = [
		'blueprint: ' + yamlScalar(BLUEPRINT),
		'output_dir: ' + yamlScalar('/' + netRel),
		'units_per_batch: 1',
		'updated: ' + yamlScalar(updated),
		units.length === 0 ? 'units: []' : 'units:',
	];
	for (const unit of units) {
		if (!PLAIN_SCALAR.test(unit.path)) {
			throw new Error('MANIFEST_PATH_UNSAFE: ' + unit.unit_id + ' path ' + unit.path);
		}
		lines.push('- unit_id: ' + yamlScalar(unit.unit_id));
		lines.push('  unit_type: ' + yamlScalar(unit.unit_type));
		lines.push('  path: ' + unit.path);
		lines.push('  spec_path: ' + yamlScalar(unit.spec_path));
		lines.push('  status: pending');
	}
	return lines.join('\n') + '\n';
}

interface Handoff {
	$schema: 'handoff-v1';
	id: string;
	mode: 'blueprint' | 'direct';
	skill: string;
	// blueprint-mode handoffs carry the blueprint and phase the gate routes
	// through; direct-mode dispatches inside a phase carry neither.
	blueprint?: string;
	phase?: string;
	route: string;
	objective: string;
	inputs: Record<string, unknown>;
	verified_inputs: string[];
	outputs: { deliverable_dir: string; log_path: string };
	work: { items: { unit_id: string; unit_type: string; path: string; spec_path: string }[] };
}

function writeJson(path: string, value: unknown): void {
	writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

const readJsonIf = <T>(path: string): T | null =>
	existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : null;

// D10's blocked report is a merge-write keyed on site: an allowance block
// this run adds its row or folds new reasons into the site's existing row,
// never replacing one (shared merge with verify-rendered-review).
const blockedVarietyPath = join(networkRel, 'homepage-design-blocked.json');
async function writeBlockedRows(additions: BlockedVarietyRow[]): Promise<void> {
	const existing: BlockedVarietyRow[] = readJsonIf<BlockedVarietyRow[]>(blockedVarietyPath) ?? [];
	await writeJsonAtomic(blockedVarietyPath, mergeBlockedVarietyRows(existing, additions), BLOCKED_VARIETY_ROWS_SCHEMA);
}

interface RequestFile {
	consumed_at?: string;
	design_revisions?: Record<string, number>;
	[key: string]: unknown;
}

// Emitted handoffs are receipts: a file this run did not emit belongs to an
// earlier pass and stays dispatchable only in its own wave. Prune stale
// files so a dir-scanning lane never relaunches work prep classified as
// unchanged (review-A F1).
function pruneHandoffs(keep: Set<string>): void {
	for (const name of readdirSync(handoffsDir).filter((file) => file.endsWith('.json') && !keep.has(file))) {
		unlinkSync(join(handoffsDir, name));
	}
}

function consume(path: string, at: string, siteId: string, revision: number): void {
	const record: RequestFile = JSON.parse(readFileSync(path, 'utf8')) as RequestFile;
	writeJson(path, {
		...record,
		consumed_at: record.consumed_at ?? at,
		design_revisions: { ...record.design_revisions, [siteId]: revision },
	});
}

function isConsumed(record: RequestFile | null, siteId: string, revision: number): boolean {
	if (record === null) return true;
	if (record.consumed_at === undefined) return false;
	if (record.design_revisions === undefined) return true;
	const target: number | undefined = record.design_revisions[siteId];
	return target !== undefined && revision >= target;
}

function planHandoff(): Handoff {
	const id = 'homepage-design-' + networkId + '-plan-1';
	return {
		$schema: 'handoff-v1',
		id,
		mode: 'blueprint',
		skill: SKILL,
		blueprint: BLUEPRINT,
		phase: PHASE,
		route: 'network-plan',
		objective: 'Write homepage directions for network ' + networkId + '.',
		inputs: {
			network_id: networkId,
			manifest_path: manifestRel,
			directions_path: directionsRel,
			network_config_path: netConfigInputPath,
		},
		verified_inputs: ['manifest_path', 'directions_path', 'network_config_path'],
		outputs: {
			deliverable_dir: netRel + '/00-network/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: 'network-plan',
				unit_type: 'network-plan',
				path: directionsRel,
				spec_path: netRel + '/00-network/homepage-design-specs/network-plan.yaml',
			}],
		},
	};
}

interface SiteUnit {
	siteId: string;
	revision: number;
	repair: { reasons: string[]; revision: number; repairs_used: number } | null;
}

function siteHandoff(unit: SiteUnit): Handoff {
	const id = 'homepage-design-' + networkId + '-' + unit.siteId + '-' + unit.revision;
	const inputs: Record<string, unknown> = {
		network_id: networkId,
		manifest_path: manifestRel,
		directions_path: directionsRel,
		// The receiving manifest for route default (units/site-design) requires
		// inputs.spec_path; the unit copy under work.items is the spec the
		// worker reads.
		spec_path: netRel + '/00-network/homepage-design-specs/' + unit.siteId + '.yaml',
	};
	if (unit.repair !== null) {
		inputs.repair = { kind: 'design', items: unit.repair.reasons };
	}
	return {
		$schema: 'handoff-v1',
		id,
		mode: 'blueprint',
		skill: SKILL,
		blueprint: BLUEPRINT,
		phase: PHASE,
		route: 'default',
		objective: 'Design the homepage for site ' + unit.siteId + ' of network ' + networkId + '.',
		inputs: { ...inputs, network_config_path: netConfigInputPath },
		verified_inputs: ['manifest_path', 'directions_path', 'network_config_path'],
		outputs: {
			deliverable_dir: netRel + '/' + unit.siteId + '/05-design-system/homepage-design/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: unit.siteId,
				unit_type: 'site',
				path: netRel + '/' + unit.siteId + '/05-design-system/homepage-design',
				spec_path: netRel + '/00-network/homepage-design-specs/' + unit.siteId + '.yaml',
			}],
		},
	};
}

function displayCopyHandoff(siteId: string): Handoff {
	const id = 'display-copy-' + networkId + '-' + siteId + '-1';
	return {
		$schema: 'handoff-v1',
		id,
		// Direct mode: the design lane dispatches this handoff inside its own
		// phase; the blueprint admits only design-satellite-homepage there, so a
		// blueprint-mode handoff naming write-satellite-content is undispatchable.
		mode: 'direct',
		skill: 'write-satellite-content',
		route: 'display-copy',
		objective: 'Write home display copy for site ' + siteId + ' of network ' + networkId + '.',
		inputs: {
			mode: 'display-copy',
			network_id: networkId,
			site_id: siteId,
			network_config_path: netConfigInputPath,
			network_root: netRel,
			providers_path: netRel + '/00-network/providers.json',
			manifest_path: manifestRel,
		},
		verified_inputs: ['network_config_path', 'network_root', 'providers_path', 'manifest_path'],
		outputs: {
			deliverable_dir: netRel + '/' + siteId + '/04-content/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: siteId,
				unit_type: 'site',
				path: netRel + '/' + siteId + '/04-content/home-display.json',
				spec_path: '',
			}],
		},
	};
}

function writeSpec(name: string, spec: Record<string, unknown>): void {
	writeFileSync(join(specsDir, name + '.yaml'), yaml.dump(spec));
}

const { config, siteIds, configInputPath: netConfigInputPath } = await loadNetwork();
const industry = config.client?.industry ?? null;
const now = new Date().toISOString();
mkdirSync(networkRel, { recursive: true });
mkdirSync(handoffsDir, { recursive: true });
mkdirSync(specsDir, { recursive: true });

const prep = {
	needs_display_copy: [] as string[],
	needs_photo_gate: [] as string[],
	design_handoffs: [] as string[],
	network_plan_handoff: null as string | null,
	display_copy_handoffs: [] as string[],
	blocked: [] as string[],
};
const blockedRows: { site: string; revision: number; reasons: string[]; at: string }[] = [];

if (!existsSync(directionsPath)) {
	// Staged run (N1): directions absent → the network-plan unit only.
	writeSpec('network-plan', {
		unit: 'network-plan',
		industry,
		site_ids: siteIds,
		directions_path: directionsRel,
		output: '00-network/homepage-directions.json',
	});
	writeJson(join(handoffsDir, 'network-plan.json'), planHandoff());
	writeFileSync(
		join(networkRel, 'homepage-design-manifest.yaml'),
		renderManifest([{
			unit_id: 'network-plan',
			unit_type: 'network-plan',
			path: '00-network/homepage-directions.json',
			spec_path: '00-network/homepage-design-specs/network-plan.yaml',
		}], now)
	);
	prep.network_plan_handoff = 'network-plan.json';
	pruneHandoffs(new Set(['network-plan.json']));
	writeJson(join(networkRel, 'renderer-upgrade.json'), { to_version: DESIGN_MIN_RENDERER, site_ids: [] });
	await writeBlockedRows(blockedRows);
	writeJson(join(networkRel, 'homepage-design-prep.json'), prep);
	process.exit(0);
}

const directions = JSON.parse(readFileSync(directionsPath, 'utf8')) as { site_id: string; direction: string }[];
const directionBySiteId = new Map(directions.map((entry) => [entry.site_id, entry.direction]));
const designRequest = readJsonIf<{ operator_named_sites?: string[] } & RequestFile>(join(networkRel, 'homepage-design-request.json'));
const operatorNamed = new Set(designRequest?.operator_named_sites ?? []);
const designUnits: SiteUnit[] = [];

for (const siteId of siteIds) {
	const siteRoot = join(artifactRoot, siteId);
	const designDir = join(siteRoot, '05-design-system', 'homepage-design');
	const manifest = readJsonIf<{ revision: number; repairs_used: number }>(join(designDir, 'manifest.json'));
	const currentRevision: number = manifest?.revision ?? 0;
	const bindingRepairPath = join(designDir, 'binding-repair.json');
	const reviewRequestPath = join(siteRoot, '05-design-system', 'design-review-request.json');
	const bindingRepair = readJsonIf<{ missing?: string; binding?: string; evidence?: string; photo_gate_completed_at?: string } & RequestFile>(bindingRepairPath);
	const reviewRequest = readJsonIf<{ reasons?: string[] } & RequestFile>(reviewRequestPath);
	const hasDisplayCopy = existsSync(join(siteRoot, '04-content', 'home-display.json'));
	const operatorRedesign: boolean = operatorNamed.has(siteId) && !isConsumed(designRequest, siteId, currentRevision);

	let repair: SiteUnit['repair'] | 'not-repair' = 'not-repair';
	let reasons: string[] = [];
	let requestPath: string | null = null;
	if (bindingRepair !== null && !isConsumed(bindingRepair, siteId, currentRevision)) {
		if (bindingRepair.missing === 'copy' && !hasDisplayCopy) {
			mkdirSync(displayCopyDir, { recursive: true });
			if (!existsSync(join(displayCopyDir, siteId + '.json'))) {
				writeJson(join(displayCopyDir, siteId + '.json'), displayCopyHandoff(siteId));
			}
			prep.needs_display_copy.push(siteId);
			prep.display_copy_handoffs.push(siteId + '.json');
			continue;
		}
		if (bindingRepair.missing === 'photo' && bindingRepair.photo_gate_completed_at === undefined) {
			prep.needs_photo_gate.push(siteId);
			continue;
		}
		reasons = [bindingRepair.evidence ?? bindingRepair.binding ?? 'binding repair'].filter((text) => text.length > 0);
		repair = { reasons, revision: bindingRepair.design_revisions?.[siteId] ?? currentRevision + 1, repairs_used: manifest?.repairs_used ?? 0 };
		requestPath = bindingRepairPath;
	} else if (reviewRequest !== null && !isConsumed(reviewRequest, siteId, currentRevision)) {
		reasons = reviewRequest.reasons ?? [];
		repair = { reasons, revision: reviewRequest.design_revisions?.[siteId] ?? currentRevision + 1, repairs_used: manifest?.repairs_used ?? 0 };
		requestPath = reviewRequestPath;
	}

	if (operatorRedesign) {
		repair = null;
		requestPath = join(networkRel, 'homepage-design-request.json');
	}

	if (repair !== 'not-repair' && repair !== null && (manifest?.repairs_used ?? 0) + 1 >= DESIGN_REPAIR_ALLOWANCE) {
		prep.blocked.push(siteId);
		blockedRows.push({ site: siteId, revision: manifest?.revision ?? 0, reasons, at: now });
		continue;
	}

	if (repair === 'not-repair') {
		if (manifest === null) {
			repair = null;
		} else {
			continue;
		}
	}

	if (!hasDisplayCopy) {
		// Display copy is an emitted-before-design input (N8): the design
		// worker's spec declares home_display_path, so a site without it takes
		// the display-copy dispatch this run and its design unit next run.
		mkdirSync(displayCopyDir, { recursive: true });
		if (!existsSync(join(displayCopyDir, siteId + '.json'))) {
			writeJson(join(displayCopyDir, siteId + '.json'), displayCopyHandoff(siteId));
		}
		prep.needs_display_copy.push(siteId);
		prep.display_copy_handoffs.push(siteId + '.json');
		continue;
	}

	const unit: SiteUnit = {
		siteId,
		// revision feeds only the handoff id: creates and operator-named redesigns
		// get prev+1, repairs get the spec's raised revision.
		revision: repair === null ? (manifest?.revision ?? 0) + 1 : repair.revision,
		repair: repair,
	};
	const handoff: Handoff = siteHandoff(unit);
	const handoffPath: string = join(handoffsDir, siteId + '.json');
	const previousHandoff: Handoff | null = readJsonIf<Handoff>(handoffPath);
	if (previousHandoff === null || previousHandoff.id !== handoff.id) {
		writeJson(handoffPath, handoff);
	}
	const spec: Record<string, unknown> = {
		unit: 'site',
		site_id: siteId,
		industry,
		direction: directionBySiteId.get(siteId) ?? null,
		home_body_path: '04-content/pages/home.md',
		home_display_path: '04-content/home-display.json',
		photos_path: '06-images/photos.json',
		output_dir: '05-design-system/homepage-design',
	};
	if (unit.repair !== null) spec.repair = unit.repair;
	writeSpec(siteId, spec);
	prep.design_handoffs.push(siteId + '.json');
	if (requestPath !== null) consume(requestPath, now, siteId, unit.revision);
	if (operatorRedesign) {
		if (bindingRepair !== null) consume(bindingRepairPath, now, siteId, unit.revision);
		if (reviewRequest !== null) consume(reviewRequestPath, now, siteId, unit.revision);
	}
	designUnits.push(unit);
}

pruneHandoffs(new Set(designUnits.map((unit) => unit.siteId + '.json')));
writeFileSync(
	join(networkRel, 'homepage-design-manifest.yaml'),
	renderManifest(designUnits.map((unit) => ({
		unit_id: unit.siteId,
		unit_type: 'site',
		path: unit.siteId + '/05-design-system/homepage-design',
		spec_path: '00-network/homepage-design-specs/' + unit.siteId + '.yaml',
	})), now)
);
// D10's pin covers every designed site — an unchanged site with a
// below-floor renderer halts the build without the upgrade, so site_ids is
// sites carrying a saved manifest plus this run's emitted units (their
// manifests land when the dispatched worker writes the design).
const designedSiteIds = siteIds.filter((siteId) =>
	existsSync(join(artifactRoot, siteId, '05-design-system', 'homepage-design', 'manifest.json'))
	|| designUnits.some((unit) => unit.siteId === siteId)
);
writeJson(join(networkRel, 'renderer-upgrade.json'), {
	to_version: DESIGN_MIN_RENDERER,
	site_ids: designedSiteIds,
});
await writeBlockedRows(blockedRows);
writeJson(join(networkRel, 'homepage-design-prep.json'), prep);
