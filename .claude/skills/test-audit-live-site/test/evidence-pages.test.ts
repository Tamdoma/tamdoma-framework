/**
 * build-evidence criterion 4: every fetched page carries file, status, final
 * URL and visible body text length; 200+HTML pages also emit title, meta
 * description, H1, H2 and JSON-LD rows; each planned route's literal keyword
 * is a phrase-on-page row (found and where, or "not read" with the reason).
 */

import { afterEach, describe, expect, test } from 'bun:test';
import {
	build,
	cleanupTempDirs,
	defaultRoutes,
	SITE,
	writeRun,
} from './evidence-run';

afterEach(() => cleanupTempDirs());

const HOME_HTML = `<!doctype html><html><head>
<title>Pest Control in Buffalo, NY | Buffalo Exterminators</title>
<meta name="description" content="Family-owned pest control in Buffalo.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","telephone":"716-800-2847","address":"567 Exchange St","openingHours":"Mo-Su 00:00-24:00","paymentAccepted":"Cash, Credit Card"}</script>
</head><body>
<h1>Pest Control in Buffalo</h1>
<h2>Our Services</h2><h2>Contact</h2>
<script>var tracking = 'pest control pest control pest control pest control';</script>
<p>Pest control for homes and businesses.</p>
</body></html>`;

const CONTACT_HTML = `<!doctype html><html><head>
<title>Contact Buffalo Exterminators</title>
<script type="application/ld+json">{ this is not json</script>
</head><body><h1>Contact us</h1><p>Call the office for pest control help.</p></body></html>`;

const PLAIN_HTML = `<!doctype html><html><head><title>About</title></head><body><h1>About us</h1><p>Plain page.</p></body></html>`;

function page(doc: { rows: any[] }, index: number): any {
	return doc.rows.find((row) => row.kind === 'page' && row.id === `page/${index}`)!;
}
function pageField(doc: { rows: any[] }, index: number, field: string): any {
	return doc.rows.find((row) => row.kind === 'page-field' && row.id === `page-field/${index}/${field}`)!;
}
function phrase(doc: { rows: any[] }, route: string): any {
	return doc.rows.find((row) => row.kind === 'phrase-on-page' && row.route === route)!;
}

function runWithPages(): ReturnType<typeof writeRun> {
	return writeRun({
		routes: [
			{ route: '/', keyword: 'pest control', services: [], office: null, status: 'live-and-planned' },
			{ route: '/contact', keyword: 'contact exterminator', services: [], office: null, status: 'live-and-planned' },
			{ route: '/about', keyword: 'about the team', services: [], office: null, status: 'live-and-planned' },
			{ route: '/gone', keyword: 'gone phrase', services: [], office: 'buffalo-ny', status: 'planned-not-live' },
			{ route: '/blocked', keyword: 'blocked phrase', services: [], office: null, status: 'live-and-planned' },
			{ route: '/redirect-me', keyword: 'redirect phrase', services: [], office: null, status: 'live-not-planned' },
		],
		pages: [
			{ requested_url: `${SITE}/`, final_url: `${SITE}/en/`, status: 200 },
			{ requested_url: `${SITE}/contact`, status: 200 },
			{ requested_url: `${SITE}/about`, status: 200 },
			{ requested_url: `${SITE}/blocked`, status: 403, file: 'pages/blocked.html' },
			{ requested_url: `${SITE}/lost`, status: null, file: null, error: 'connection refused' },
		],
		pageBodies: {
			'pages/0.html': HOME_HTML,
			'pages/1.html': CONTACT_HTML,
			'pages/2.html': PLAIN_HTML,
			'pages/blocked.html': '<html><body>forbidden</body></html>',
		},
	});
}

describe('criterion 4: one page row per fetched page with saved file, status, final URL and body length', () => {
	test('every index row emits a page row; body length excludes script text', () => {
		const doc = build(runWithPages());
		const pages = doc.rows.filter((row) => row.kind === 'page');
		expect(pages).toHaveLength(5);
		const home = page(doc, 0);
		expect(home.file).toBe('pages/0.html');
		expect(home.status).toBe(200);
		expect(home.final_url).toBe(`${SITE}/en/`);
		expect(typeof home.body_text_length).toBe('number');
		expect(home.body_text_length).toBeGreaterThan(0);
		const contactLen = page(doc, 1).body_text_length as number;
		expect(contactLen).toBeGreaterThan(0);
		const homeLen = home.body_text_length as number;
		expect(homeLen).toBeLessThan(200);
		const blocked = page(doc, 3);
		expect(blocked.status).toBe(403);
		expect(blocked.file).toBe('pages/blocked.html');
		// Every fetched page carries its visible body length, whatever the status.
		expect(blocked.body_text_length).toBe(9); // 'forbidden'
		const lost = page(doc, 4);
		expect(lost.status).toBeNull();
		expect(lost.file).toBeNull();
		expect(lost.final_url).toBeNull();
		expect(lost.body_text_length).toBeNull();
	});
});

