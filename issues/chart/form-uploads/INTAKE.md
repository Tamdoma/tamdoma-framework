# Intake: form-uploads

## Scope
A declared drawing field produces a working R2 upload whose links reach the real Formspark submission with bounded storage exposure, forms without it unchanged. Separately, Botpoison loads under the generated CSP on every static site. One standalone issue, completion owner for #111, with the CSP leaf able to ship first.

Fold-in approved by operator 2026-10-15 ("1a | 2a |"): #246, a Formspark plus Botpoison form submits and redirects under the generated CSP.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#111
- GitHub: Tamdoma/tamdoma-framework#246
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#111
# Formspark file uploads via Cloudflare R2: conditional dev-build-astro subroutine (prototype + findings)

Source: Tamdoma/tamdoma-framework#111
URL: https://github.com/Tamdoma/tamdoma-framework/issues/111

Unverified intake.

## Observation

A consumer website (Stopsol, `local-business-website` blueprint) needs a quote form where clients attach technical drawings. The framework has no way to add file uploads to a Formspark form. The operator wants an additional dev-build-astro subroutine that runs only when a form needs file upload, with files stored in Cloudflare R2, because Cloudflare already hosts the sites.

Formspark does not store files. Per https://documentation.formspark.io/setup/file-uploads.html it stores a link: the file is uploaded to a third-party store and the resulting URL is submitted as a normal field. The docs name Uploadcare, Cloudinary, Filestack, Bunny Storage and S3 pre-signed URLs. R2 is not named but fits the same "submit a URL" model.

A working prototype was built and tested in the consumer session (code below). Findings:

