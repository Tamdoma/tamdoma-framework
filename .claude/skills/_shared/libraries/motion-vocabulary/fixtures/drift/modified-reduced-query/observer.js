/* global document */

const motionSelector = '[data-animate]';
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- preserves the unused class contract in this drift fixture
const visibleClass = 'motion-visible';
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- preserves the unused reduced-motion contract in this drift fixture
const reducedMotionQuery = '(prefers-reduced-motion: no-preference)';
const elements = document.querySelectorAll(motionSelector);
elements.forEach((element) => console.log(element.dataset.delay));