describe('criterion 4: 200-HTML pages carry title, meta, headings and JSON-LD rows', () => {
	test('title, meta description, h1 and h2 rows copy the parsed values', () => {
		const doc = build(runWithPages());
		expect(pageField(doc, 0, 'title').value).toBe('Pest Control in Buffalo, NY | Buffalo Exterminators');
		expect(pageField(doc, 0, 'meta-description').value).toBe('Family-owned pest control in Buffalo.');
		expect(pageField(doc, 0, 'h1').value).toEqual(['Pest Control in Buffalo']);
		expect(pageField(doc, 0, 'h2').value).toEqual(['Our Services', 'Contact']);
		expect(pageField(doc, 2, 'meta-description').value).toBe('absent');
	});

	test('JSON-LD present: state plus telephone, address, openingHours, paymentAccepted', () => {
		const doc = build(runWithPages());
		expect(pageField(doc, 0, 'json-ld').value).toBe('present');
		expect(pageField(doc, 0, 'json-ld.telephone').value).toBe('716-800-2847');
		expect(pageField(doc, 0, 'json-ld.address').value).toBe('567 Exchange St');
		expect(pageField(doc, 0, 'json-ld.openingHours').value).toBe('Mo-Su 00:00-24:00');
		expect(pageField(doc, 0, 'json-ld.paymentAccepted').value).toBe('Cash, Credit Card');
	});

	test('JSON-LD unparseable and absent keep their own states; non-200 pages emit no field rows', () => {
		const doc = build(runWithPages());
		expect(pageField(doc, 1, 'json-ld').value).toBe('unparseable');
		expect(pageField(doc, 2, 'json-ld').value).toBe('absent');
		expect(doc.rows.some((row) => row.kind === 'page-field' && row.id === 'page-field/1/json-ld.telephone')).toBe(false);
		expect(doc.rows.some((row) => row.kind === 'page-field' && row.id === 'page-field/2/json-ld.telephone')).toBe(false);
		expect(doc.rows.some((row) => row.kind === 'page-field' && row.page === 'page/3')).toBe(false);
		expect(doc.rows.some((row) => row.kind === 'page-field' && row.page === 'page/4')).toBe(false);
	});
});

describe('criterion 4: phrase-on-page rows for every literal planned keyword', () => {
	test('a literal keyword found in title, h1 and body lists each surface, case-insensitively', () => {
		const doc = build(runWithPages());
		const home = phrase(doc, '/');
		expect(home.found).toBe(true);
		expect(home.where).toEqual(expect.arrayContaining(['title', 'h1', 'body']));
		expect(home.keyword).toBe('pest control');
		expect(home.page).toBe('page/0');
	});

	test('a published URL with a trailing slash supplies phrase evidence for its plan route', () => {
		const pathname: string = '/bed-bugs/buffalo-ny';
		const route = defaultRoutes([`${pathname}/`], true).find((entry) => entry.route === pathname)!;
		const run = writeRun({
			routes: [route],
			pages: [{ requested_url: `${SITE}${pathname}/`, status: 200 }],
			pageBodies: { 'pages/0.html': '<html><body><h1>Bed Bug Exterminator Buffalo</h1></body></html>' },
		});

		expect(phrase(build(run), pathname)).toMatchObject({
			found: true,
			where: ['h1', 'body'],
			page: 'page/0',
		});
	});

	test('a keyword absent from the page reads not found', () => {
		const doc = build(runWithPages());
		const contact = phrase(doc, '/contact');
		expect(contact.found).toBe(false);
		expect(contact.where).toEqual([]);
		const about = phrase(doc, '/about');
		expect(about.found).toBe(false);
	});

	test('planned-not-live and non-200 routes read "not read" with the reason', () => {
		const doc = build(runWithPages());
		const gone = phrase(doc, '/gone');
		expect(gone.found).toBe('not read');
		expect(gone.reason).toContain('planned-not-live');
		const blocked = phrase(doc, '/blocked');
		expect(blocked.found).toBe('not read');
		expect(blocked.reason).toContain('403');
	});

	test('routes without a literal keyword emit no phrase-on-page row', () => {
		const doc = build(runWithPages());
		expect(doc.rows.some((row) => row.kind === 'phrase-on-page' && row.route === '/redirect-me')).toBe(false);
	});
});
