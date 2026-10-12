# Brief U3 — mpa-navigation fixture: emit snippet, mount on index + about

Worktree: /home/ivan/.akrogon/worktrees/framework/source-fields-u3

Prerequisite landed (already on the leaf branch you build from): the canonical
snippet `.claude/skills/_shared/libraries/formspark/source-fields.html` and the
committed red e2e tests in `e2e/form-archetype.spec.ts`.

## 1. Goal

Implement plan.md U3: the mpa-navigation fixture's `FormsparkForm.astro`
emits the canonical source-fields markup on every page that mounts it, and
`index.astro` + `about.astro` mount it so the capture script runs on every
page the committed tests land on.

## 2. Numbered acceptance criteria

1. `src/components/FormsparkForm.astro` emits, inside the `<form>`, the seven
   hidden inputs with the exact names `page_url`, `landing_url`, `utm_source`,
   `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`; `page_url`'s
   static `value` is `pageUrl(Astro.url.pathname, Astro.site,
   import.meta.env.BASE_URL, import.meta.env.PROD)` (the helper already in
   `src/scripts/page-url.ts`; for `/contact` it yields
   `http://localhost/contact`). The form tag gains `data-source-fields`.
   Immediately after the `</form>` it emits the snippet's `<script is:inline>`
   fill script verbatim from `source-fields.html` — copy the script body, do
   not re-derive it. In Astro use `<script is:inline>` so it is neither
   bundled nor hoisted.
2. `src/pages/index.astro` and `src/pages/about.astro` each mount
   `<FormsparkForm />` once (import it next to `ContactForm`; render it after
   `<ContactForm />` inside `<BaseLayout>`), mirroring production where every
   site page renders the provider form.
3. The five committed `source fields` e2e tests turn green and no existing
   test regresses: run `TMPDIR=/tmp bun run test:mpa-navigation` from the
   repo-root worktree (`/home/ivan/.akrogon/worktrees/framework/source-fields-u3`
   is a detached worktree of that repo — run inside this worktree, where
   package.json has the script). `TMPDIR=/tmp` is required: the default
   scratch path overflows Chromium's singleton-socket limit. The run is
   minutes-long (fixture install + astro build + specs + 14 gates).
4. Existing tests unchanged: `contact page carries static Formspark wiring`
   and `stubbed submit 302s` still pass alongside the new cases.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro` — the edit site.
- `.claude/skills/_shared/libraries/formspark/source-fields.html` — copy the script block verbatim.
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/page-url.ts` — the helper for `page_url`'s static value.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts` — the proofs; do not edit.
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/contact.astro` — mount pattern to mirror on index/about.

## 4. Change list and needed interfaces

Owns:
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro` (edit)
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/index.astro` (edit)
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/about.astro` (edit)

Interfaces (fixed): `data-source-fields` form marker; the seven names;
`sessionStorage` key `landing_url`; `%%PAGE_URL%%` resolves through
`pageUrl(...)` at build. Landing pages the tests visit: `/`, `/about`,
`/contact` — all three must carry the form + script after this unit.

Prerequisite: U1's snippet file exists on the base commit. Wave 2.

## 5. Do-not, reasons and exceptions

- Do not edit `e2e/form-archetype.spec.ts`, `mpa.spec.ts`, or any spec —
  planned tests are locked; a red one after your correct code is a mismatch.
- Do not edit `source-fields.html`, INDEX.md, or subroutine docs — U1/U2 own
  those.
- Do not mount the form on `thank-you`, `form-error`, or `404` — archetype
  pages exclude forms by design (nonindexable-archetypes gate).
- Do not add `data-source-fields` to `ContactForm` — it is a different
  (JS-intercepted) archetype; only the Formspark form carries the fields.
- Do not create new components or helpers — reuse `FormsparkForm` and
  `pageUrl`; YAGNI.
- Return a mismatch instead of widening scope; the only authorization is a
  revised brief from A.

Restated: edits outside the three owned files, and any test/doc changes,
return as mismatches with evidence; only a revised brief authorizes them.

## 6. Ordered steps

1. Read the snippet file, FormsparkForm.astro, page-url.ts, and contact.astro
   (AC1).
2. Edit FormsparkForm.astro: marker + seven inputs + `page_url` via
   `pageUrl(...)` + trailing `<script is:inline>` (AC1).
3. Edit index.astro and about.astro to mount it (AC2).
4. `TMPDIR=/tmp bun run test:mpa-navigation` — all specs and gates green
   (AC3-4). First run installs fixture deps; expect several minutes.
5. Run the changed-test command (section 7).

Advisory size: 3 files, under 15 turns.

## 7. Commands

```bash
AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

Fixture proof (AC3):
```bash
TMPDIR=/tmp bun run test:mpa-navigation
```

## 8. Done-when, evidence and report

ACs hold; `test:mpa-navigation` exits 0 with all `source fields` cases
passing; `test_changed` exit 0. Commit the three files with message
`feat(source-fields): emit source fields in mpa-navigation fixture` and
report the commit ID plus pasted tail of the playwright summary and gates line.

If the spec is red because a committed expectation is wrong (e.g. an exact URL
that cannot hold), return a mismatch naming the line and the smallest
correction — do not edit the spec.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
