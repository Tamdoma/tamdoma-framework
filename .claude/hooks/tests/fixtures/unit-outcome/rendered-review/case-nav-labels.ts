const JOBS_LABELS: readonly string[] = [
  'Services', 'Our Services', 'Plumbing Services', 'Repairs & Services',
  'What We Fix', 'Plumbing Work', 'All Services', 'Plumbing Help',
  'Service Options', 'Fix-It Services', 'Local Services', 'Service List',
  'Home Services', 'Pipe Services', 'Book a Service',
];
const ABOUT_LABELS: readonly string[] = [
  'About', 'About Us', 'Our Story', 'Who We Are', 'Meet the Team',
  'The Company', 'Company', 'About the Crew', 'Why Us', 'Our Team',
  'Meet Us', 'The Team', 'Team & History', 'Inside the Shop', 'About the Shop',
];

export const caseNavLabels = (siteNumber: number, stem: string): Record<string, string> => ({
  ['/' + stem + '-jobs']: JOBS_LABELS[siteNumber - 1],
  ['/' + stem + '-about']: ABOUT_LABELS[siteNumber - 1],
});

// nav-wrap case (label-lines D9): synthetic multi-word bar labels and CTA
// that wrap between words at 1024 under the case page's width cap.
export const NAV_WRAP_LABELS: readonly string[] = ['Emergency Drain Repairs', 'Water Heater Installs', 'Service Area Map'];
export const NAV_WRAP_CTA = 'Book a Same Day Visit';