- **F1. The prototype works end to end locally.** Architecture: one Worker with `main` + `assets` (`binding: ASSETS`, `run_worker_first: ["/api/*"]`) + an `r2_buckets` binding. `POST /api/upload` stores the raw request body in R2 under `YYYY-MM-DD/<uuid>/<sanitized-name>` and returns `{url, name, size}`. `GET /api/files/<key>` streams it back. The browser script uploads each picked file, then writes the returned links into one named hidden input. The file picker has no `name`, so no file bytes reach Formspark. Every other path still goes straight to static assets.
- **F2. It works with the existing static Botpoison flow unchanged.** The Botpoison SDK stays the only submitter (library rule `botpoison`). The Formspark POST is still `application/x-www-form-urlencoded` with exactly `ime, email, opis, crtezi, _botpoison`. The `no-raw-formdata` rule is not affected because the multipart-free upload goes to our Worker, not Formspark.
- **F3. Newline-joined links get changed in transit.** HTML form encoding turns `\n` into `\r\n` inside a hidden input value, so the value Formspark receives differs from what was set. The prototype joins links with a single space (URLs contain no spaces). This was caught by the test suite.
- **F4. The deploy skill is static-only by design, which blocks this.** `dev-cf-workers-deploy/scripts/deploy-core.ts` regenerates `wrangler.jsonc` from project config (`wranglerConfigFromProject` has only `name`, `compatibility_date`, `assets`). The only allowed `main` is the Lens review wrapper (`wranglerReviewConfigFromProject`, line ~554). go-live proves `static_config_proof: { main_absent: true, assets_binding_absent: true }` (line ~1662/1754). A hand-added `main` or `r2_buckets` gets overwritten, and go-live halts. Upload support therefore needs changes to `dev-cf-workers-deploy` and `_shared/libraries/cf-workers-deploy` (`renderWorkersStaticAssetsConfig`), not only a dev-build-astro subroutine.
- **F5. Review mode and an app Worker both want `main`.** In review mode, `kit/lens-review-worker.mjs` is `main` and forwards everything to `env.ASSETS.fetch`. With an upload Worker, either the review wrapper has to hand `/api/*` to the upload handler, or the upload handler has to wrap the review wrapper. Otherwise uploads can't be tested during client site review.
- **F6. The CSP is fine for same-origin uploads.** `arch-create-analytics-config/subroutines/output/security-hints.md` seeds `connect-src 'self'`, and the Worker is same-origin, so there's no CORS or extra CSP entry.
- **F7. Related existing gap, separate from uploads.** The same CSP render never adds `https://unpkg.com` to `script-src` (repo-wide grep: the only `unpkg` reference is the snippet in `_shared/libraries/formspark/INDEX.md`). Any site with `spam_protection: botpoison` and an enforced CSP would have the Botpoison script blocked, and possibly its API calls too (Botpoison API host not verified).
- **F8. Contracts that would need a new optional declaration.** `forms-config-v1` flags any unknown per-form field as `UNKNOWN_FIELD` (rule 5), so an upload marker (e.g. `file_upload: r2`) needs a schema addition. `validation/form-integration` has no upload checks. The Formspark library INDEX has no upload rule. The intake file `.spec/shared/business/integrations/form-access-key.txt` has no pinned shape. In this consumer it holds `form_id`, `botpoison_enabled`, `botpoison_public_key`.
- **F9. Not verified.** No real Cloudflare account was used. The tests ran against `wrangler dev` (4.54.0, the framework's pinned version) with local R2 simulation. Not tested: the real R2 bucket, custom domains, Workers Builds with `main` + bindings, the review wrapper combined with an app Worker, and a real Formspark submission.
- **F10. Abuse controls in the prototype, and what's missing.** It has a same-origin `Origin` check, an extension allowlist (pdf, jpg, jpeg, png, webp, dwg, dxf) enforced on both client and server, and a 15 MB cap on both sides (server checks both `content-length` and actual bytes). Stored Content-Type comes from a server-side map, never the client. Downloads are served as `attachment` with `nosniff`, `noindex` and `no-store`. Keys use a random UUID, so links can't be guessed but are public to anyone holding the link. It has no Turnstile/Botpoison check on the upload endpoint, no rate limit and no R2 lifecycle rule. Any script that fakes `Origin` can currently fill the bucket.

## Location

- Consumer: Stopsol (`Tamdoma/stopsol`), workspace `website`, blueprint `local-business-website`, currently in info-gathering.
- Framework surfaces: `dev-build-astro` (`subroutines/phases/page-assembly.md` step 6, which wires forms through `_shared/subroutines/forms/formspark.md`), `_shared/libraries/formspark/INDEX.md`, `_shared/schemas/forms-config.md`, `_shared/subroutines/validation/form-integration.md`, `dev-cf-workers-deploy` (`scripts/deploy-core.ts`, `kit/lens-review-worker.mjs`), `_shared/libraries/cf-workers-deploy`, `arch-create-analytics-config/subroutines/output/security-hints.md`.
- The quote form fields for this consumer are name/company, email, phone, a free-text project description, and drawing attachments (up to 5 files).

## Reproduction

Prototype layout (Wrangler 4.54.0, @playwright/test 1.63.0):

```
wrangler.jsonc        main + assets (ASSETS, run_worker_first ["/api/*"]) + r2_buckets (UPLOADS)
src/worker.ts         upload/download routes
public/index.html     static Formspark + Botpoison form with the upload block
public/upload.js      browser upload script
tests/upload.spec.ts  Playwright against `wrangler dev`, Botpoison stub copied from _shared/subroutines/validation/fixtures/formspark/
```

Run: `npm install && npx wrangler types && npx tsc -p . && npx playwright test`. The type-check passes, and all 10 tests pass:

1. Upload stores the file in R2 and serves the same bytes back as a PDF attachment with `nosniff`. The name `Tuš kabina Đurić.pdf` becomes `tus-kabina-djuric.pdf`.
2. Formspark receives the links through the Botpoison static flow, as url-encoded fields only, with no file bytes.
3. Submit stays disabled while an upload is in flight.
4. A network failure turns submit back on and reports the error.
5. The remove button drops the link from the submitted field.
6. The client rejects `.html` and files over 16 MB without sending a request.
7. The picker locks at the max file count (5).
8. The server returns 403 for a cross-origin request, 415 for `.html`/`.svg`, 413 for 15 MB + 1 byte, 400 for an empty file, 405 for the wrong method, and 404 for a missing key.
9. HTML disguised as `.pdf` is stored and served as a `application/pdf` attachment.
10. Static pages are still served by the assets binding.

Frequency: deterministic.

## Expected behavior

The operator's stated expectation: when a form's field mapping declares a file field, the build adds R2-backed upload wiring to the Formspark form. This should be a separate subroutine that doesn't run for forms without file fields. Deploy, validation and the forms declaration should accept the result. Forms without file fields should stay unchanged and static-only.

## Urgency

Medium. It blocks the drawing-attachment field on the Stopsol quote form. The workaround is to drop the attachment field and ask clients to call, or to use the Cloudinary unsigned-upload widget from the Formspark docs, which needs no Worker but adds a third-party account. The operator prefers Cloudflare. F7 (Botpoison script missing from the CSP) may affect every site already shipped with Botpoison and an enforced CSP.

<details><summary>Prototype source</summary>


`wrangler.jsonc`

```jsonc
{
  "name": "r2-upload-prototype",
  "main": "src/worker.ts",
  "compatibility_date": "2025-12-01",
  "assets": {
    "directory": "./public",
    "binding": "ASSETS",
    "run_worker_first": ["/api/*"]
  },
  "r2_buckets": [
    { "binding": "UPLOADS", "bucket_name": "form-uploads" }
  ]
}
```

`src/worker.ts`

```ts
type Env = {
  UPLOADS: R2Bucket;
  ASSETS: Fetcher;
};

type UploadResult = { url: string; name: string; size: number };
type UploadError = { error: string; code: 'METHOD' | 'ORIGIN' | 'NAME' | 'TYPE' | 'SIZE' | 'EMPTY' | 'NOT_FOUND' };

const MAX_BYTES: number = 15 * 1024 * 1024;
const UPLOAD_PATH = '/api/upload';
const FILES_PREFIX = '/api/files/';

// Stored Content-Type comes from this map, never from the client, so an upload can never be served as HTML or script.
const ALLOWED_TYPES: ReadonlyMap<string, string> = new Map([
  ['pdf', 'application/pdf'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
  ['dwg', 'application/acad'],
  ['dxf', 'application/dxf'],
]);

const json = (body: UploadResult | UploadError, status: number): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const fail = (code: UploadError['code'], error: string, status: number): Response => json({ error, code }, status);

const safeFileName = (raw: string): string =>
  raw
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'dj')
    .replace(/Đ/g, 'Dj')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(-80);

const extensionOf = (name: string): string => name.slice(name.lastIndexOf('.') + 1);

const handleUpload = async (request: Request, env: Env): Promise<Response> => {
  const url: URL = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) {
    return fail('ORIGIN', 'Upload must come from this site', 403);
  }
  const declaredLength: number = Number(request.headers.get('content-length'));
  if (declaredLength > MAX_BYTES) {
    return fail('SIZE', `File is larger than ${MAX_BYTES} bytes`, 413);
  }
  const name: string = safeFileName(decodeURIComponent(request.headers.get('x-file-name') ?? ''));
  if (!name.includes('.')) {
    return fail('NAME', 'Missing or invalid X-File-Name header', 400);
  }
  const contentType: string | undefined = ALLOWED_TYPES.get(extensionOf(name));
  if (!contentType) {
    return fail('TYPE', `File type .${extensionOf(name)} is not allowed`, 415);
  }
  const body: ArrayBuffer = await request.arrayBuffer();
  if (body.byteLength === 0) {
    return fail('EMPTY', 'File is empty', 400);
  }
  if (body.byteLength > MAX_BYTES) {
    return fail('SIZE', `File is larger than ${MAX_BYTES} bytes`, 413);
  }
  const key = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}/${name}`;
  await env.UPLOADS.put(key, body, { httpMetadata: { contentType } });
  return json({ url: `${url.origin}${FILES_PREFIX}${key}`, name, size: body.byteLength }, 201);
};

