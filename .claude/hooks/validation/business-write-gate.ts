import * as fs from 'fs';
import * as path from 'path';
import { formatInvalidSelection, getCurrentPhaseActor } from '../infrastructure/phase-actor';
import type { PhaseActorResult, PhaseActorResolution } from '../infrastructure/phase-actor';
import { BUSINESS_RECORD_AMEND_SKILL, BUSINESS_RECORD_LANE_SKILL, claimCreateOnlyBusinessOutput, matchAmendBusinessOutput, matchCreateOnlyBusinessOutput, matchDeclaredBusinessOutput } from '../infrastructure/hook-state';
import { businessDir, normalizeRepoRelative, repoRoot, rootSpecDir } from '../infrastructure/paths';
import type { ProducesEntry } from '../types/contracts';
export type BusinessRealPathStatus = 'outside-root' | 'inside-root' | 'inside-from-client' | 'rejected';
export interface BusinessRealPathResult {
  status: BusinessRealPathStatus;
  normalized: string;
  absolutePath: string | null;
  realPath: string | null;
  reason: string | null;
}
export type BusinessPhasePermission = { status: 'info-gathering'; phase: PhaseActorResult } | { status: 'project-init'; phase: PhaseActorResult } | { status: 'invalid-selection'; resolution: Extract<PhaseActorResolution, { status: 'invalid-selection' }> } | { status: 'denied'; phaseName: string | null; reason: string };
export interface DecideBusinessWriteInput {
  filePath: string;
  operation: 'Write' | 'Edit';
  targetExists?: boolean;
  content?: string | null;
  agentId: string | null;
}
export type DeclaredBusinessPathClass = 'declared' | 'invalid' | 'undeclared';
export type DecideBusinessWriteResult = { allowed: true; reason: 'not-business' | 'declared-business-output' | 'info-gathering' | 'project-init-blank' | 'project-init' } | { allowed: false; type: 'user-phase-write' | 'extension-selection-invalid'; message: string; phase: BusinessPhasePermission };
function slash(p: string): string {
  const bs: string = String.fromCharCode(92);
  return p.split(bs).join('/');
}
function stripEnd(s: string): string {
  let out: string = s;
  while (out.length > 0 && out.charAt(out.length - 1) === '/') {
    out = out.slice(0, out.length - 1);
  }
  return out;
}
function joinSpecOrRepo(normalized: string): string {
  if (normalized === '.spec' || normalized.startsWith('.spec/')) {
    const rest: string = normalized === '.spec' ? '' : normalized.slice(6);
    if (rest === '') {
      return rootSpecDir();
    }
    return path.join(rootSpecDir(), rest);
  }
  return path.join(repoRoot(), normalized);
}
function toAbsolute(filePath: string, normalized: string): string {
  const withSlashes: string = slash(filePath);
  const repoRootSlash: string = stripEnd(slash(repoRoot()));
  const specRootSlash: string = stripEnd(slash(rootSpecDir()));
  const isAbs: boolean = path.isAbsolute(filePath);
  if (isAbs) {
    if (withSlashes === '/.spec' || withSlashes.startsWith('/.spec/')) {
      return joinSpecOrRepo(normalized);
    }
    const lower: string = withSlashes.toLowerCase();
    const repoLower: string = repoRootSlash.toLowerCase();
    const specLower: string = specRootSlash.toLowerCase();
    if (lower === repoLower || lower.startsWith(repoLower + '/')) {
      return filePath;
    }
    if (lower === specLower || lower.startsWith(specLower + '/')) {
      return filePath;
    }
    return filePath;
  }
  return joinSpecOrRepo(normalized);
}
function nearestParent(abs: string): string | null {
  let cur: string = abs;
  for (let i: number = 0; i < 100; i++) {
    try {
      if (fs.existsSync(cur)) {
        return cur;
      }
    } catch {
      return null;
    }
    const parent: string = path.dirname(cur);
    if (parent === cur) {
      return null;
    }
    cur = parent;
  }
  return null;
}
function walkBase(base: string, rel: string): boolean {
  const parts: string[] = rel.split(path.sep).filter(function (p: string): boolean {
    return p !== '' && p !== '.';
  });
  let cur: string = base;
  for (const part of parts) {
    cur = path.join(cur, part);
    try {
      if (fs.lstatSync(cur).isSymbolicLink()) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}
function hasSymlink(abs: string): boolean {
  const bases: string[] = [repoRoot(), rootSpecDir()];
  for (const base of bases) {
    if (abs === base) {
      return false;
    }
    const rel: string = path.relative(base, abs);
    if (rel !== '' && rel.startsWith('..') === false && path.isAbsolute(rel) === false) {
      return walkBase(base, rel);
    }
  }
  const parts: string[] = abs.split(path.sep).filter(function (p: string): boolean {
    return p !== '';
  });
  let cur: string = path.sep;
  for (const part of parts) {
    cur = path.join(cur, part);
    try {
      if (fs.lstatSync(cur).isSymbolicLink()) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}
export function resolveBusinessRealPath(filePath: string): BusinessRealPathResult {
  const withSlashes: string = slash(filePath);
  const raw: string = normalizeRepoRelative(filePath);
  if (raw === '') {
    return { status: 'outside-root', normalized: '', absolutePath: null, realPath: null, reason: null };
  }
  const normalized: string = path.posix.normalize(raw);
  const businessRoot: string = path.posix.normalize(normalizeRepoRelative(businessDir()));
  const fromClientRoot: string = businessRoot + '/from-client';
  const isBusiness: boolean = normalized === businessRoot || normalized.startsWith(businessRoot + '/');
  const spellingClaimsBusiness: boolean = raw === businessRoot || raw.startsWith(businessRoot + '/') || (raw.startsWith(businessRoot) && raw.charAt(businessRoot.length) !== '/');
  if (spellingClaimsBusiness || isBusiness) {
    const segs: string[] = withSlashes.split('/');
    if (segs.indexOf('..') >= 0) {
      return { status: 'rejected', normalized: normalized, absolutePath: null, realPath: null, reason: 'parent-segment' };
    }
    if (isBusiness === false) {
      const absEscape: string = toAbsolute(filePath, normalized);
      const reason: string = normalized.startsWith(businessRoot) ? 'root-lookalike' : 'realpath-escape';
      return { status: 'rejected', normalized: normalized, absolutePath: absEscape, realPath: null, reason: reason };
    }
  }
  if (isBusiness === false && normalized.startsWith(businessRoot)) {
    const absLook: string = toAbsolute(filePath, normalized);
    return { status: 'rejected', normalized: normalized, absolutePath: absLook, realPath: null, reason: 'root-lookalike' };
  }
  if (isBusiness === false) {
    const absOut: string = toAbsolute(filePath, normalized);
    try {
      if (hasSymlink(absOut)) {
        const par: string | null = nearestParent(absOut);
        if (par !== null) {
          try {
            const rp: string = fs.realpathSync(par);
            const nr: string = path.posix.normalize(normalizeRepoRelative(rp));
            if (nr === businessRoot || nr.startsWith(businessRoot + '/')) {
              return { status: 'rejected', normalized: normalized, absolutePath: absOut, realPath: rp, reason: 'alias-outside-root' };
            }
          } catch {
            return { status: 'rejected', normalized: normalized, absolutePath: absOut, realPath: null, reason: 'alias-outside-root' };
          }
        }
      } else if (fs.existsSync(absOut)) {
        try {
          const rt: string = fs.realpathSync(absOut);
          const nt: string = path.posix.normalize(normalizeRepoRelative(rt));
          if (nt === businessRoot || nt.startsWith(businessRoot + '/')) {
            return { status: 'rejected', normalized: normalized, absolutePath: absOut, realPath: rt, reason: 'alias-outside-root' };
          }
        } catch {
          return { status: 'outside-root', normalized: normalized, absolutePath: absOut, realPath: null, reason: null };
        }
      } else {
        const par2: string | null = nearestParent(absOut);
        if (par2 !== null) {
          try {
            const rp2: string = fs.realpathSync(par2);
            const nr2: string = path.posix.normalize(normalizeRepoRelative(rp2));
            if (nr2 === businessRoot || nr2.startsWith(businessRoot + '/')) {
              return { status: 'rejected', normalized: normalized, absolutePath: absOut, realPath: rp2, reason: 'alias-outside-root' };
            }
          } catch {
            return { status: 'outside-root', normalized: normalized, absolutePath: absOut, realPath: null, reason: null };
          }
        }
      }
    } catch {
      return { status: 'outside-root', normalized: normalized, absolutePath: absOut, realPath: null, reason: null };
    }
    return { status: 'outside-root', normalized: normalized, absolutePath: absOut, realPath: null, reason: null };
  }
  const abs: string = toAbsolute(filePath, normalized);
  if (hasSymlink(abs)) {
    return { status: 'rejected', normalized: normalized, absolutePath: abs, realPath: null, reason: 'symlink-component' };
  }
  const isFc: boolean = normalized === fromClientRoot || normalized.startsWith(fromClientRoot + '/');
  let real: string | null = null;
  try {
    if (fs.existsSync(abs)) {
      real = fs.realpathSync(abs);
    }
  } catch {
    real = null;
  }
  if (real !== null) {
    try {
      const nr: string = path.posix.normalize(normalizeRepoRelative(real));
      if (nr !== businessRoot && nr.startsWith(businessRoot + '/') === false) {
        return { status: 'rejected', normalized: normalized, absolutePath: abs, realPath: real, reason: 'realpath-escape' };
      }
      if (nr === fromClientRoot || nr.startsWith(fromClientRoot + '/')) {
        return { status: 'inside-from-client', normalized: normalized, absolutePath: abs, realPath: real, reason: null };
      }
    } catch {
      real = null;
    }
  }
  if (isFc) {
    return { status: 'inside-from-client', normalized: normalized, absolutePath: abs, realPath: real, reason: null };
  }
  return { status: 'inside-root', normalized: normalized, absolutePath: abs, realPath: real, reason: null };
}
export function classifyDeclaredBusinessPath(rawPath: string, produces: ProducesEntry[] | null, skillName?: string): DeclaredBusinessPathClass {
  const pr: BusinessRealPathResult = resolveBusinessRealPath(rawPath);
  const businessRoot: string = path.posix.normalize(normalizeRepoRelative(businessDir()));
  if (rawPath.endsWith('/') || pr.status !== 'inside-root' || pr.normalized === businessRoot) {
    return 'invalid';
  }
  if (skillName === BUSINESS_RECORD_LANE_SKILL || skillName === BUSINESS_RECORD_AMEND_SKILL) {
    return 'declared';
  }
  const declared: boolean = (produces ?? []).some(function (entry: ProducesEntry): boolean {
    return entry.output_path_pattern !== undefined && path.posix.normalize(normalizeRepoRelative(entry.output_path_pattern)) === pr.normalized;
  });
  return declared ? 'declared' : 'undeclared';
}
export function resolveBusinessPhasePermission(): BusinessPhasePermission {
  const r: PhaseActorResolution = getCurrentPhaseActor();
  if (r.status === 'invalid-selection') {
    return { status: 'invalid-selection', resolution: r };
  }
  if (r.status === 'unavailable') {
    return { status: 'denied', phaseName: null, reason: r.reason };
  }
  const v: PhaseActorResult | null = r.value;
  if (v === null) {
    return { status: 'denied', phaseName: null, reason: 'no-current-phase' };
  }
  if (v.phase === 'info-gathering') {
    return { status: 'info-gathering', phase: v };
  }
  if (v.phase === 'project-init') {
    return { status: 'project-init', phase: v };
  }
  return { status: 'denied', phaseName: v.phase, reason: 'phase' };
}
function describePhase(p: BusinessPhasePermission): string {
  if (p.status === 'info-gathering') {
    return 'Phase info-gathering';
  }
  if (p.status === 'project-init') {
    return 'Phase project-init';
  }
  if (p.status === 'denied') {
    if (p.phaseName !== null) {
      return 'Phase ' + p.phaseName;
    }
    return 'No current phase (' + p.reason + ')';
  }
  return 'Invalid selection';
}
function suffix(): string {
  return 'Business writes open only during info-gathering (plus blank-template writes during project-init).';
}
const PHOTO_INTAKE_TREE_ROOT = '.spec/shared/business/media/web/photos';
const PHOTO_INTAKE_MAP_PATH = '.spec/shared/business/media/web/photo-map.json';
function isPhotoIntakeOutputPath(normalized: string): boolean {
  return normalized === PHOTO_INTAKE_MAP_PATH || normalized === PHOTO_INTAKE_TREE_ROOT || normalized.startsWith(PHOTO_INTAKE_TREE_ROOT + '/');
}
function isPhotoIntakeWriteContext(): boolean {
  return matchDeclaredBusinessOutput(PHOTO_INTAKE_MAP_PATH) || matchDeclaredBusinessOutput(PHOTO_INTAKE_TREE_ROOT);
}
const VIDEO_INTAKE_TREE_ROOT = '.spec/shared/business/media/web/videos';
const VIDEO_INTAKE_MAP_PATH = '.spec/shared/business/media/web/video-map.json';
const VIDEO_INTAKE_USES_PATH = '.spec/shared/business/media/video-uses.json';
function isVideoIntakeOutputPath(normalized: string): boolean {
  return normalized === VIDEO_INTAKE_MAP_PATH || normalized === VIDEO_INTAKE_USES_PATH || normalized === VIDEO_INTAKE_TREE_ROOT || normalized.startsWith(VIDEO_INTAKE_TREE_ROOT + '/');
}
function isVideoIntakeWriteContext(): boolean {
  return matchDeclaredBusinessOutput(VIDEO_INTAKE_MAP_PATH) || matchDeclaredBusinessOutput(VIDEO_INTAKE_TREE_ROOT) || matchDeclaredBusinessOutput(VIDEO_INTAKE_USES_PATH);
}
// The business record lane admits a declared path once: a Write to a missing
// file is allowed and the create is claimed on the window, so a repeat Write
// or any Edit denies as a non-create.
function decideRecordLaneWrite(input: DecideBusinessWriteInput, pr: BusinessRealPathResult, phase: BusinessPhasePermission): DecideBusinessWriteResult {
  const exists: boolean = pr.absolutePath !== null && fs.existsSync(pr.absolutePath);
  if (input.operation === 'Write' && !exists && claimCreateOnlyBusinessOutput(pr.normalized)) {
    return { allowed: true, reason: 'declared-business-output' };
  }
  const detail: string = input.operation === 'Write'
    ? 'the record file already exists or this lane already admitted its create'
    : 'only a Write to a missing record file is a create';
  return {
    allowed: false,
    type: 'user-phase-write',
    message: '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ': business record lane records are create-only (' + detail + '). ' + suffix() + ' path=' + pr.normalized,
    phase: phase
  };
}
// The amend lane admits a declared path for Edit-only changes: a worker's
// Edit to a file that already exists is allowed; every other operation on
// that list denies here and never reaches info-gathering.
function decideAmendLaneWrite(input: DecideBusinessWriteInput, pr: BusinessRealPathResult, phase: BusinessPhasePermission): DecideBusinessWriteResult {
  const exists: boolean = pr.absolutePath !== null && fs.existsSync(pr.absolutePath);
  if (input.operation === 'Edit' && exists) {
    return { allowed: true, reason: 'declared-business-output' };
  }
  const detail: string = input.operation === 'Edit'
    ? 'the record file does not exist'
    : 'the amend lane admits Edit only';
  return {
    allowed: false,
    type: 'user-phase-write',
    message: '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ': business record amend records are edit-only (' + detail + '). ' + suffix() + ' path=' + pr.normalized,
    phase: phase
  };
}

export function decideBusinessWrite(input: DecideBusinessWriteInput): DecideBusinessWriteResult {
  const filePath: string = input.filePath;
  const operation: string = input.operation;
  const pr: BusinessRealPathResult = resolveBusinessRealPath(filePath);
  if (pr.status === 'outside-root') {
    return { allowed: true, reason: 'not-business' };
  }
  const phase: BusinessPhasePermission = resolveBusinessPhasePermission();
  if (phase.status === 'invalid-selection') {
    const m0: string = formatInvalidSelection(phase.resolution);
    return { allowed: false, type: 'extension-selection-invalid', message: '[tamdoma][BLOCK][extension-selection-invalid] ' + m0 + ' path=' + filePath, phase: phase };
  }
  if (pr.status === 'rejected') {
    const detail: string = pr.reason === null ? 'rejected' : pr.reason;
    const msg: string = '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ' does not allow business path (' + detail + '). ' + suffix() + ' path=' + filePath;
    return { allowed: false, type: 'user-phase-write', message: msg, phase: phase };
  }
  if (pr.status === 'inside-from-client') {
    const msg2: string = '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ' does not allow writes to from-client. ' + suffix() + ' path=' + filePath;
    return { allowed: false, type: 'user-phase-write', message: msg2, phase: phase };
  }
  if (input.agentId !== null && input.agentId !== '' && matchCreateOnlyBusinessOutput(pr.normalized)) {
    return decideRecordLaneWrite(input, pr, phase);
  }
  if (input.agentId !== null && input.agentId !== '' && matchAmendBusinessOutput(pr.normalized)) {
    return decideAmendLaneWrite(input, pr, phase);
  }
  if (input.agentId !== null && input.agentId !== '' && matchDeclaredBusinessOutput(pr.normalized)) {
    return { allowed: true, reason: 'declared-business-output' };
  }
  if (input.agentId !== null && input.agentId !== '' && isPhotoIntakeWriteContext()) {
    if (isPhotoIntakeOutputPath(pr.normalized)) {
      return { allowed: true, reason: 'declared-business-output' };
    }
    const msgOI: string = '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ' limits photo-intake-optimizer writes to ' + PHOTO_INTAKE_TREE_ROOT + '/ and ' + PHOTO_INTAKE_MAP_PATH + '. ' + suffix() + ' path=' + filePath;
    return { allowed: false, type: 'user-phase-write', message: msgOI, phase: phase };
  }
  if (input.agentId !== null && input.agentId !== '' && isVideoIntakeWriteContext()) {
    if (isVideoIntakeOutputPath(pr.normalized)) {
      return { allowed: true, reason: 'declared-business-output' };
    }
    const msgOV: string = '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ' limits video-intake-optimizer writes to ' + VIDEO_INTAKE_TREE_ROOT + '/ and ' + VIDEO_INTAKE_MAP_PATH + ' and ' + VIDEO_INTAKE_USES_PATH + '. ' + suffix() + ' path=' + filePath;
    return { allowed: false, type: 'user-phase-write', message: msgOV, phase: phase };
  }
  if (phase.status === 'info-gathering') {
    return { allowed: true, reason: 'info-gathering' };
  }
  if (phase.status === 'project-init') {
    let exists: boolean = false;
    if (typeof input.targetExists === 'boolean') {
      exists = input.targetExists;
    } else if (pr.absolutePath !== null) {
      try {
        exists = fs.existsSync(pr.absolutePath);
      } catch {
        exists = false;
      }
    }
    const c: string | null = typeof input.content === 'string' ? input.content : null;
    const blank: boolean = c !== null && c.trim() === '';
    if (operation === 'Write' && exists === false && blank) {
      return { allowed: true, reason: 'project-init-blank' };
    }
    const msg3: string = '[tamdoma][BLOCK][user-phase-write] Phase project-init allows only blank-template writes (Write to missing path with empty content). ' + suffix() + ' path=' + filePath;
    return { allowed: false, type: 'user-phase-write', message: msg3, phase: phase };
  }
  const msg4: string = '[tamdoma][BLOCK][user-phase-write] ' + describePhase(phase) + ' does not allow business writes. ' + suffix() + ' path=' + filePath;
  return { allowed: false, type: 'user-phase-write', message: msg4, phase: phase };
}
