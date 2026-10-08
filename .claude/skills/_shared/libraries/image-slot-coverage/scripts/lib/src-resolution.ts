import { existsSync, statSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import type { KnownExternalAllowlistEntry, LocalProvenanceException, MediaKind, SlotClassification, VideoBinding } from './types';

export interface SrcResolution {
  classification: SlotClassification;
  remediation_hint: string;
  normalized_src: string;
}

interface LocalSrc {
  path: string;
  normalized_src: string;
}

export function resolveSrc(src: string, pageFile: string, distPath: string, allowlist: KnownExternalAllowlistEntry[], localProvenanceExceptions: LocalProvenanceException[], mediaKind: MediaKind = 'image', binding?: VideoBinding): SrcResolution {
  const trimmed = src.trim();
  if (trimmed.length === 0) {
    return {
      classification: 'EMPTY',
      remediation_hint: mediaKind === 'video' ? videoEmptyHint(binding) : 'Render an img with a non-empty src for this image slot.',
      normalized_src: '',
    };
  }

  if (matchesAllowlist(trimmed, allowlist)) {
    return {
      classification: 'KNOWN_EXTERNAL',
      remediation_hint: `Known external ${mediaKind === 'video' ? 'video' : 'image'} source is allowlisted by handoff.`,
      normalized_src: '',
    };
  }

  if (trimmed.startsWith('//') || /^data:/i.test(trimmed) || /^javascript:/i.test(trimmed) || trimmed.includes('../') || trimmed.includes('..\\')) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: `Replace the unsafe ${mediaKind === 'video' ? 'video' : 'image'} src with a local built asset or typed allowlist entry.`,
      normalized_src: '',
    };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: `Add a typed known-external allowlist entry or provision the ${mediaKind === 'video' ? 'media' : 'image'} locally.`,
      normalized_src: '',
    };
  }

  const localSrc = resolveLocalSrc(trimmed, pageFile, distPath);
  if (localSrc.path.length === 0 || !existsSync(localSrc.path) || !statSync(localSrc.path).isFile()) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: `Provision the referenced ${mediaKind === 'video' ? 'media' : 'image'} into the build output or correct the rendered src.`,
      normalized_src: localSrc.normalized_src,
    };
  }

  if (isStandInSrc(localSrc, localProvenanceExceptions)) {
    return {
      classification: 'STAND_IN_SRC',
      remediation_hint: `Remove the stand-in ${mediaKind === 'video' ? 'media' : 'image'} and wire the approved asset.`,
      normalized_src: localSrc.normalized_src,
    };
  }

  return {
    classification: 'RESOLVED',
    remediation_hint: 'Resolved under built output.',
    normalized_src: localSrc.normalized_src,
  };
}

function videoEmptyHint(binding: VideoBinding | undefined): string {
  return binding === 'poster'
    ? 'Render a poster attribute for this video.'
    : 'Render a playback source (src or a source element) for this video.';
}

export function normalizeProvenanceSrc(src: string): string {
  return stripQueryAndHash(src.trim()).replace(/\\/g, '/').replace(/^\/+/, '');
}

function matchesAllowlist(src: string, allowlist: KnownExternalAllowlistEntry[]): boolean {
  return allowlist.some((entry) => {
    if (entry.type === 'prefix') return src.startsWith(entry.value);
    if (!/^https?:\/\//i.test(src)) return false;
    if (!URL.canParse(src)) return false;
    const url = new URL(src);
    return url.host === entry.value;
  });
}

function resolveLocalSrc(src: string, pageFile: string, distPath: string): LocalSrc {
  const cleaned = stripQueryAndHash(src);
  const distRoot = resolve(distPath);
  const candidate = cleaned.startsWith('/')
    ? resolve(distRoot, cleaned.replace(/^\/+/, ''))
    : resolve(dirname(pageFile), cleaned);
  const normalizedCandidate = candidate.replace(/\\/g, '/');
  const normalizedRoot = distRoot.replace(/\\/g, '/');
  const normalizedPrefix = normalizedRoot.endsWith('/') ? normalizedRoot : `${normalizedRoot}/`;
  if (normalizedCandidate !== normalizedRoot && !normalizedCandidate.startsWith(normalizedPrefix)) {
    return { path: '', normalized_src: normalizeProvenanceSrc(cleaned) };
  }
  return {
    path: candidate,
    normalized_src: normalizedCandidate === normalizedRoot
      ? ''
      : normalizedCandidate.slice(normalizedPrefix.length),
  };
}

function isStandInSrc(localSrc: LocalSrc, localProvenanceExceptions: LocalProvenanceException[]): boolean {
  const fileBasename = basename(localSrc.normalized_src).toLowerCase();
  if (fileBasename === 'placeholder.svg') return true;
  if (localProvenanceExceptions.some((entry) => entry.normalized_src === localSrc.normalized_src)) return false;
  return standInTokens(localSrc.normalized_src).some((token) => token === 'placeholder' || token === 'stock' || token === 'generic');
}

function standInTokens(normalizedSrc: string): string[] {
  return normalizedSrc.split('/').flatMap((segment) => {
    const extension = extname(segment);
    const stem = extension.length === 0 ? segment : segment.slice(0, -extension.length);
    return stem.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 0);
  });
}

function stripQueryAndHash(src: string): string {
  const queryIndex = src.indexOf('?');
  const hashIndex = src.indexOf('#');
  const boundaries = [queryIndex, hashIndex].filter((index) => index >= 0).sort((left, right) => left - right);
  return boundaries.length === 0 ? src : src.slice(0, boundaries[0]);
}