const handleDownload = async (key: string, env: Env): Promise<Response> => {
  const object: R2ObjectBody | null = await env.UPLOADS.get(key);
  if (!object) {
    return fail('NOT_FOUND', 'File not found', 404);
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('content-disposition', `attachment; filename="${key.slice(key.lastIndexOf('/') + 1)}"`);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-robots-tag', 'noindex');
  headers.set('cache-control', 'private, no-store');
  return new Response(object.body, { headers });
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === UPLOAD_PATH) {
      return request.method === 'POST' ? handleUpload(request, env) : fail('METHOD', 'Use POST', 405);
    }
    if (pathname.startsWith(FILES_PREFIX)) {
      return request.method === 'GET'
        ? handleDownload(decodeURIComponent(pathname.slice(FILES_PREFIX.length)), env)
        : fail('METHOD', 'Use GET', 405);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
```

`public/upload.js`

```js
// Uploads selected files to the same-origin R2 Worker and writes the returned
// links into one named hidden field, so Formspark receives links, not files.
const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'dwg', 'dxf'];

for (const root of document.querySelectorAll('[data-file-upload]')) {
  const form = root.closest('form');
  const picker = root.querySelector('input[type="file"]');
  const field = root.querySelector('input[type="hidden"]');
  const list = root.querySelector('[data-upload-list]');
  const status = root.querySelector('[data-upload-status]');
  const submit = form.querySelector('button[type="submit"]');
  const endpoint = root.dataset.endpoint;
  const maxFiles = Number(root.dataset.maxFiles);
  const links = [];
  let pending = 0;

  const render = () => {
    field.value = links.map((l) => l.url).join(' ');
    list.replaceChildren(
      ...links.map((link, i) => {
        const li = document.createElement('li');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Ukloni';
        remove.addEventListener('click', () => {
          links.splice(i, 1);
          render();
        });
        li.append(`${link.name} `, remove);
        return li;
      }),
    );
    submit.disabled = pending > 0;
    picker.disabled = links.length + pending >= maxFiles;
  };

  const upload = async (file) => {
    const ext = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase();
    if (!ALLOWED.includes(ext)) {
      status.textContent = `${file.name}: tip fajla nije dozvoljen.`;
      return;
    }
    if (file.size > MAX_BYTES) {
      status.textContent = `${file.name}: fajl je veći od 15 MB.`;
      return;
    }
    pending += 1;
    render();
    status.textContent = `Otpremanje: ${file.name}...`;
    // finally keeps submit from staying disabled when the network request itself rejects.
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'x-file-name': encodeURIComponent(file.name) },
        body: file,
      });
      const result = await response.json();
      if (response.ok) {
        links.push(result);
        status.textContent = `Otpremljeno: ${file.name}`;
      } else {
        status.textContent = `${file.name}: ${result.error}`;
      }
    } finally {
      pending -= 1;
      render();
    }
  };

  picker.addEventListener('change', () => {
    const files = [...picker.files].slice(0, maxFiles - links.length - pending);
    picker.value = '';
    files.forEach(upload);
  });
}
```

`public/index.html`

```html
<!doctype html>
<html lang="sr">
<head>
<meta charset="utf-8">
<title>R2 upload fixture</title>
<script src="https://unpkg.com/@botpoison/browser" async></script>
<script src="/upload.js" type="module"></script>
</head>
<body>
<!-- Static Formspark + Botpoison wiring per forms/formspark. The file picker has no name, so no file bytes reach Formspark. -->
<form action="https://submit-form.com/test-form-id" method="POST" data-botpoison-public-key="test-public-key">
<label>Ime i prezime <input name="ime" required></label>
<label>E-mail <input name="email" type="email" required></label>
<label>Opis <textarea name="opis"></textarea></label>
<div data-file-upload data-endpoint="/api/upload" data-max-files="5">
  <label>Crteži (PDF, JPG, PNG, WEBP, DWG, DXF, do 15 MB)
    <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf">
  </label>
  <input type="hidden" name="crtezi" value="">
  <ul data-upload-list></ul>
  <p data-upload-status role="status" aria-live="polite"></p>
