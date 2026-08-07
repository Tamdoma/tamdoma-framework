import type {
  DryRunReviewProbe,
  ReviewAbsentProbe,
  ReviewDeployEvidence,
  ReviewOffEvidence,
  VerifiedReviewProbe,
} from '../scripts/libraries/contracts';

type IsAssignable<From, To> = [From] extends [To] ? true : false;

export const REVIEW_EVIDENCE_TYPE_ASSERTIONS: [false, false, false, false, false, false] = [
  false as IsAssignable<ReviewAbsentProbe, Extract<ReviewDeployEvidence, { dry_run: false }>['widget_probe']>,
  false as IsAssignable<DryRunReviewProbe, Extract<ReviewDeployEvidence, { dry_run: false }>['widget_probe']>,
  false as IsAssignable<VerifiedReviewProbe, Extract<ReviewDeployEvidence, { dry_run: true }>['widget_probe']>,
  false as IsAssignable<ReviewAbsentProbe, Extract<ReviewDeployEvidence, { dry_run: true }>['widget_probe']>,
  false as IsAssignable<VerifiedReviewProbe, ReviewOffEvidence['widget_probe']>,
  false as IsAssignable<DryRunReviewProbe, ReviewOffEvidence['widget_probe']>,
];
