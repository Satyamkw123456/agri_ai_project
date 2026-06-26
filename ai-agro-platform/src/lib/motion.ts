export const reducedMotion = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

export const duration = { fast: 0.15, base: 0.25, slow: 0.4 };

export const ease = { 
  standard: [0.4, 0, 0.2, 1] as [number, number, number, number], 
  spring: { type: 'spring', stiffness: 300, damping: 24 } 
};

export const fadeUp = { 
  initial: { opacity: 0, y: reducedMotion ? 0 : 8 }, 
  animate: { opacity: 1, y: 0 }, 
  transition: { duration: duration.base, ease: ease.standard } 
};