</div>
<button type="submit">Pošaljite zahtev</button>
</form>
</body>
</html>
```

`tests/upload.spec.ts`

```ts
import { test, expect } from '@playwright/test';
import type { Page, Request, APIResponse } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const stub: string = fs
  .readFileSync(path.join(import.meta.dirname, 'botpoison-stub.mjs'), 'utf8')
  .replace(/^export\s+default\s+.*$/m, '');
const ORIGIN = 'http://127.0.0.1:8787';
const PDF: Buffer = Buffer.from('%PDF-1.4\n% test drawing\n%%EOF\n');

type Captured = { submissions: Request[] };

async function setup(page: Page): Promise<Captured> {
  const captured: Captured = { submissions: [] };
  await page.route('**/unpkg.com/@botpoison/browser**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: stub }),
  );
  await page.route('**/submit-form.com/**', async (route) => {
    captured.submissions.push(route.request());
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Submission received (stub)</h1>' });
  });
  await page.goto('/');
  return captured;
}

const pick = (page: Page, files: Array<{ name: string; mimeType: string; buffer: Buffer }>): Promise<void> =>
  page.setInputFiles('input[type="file"]', files);

const linksIn = async (page: Page): Promise<string[]> =>
  (await page.inputValue('input[name="crtezi"]')).split(' ').filter((l) => l.length > 0);

