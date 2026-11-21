// Page and phrase-on-page rows from pages/index.json and the saved HTML
// files it names, using plan.json routes for the planned-keyword reads.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import {
	dedupeRows,
	type EvidenceRow,
	type PageIndexRow,
	type RowValue,
	type RunData,
	slug,
} from './load';

const JSONLD_FIELDS = ['telephone', 'address', 'openingHours', 'paymentAccepted'] as const;

function isHtml(row: PageIndexRow): boolean {
	return (row.content_type ?? '').toLowerCase().includes('html');
}

function is200Html(row: PageIndexRow): boolean {
	return row.status === 200 && isHtml(row) && row.file !== null;
}

function htmlOf(run: RunData, row: PageIndexRow): string | null {
	if (!is200Html(row)) return null;
	try {
		return readFileSync(join(run.runDir, row.file!), 'utf8');
	} catch {
		return null;
	}
}

// Body length belongs to every fetched page, whatever its status; only the
// extra field and phrase reads stay behind the 200-HTML gate.
function savedHtml(run: RunData, row: PageIndexRow): string | null {
	if (!isHtml(row) || row.file === null) return null;
	try {
		return readFileSync(join(run.runDir, row.file!), 'utf8');
	} catch {
		return null;
	}
}

interface PageModel {
	title: string | null;
	metaDescription: string | null;
	h1s: string[];
	h2s: string[];
	bodyText: string;
	jsonLd: JsonLd;
}

interface JsonLd {
	state: 'absent' | 'unparseable' | 'present';
	fields: Record<string, RowValue>;
}

// One parse per page: title, meta description, headings, visible body text
// (<script>/<style> subtrees removed, whitespace collapsed) and JSON-LD state.
function pageModel(html: string): PageModel {
	const root = parse(html);
	const titleNode = root.querySelector('title');
	const title = titleNode === null ? null : titleNode.text.trim() || null;
	const meta = root.querySelector('meta[name="description"]')?.getAttribute('content')?.trim();
	const metaDescription = meta === undefined || meta === '' ? null : meta;
	const h1s = root.querySelectorAll('h1').map((node) => node.text.trim()).filter((text) => text !== '');
	const h2s = root.querySelectorAll('h2').map((node) => node.text.trim()).filter((text) => text !== '');
	const scripts = root
		.querySelectorAll('script[type="application/ld+json"]')
		.map((node) => node.text);
	const body = root.querySelector('body') ?? root;
	for (const node of body.querySelectorAll('script,style')) node.remove();
	const bodyText = body.text.replace(/\s+/g, ' ').trim();
	return {
		title,
		metaDescription,
		h1s,
		h2s,
		bodyText,
		jsonLd: jsonLdState(scripts),
	};
}

// Walks parsed JSON-LD nodes (@graph flattened) for the first LocalBusiness
// node; the four named fields copy verbatim or are "not returned".
function jsonLdState(scripts: string[]): JsonLd {
	if (scripts.length === 0) return { state: 'absent', fields: {} };
	const roots: unknown[] = [];
	for (const text of scripts) {
		try {
			roots.push(JSON.parse(text));
		} catch {
			return { state: 'unparseable', fields: {} };
		}
	}
	const typesOf = (node: Record<string, unknown>): string[] => {
		const t = node['@type'];
		return (Array.isArray(t) ? t : [t]).filter((v): v is string => typeof v === 'string');
	};
	const nodes: Record<string, unknown>[] = [];
	const walk = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const entry of value) walk(entry);
			return;
		}
		if (typeof value !== 'object' || value === null) return;
		const node = value as Record<string, unknown>;
		nodes.push(node);
		if (Array.isArray(node['@graph'])) walk(node['@graph']);
	};
	for (const root of roots) walk(root);
	const localBusiness =
		nodes.find((node) => typesOf(node).includes('LocalBusiness')) ??
		nodes.find((node) => typesOf(node).length > 0);
	const fields: Record<string, RowValue> = {};
	for (const field of JSONLD_FIELDS) {
		const value = localBusiness?.[field];
		fields[field] = value === undefined ? 'not returned' : (value as RowValue);
	}
	return { state: 'present', fields };
}

export function pageRows(run: RunData): EvidenceRow[] {
	const rows: EvidenceRow[] = [];
	for (const [index, page] of run.pages.entries()) {
		const html = savedHtml(run, page);
		rows.push({
			id: `page/${index}`,
			kind: 'page',
			file: page.file,
			status: page.status,
			final_url: page.final_url,
			requested_url: page.requested_url,
			content_type: page.content_type,
			captured_at: page.captured_at,
			body_text_length: html === null ? null : pageModel(html).bodyText.length,
		});
	}
	return rows;
}

export function pageFieldRows(run: RunData): EvidenceRow[] {
	const rows: EvidenceRow[] = [];
	for (const [index, page] of run.pages.entries()) {
		const html = htmlOf(run, page);
		if (html === null) continue;
		const model = pageModel(html);
		const put = (field: string, value: RowValue): void => {
			rows.push({ id: `page-field/${index}/${field}`, kind: 'page-field', page: `page/${index}`, field, value });
		};
		put('title', model.title ?? 'absent');
		put('meta-description', model.metaDescription ?? 'absent');
		put('h1', model.h1s);
		put('h2', model.h2s);
		put('json-ld', model.jsonLd.state);
		for (const field of JSONLD_FIELDS) {
			if (model.jsonLd.state !== 'present') continue;
			put(`json-ld.${field}`, model.jsonLd.fields[field]!);
		}
	}
	return rows;
}

function routeSlug(route: string): string {
	return route === '/' ? 'index' : slug(route);
}

export function phraseRows(run: RunData): EvidenceRow[] {
	const rows: EvidenceRow[] = [];
	for (const route of run.plan.routes) {
		if (route.keyword === 'no phrase planned' || route.status === 'live-not-planned') continue;
		const base: EvidenceRow = {
			id: `phrase/${routeSlug(route.route)}`,
			kind: 'phrase-on-page',
			route: route.route,
			keyword: route.keyword,
		};
		if (route.status === 'planned-not-live') {
			rows.push({ ...base, found: 'not read', where: [], reason: `route ${route.status}` });
			continue;
		}
		const index = run.pages.findIndex((page) => {
			try {
				const pathname: string = new URL(page.requested_url).pathname;
				return (pathname.replace(/\/$/, '') || '/') === route.route;
			} catch {
				return false;
			}
		});
		const page = index === -1 ? undefined : run.pages[index]!;
		if (page === undefined) {
			rows.push({ ...base, found: 'not read', where: [], reason: 'no saved page for this route' });
			continue;
		}
		base.page = `page/${index}`;
		const html = htmlOf(run, page);
		if (html === null) {
			rows.push({
				...base,
				found: 'not read',
				where: [],
				reason: `page status ${String(page.status)}`,
			});
			continue;
		}
		const model = pageModel(html);
		const needle = route.keyword.toLowerCase();
		const where: string[] = [];
		if (model.title !== null && model.title.toLowerCase().includes(needle)) where.push('title');
		if (model.h1s.some((text) => text.toLowerCase().includes(needle))) where.push('h1');
		if (model.h2s.some((text) => text.toLowerCase().includes(needle))) where.push('h2');
		if (model.bodyText.toLowerCase().includes(needle)) where.push('body');
		rows.push({
			...base,
			found: where.length > 0,
			where,
		});
	}
	return rows;
}

export function pageEvidenceRows(run: RunData): EvidenceRow[] {
	return dedupeRows([...pageRows(run), ...pageFieldRows(run), ...phraseRows(run)]);
}
