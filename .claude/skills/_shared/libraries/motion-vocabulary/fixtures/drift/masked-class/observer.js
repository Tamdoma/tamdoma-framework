/* global document, window */

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- preserves the masked class contract in this drift fixture
const visibleClass = 'motion-visible';
document.querySelectorAll('[data-animate]').forEach((element) => {
  element.classList.add('visible');
  element.style.setProperty('--motion-delay', element.dataset.delay);
});
window.matchMedia('(prefers-reduced-motion: reduce)');