const rawUpload = (page: Page, name: string, body: Buffer, origin: string): Promise<APIResponse> =>
  page.request.post('/api/upload', { headers: { origin, 'x-file-name': encodeURIComponent(name) }, data: body });

test('upload stores file in R2 and serves it back as a safe attachment', async ({ page }) => {
  await setup(page);
  await pick(page, [{ name: 'Tuš kabina Đurić.pdf', mimeType: 'application/pdf', buffer: PDF }]);
  await expect(page.locator('[data-upload-list] li')).toHaveCount(1);
  const [link] = await linksIn(page);
  expect(link).toMatch(/^http:\/\/127\.0\.0\.1:8787\/api\/files\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\/tus-kabina-djuric\.pdf$/);
  const download: APIResponse = await page.request.get(link);
  expect(download.status()).toBe(200);
  expect(Buffer.compare(await download.body(), PDF)).toBe(0);
  expect(download.headers()['content-type']).toBe('application/pdf');
  expect(download.headers()['content-disposition']).toContain('attachment');
  expect(download.headers()['x-content-type-options']).toBe('nosniff');
});

test('Formspark receives links through the Botpoison static flow, never file bytes', async ({ page }) => {
  const captured: Captured = await setup(page);
  await page.fill('input[name="ime"]', 'Marko Test');
  await page.fill('input[name="email"]', 'marko@example.com');
  await pick(page, [
    { name: 'plan-a.pdf', mimeType: 'application/pdf', buffer: PDF },
    { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('png-bytes') },
  ]);
  await expect(page.locator('[data-upload-list] li')).toHaveCount(2);
  const links: string[] = await linksIn(page);
  await Promise.all([page.waitForURL('**/submit-form.com/**'), page.click('button[type="submit"]')]);
  expect(captured.submissions.length).toBe(1);
  const body: URLSearchParams = new URLSearchParams(captured.submissions[0].postData() ?? '');
  expect(captured.submissions[0].headers()['content-type']).toBe('application/x-www-form-urlencoded');
  expect(body.get('crtezi')?.split(' ').sort()).toEqual([...links].sort());
  expect(body.get('_botpoison')).toBe('stub-solution-123');
  expect([...body.keys()].sort()).toEqual(['_botpoison', 'crtezi', 'email', 'ime', 'opis']);
});

test('submit stays disabled while an upload is in flight', async ({ page }) => {
  await setup(page);
  let release: () => void = () => {};
  const gate: Promise<void> = new Promise((resolve) => (release = resolve));
  await page.route('**/api/upload', async (route) => {
    await gate;
    await route.continue();
  });
  await pick(page, [{ name: 'spor.pdf', mimeType: 'application/pdf', buffer: PDF }]);
  await expect(page.locator('button[type="submit"]')).toBeDisabled();
  release();
  await expect(page.locator('button[type="submit"]')).toBeEnabled();
  expect(await linksIn(page)).toHaveLength(1);
});

