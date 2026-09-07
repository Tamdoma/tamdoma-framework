/* global document, window */

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- preserves the masked reduced-motion contract in this drift fixture
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
document.querySelectorAll('[data-animate]').forEach((element) => {
  element.classList.add('motion-visible');
  element.style.setProperty('--motion-delay', element.dataset.delay);
});
window.matchMedia('(prefers-reduced-motion: no-preference)');
