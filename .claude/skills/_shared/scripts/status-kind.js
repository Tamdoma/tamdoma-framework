/**
 * status-kind.js — the one route-to-status-kind map. Plain CJS, no
 * imports, no fs/env: imported by generate-status-pages.mjs (kind of the
 * shared /thank-you and /form-error emission targets) and by the
 * page-data derivation (--kind status). Only the two authored status
 * routes map; /404 stays with STATUS_COPY seeding and offer thank_you_path
 * routes keep their literal kind.
 */
'use strict';

const STATUS_KINDS = {
  '/thank-you': 'thank-you',
  '/form-error': 'form-error',
};

// A route must carry its leading slash (writer manifest form); trailing
// slashes are trimmed so '/thank-you' and '/thank-you/' share the kind.
// Anything else — including a bare 'thank-you' — maps to null.
function statusKindForRoute(route) {
  if (typeof route !== 'string' || route === '') return null;
  const queryless = route.split('#')[0].split('?')[0];
  const trimmed = queryless.replace(/\/+$/, '') || '/';
  if (!trimmed.startsWith('/')) return null;
  return STATUS_KINDS[trimmed] ?? null;
}

module.exports = { STATUS_KINDS, statusKindForRoute };