test('network failure re-enables submit and reports the error', async ({ page }) => {
  await setup(page);
  await page.route('**/api/upload', (route) => route.abort('failed'));
  await pick(page, [{ name: 'pad.pdf', mimeType: 'application/pdf', buffer: PDF }]);
  await expect(page.locator('button[type="submit"]')).toBeEnabled();
  expect(await linksIn(page)).toHaveLength(0);
});

test('remove button drops the link from the submitted field', async ({ page }) => {
  await setup(page);
  await pick(page, [
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: PDF },
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: PDF },
  ]);
  await expect(page.locator('[data-upload-list] li')).toHaveCount(2);
  await page.locator('[data-upload-list] li button').first().click();
  expect(await linksIn(page)).toHaveLength(1);
});

test('client rejects disallowed types and oversize files without uploading', async ({ page }) => {
  await setup(page);
  const uploads: Request[] = [];
  page.on('request', (r) => r.url().endsWith('/api/upload') && uploads.push(r));
  await pick(page, [{ name: 'napad.html', mimeType: 'text/html', buffer: Buffer.from('<script>alert(1)</script>') }]);
  await expect(page.locator('[data-upload-status]')).toContainText('nije dozvoljen');
  await pick(page, [{ name: 'veliki.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(16 * 1024 * 1024) }]);
  await expect(page.locator('[data-upload-status]')).toContainText('15 MB');
  expect(uploads).toHaveLength(0);
});

test('picker locks at max files', async ({ page }) => {
  await setup(page);
  const six = Array.from({ length: 6 }, (_, i) => ({ name: `f${i}.pdf`, mimeType: 'application/pdf', buffer: PDF }));
  await pick(page, six);
  await expect(page.locator('[data-upload-list] li')).toHaveCount(5);
  await expect(page.locator('input[type="file"]')).toBeDisabled();
});

test('server rejects cross-origin, bad type, oversize, empty, and wrong method', async ({ page }) => {
  await page.goto('/');
  expect((await rawUpload(page, 'x.pdf', PDF, 'https://evil.example')).status()).toBe(403);
  expect((await rawUpload(page, 'x.html', Buffer.from('<p>'), ORIGIN)).status()).toBe(415);
  expect((await rawUpload(page, 'x.svg', Buffer.from('<svg/>'), ORIGIN)).status()).toBe(415);
  expect((await rawUpload(page, 'x.pdf', Buffer.alloc(15 * 1024 * 1024 + 1), ORIGIN)).status()).toBe(413);
  expect((await rawUpload(page, 'x.pdf', Buffer.alloc(0), ORIGIN)).status()).toBe(400);
  expect((await page.request.get('/api/upload')).status()).toBe(405);
  expect((await page.request.get('/api/files/2026-01-01/nope/x.pdf')).status()).toBe(404);
});

test('HTML disguised as PDF is stored and served as a PDF attachment', async ({ page }) => {
  await page.goto('/');
  const res: APIResponse = await rawUpload(page, 'trik.pdf', Buffer.from('<script>alert(1)</script>'), ORIGIN);
  expect(res.status()).toBe(201);
  const served: APIResponse = await page.request.get((await res.json()).url);
  expect(served.headers()['content-type']).toBe('application/pdf');
  expect(served.headers()['content-disposition']).toContain('attachment');
});

test('static pages are still served by the assets binding', async ({ page }) => {
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  expect(await page.locator('form').getAttribute('action')).toBe('https://submit-form.com/test-form-id');
});
```

`playwright.config.ts`

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8787', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx wrangler dev --port 8787 --ip 127.0.0.1 --persist-to .wrangler/test-state',
    url: 'http://127.0.0.1:8787/',
    reuseExistingServer: false,
    timeout: 60 * 1000,
  },
});
```

</details>

## Source: Tamdoma/tamdoma-framework#246
# CSP write-policy: forms.yaml contributions miss the Botpoison API host and the post-submit redirect origin

Source: Tamdoma/tamdoma-framework#246
URL: https://github.com/Tamdoma/tamdoma-framework/issues/246

Unverified intake.

## Observation
The CSP generated from a forms.yaml with a Formspark + Botpoison entry breaks form submission. There are two gaps:

1. connect-src gets only `https://unpkg.com`. The Botpoison browser SDK (`https://unpkg.com/@botpoison/browser`) calls `https://api.botpoison.com`, so the challenge request is blocked and Formspark rejects every submission as spam.
2. form-action gets only `https://submit-form.com`. The form's `_redirect` and `_error` point back to the site's own `/thank-you/` and `/form-error/`, and Chrome enforces form-action on the post-submit redirect, so the success page is blocked.

The code comment in formsContributions reads "no dedicated Botpoison API host is declared (INTAKE F7)".

## Location
- Script: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, function `formsContributions`.
- Project: archival-aesthetics, observed 2026-10-13.
- Input: `--forms .spec/workspaces/website/deliverables/development/forms/forms.yaml`, with one entry: action `https://submit-form.com/E9WZ5aS2s`, spam_protection `botpoison`.

## Reproduction
1. Run write-policy.ts with `--forms` pointing at a forms-config-v1 file that has one Formspark entry with `spam_protection: botpoison`.
2. Inspect connect-src and form-action in the generated `public/_headers`.

## Expected behavior
The forms contributions include `https://api.botpoison.com` in connect-src and the site origin (or `'self'`) in form-action.

## Urgency
Every form submission on a site built with the generated CSP fails.

Workaround used: two project embed notes.
- `website/csp-embeds/botpoison-api.json`: `{source https://api.botpoison.com, kind fetch}`
- `website/csp-embeds/form-redirect-site.json`: `{source <site origin>, kind form}`. This one hardcodes the staging origin, because embed notes cannot express `'self'`.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Agent findings
- (A,B) `runtime: static` cannot carry a Worker. Prep and go-live regenerate static config (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1852-1857,3034-3038`). The seed's "only allowed main is Lens" is stale: merged `runtime: emdash` renders main plus R2 (`scripts/libraries/emdash-profile.ts:35,93-118`, lock `issues/open/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md:7`).
- (A,B) The unnamed file picker conflicts with required Formspark rule `named-inputs` (`.claude/skills/_shared/libraries/formspark/INDEX.md:36-41`). forms.yaml has no upload field (`_shared/schemas/forms-config.md:33-46,76`), single writer (`issues/closed/forms-declaration-route/forms-declaration-route/design.md:7`).
- (A,B) Botpoison CSP defect: `arch-create-analytics-config/subroutines/output/security-hints.md` never adds unpkg, and `_headers` ships an enforced CSP (`deploy-core.ts:1232-1281`). Botpoison API host unmeasured.
- (A) page-assembly never passes `field_mapping` (`dev-build-astro/subroutines/phases/page-assembly.md:200`). Wrangler pin is 4.143.1. Shared renderer `_shared/libraries/cf-workers-deploy/index.ts:94-113` also serves Pages and shutdown.
- (B) Satellite contact forms send nowhere by lock (`issues/closed/publisher-identity-contact/contact-page/design.md:8`). Static Botpoison stays the only submitter (`issues/closed/formspark-static-lead/ajax-mode-retirement/design.md:7`).
- Operation proofs before handoff (A,B): real R2 bucket, Workers deploy with main plus bindings, real Formspark submission, Botpoison API origin.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).

Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #246 (A,B,C): `csp/scripts/write-policy.ts:136-143` grants form-action only the action origin, `:148-159` grants unpkg for script and connect, and the baseline (`:41-46`) has no same-origin form-action (B,C). Add the Botpoison API host to connect-src and same-origin to form-action for declared forms (B,C).
- unpkg is already allowed on main (`write-policy.ts:48`, BOTPOISON_ORIGIN), so the botpoison-csp CDN-versus-self-host question is partly overtaken (A).
- The browser proof must cover the challenge and the real redirect, not only the header text (B). The csp-authority live-origins lock holds, since same-origin and api.botpoison.com are live origins for a Botpoison form (A).
