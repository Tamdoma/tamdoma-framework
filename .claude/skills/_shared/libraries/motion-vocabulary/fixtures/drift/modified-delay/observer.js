const motionSelector = '[data-animate]';
const visibleClass = 'motion-visible';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const elements = document.querySelectorAll(motionSelector);
elements.forEach(element => console.log(element.dataset.stagger));
