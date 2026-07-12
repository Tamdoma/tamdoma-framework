const delayAttribute = 'data-delay';
document.querySelectorAll('[data-animate]').forEach(element => {
  element.classList.add('motion-visible');
  element.style.setProperty('--motion-delay', element.dataset.stagger);
});
document.body.dataset.delay;
window.matchMedia('(prefers-reduced-motion: reduce)');
