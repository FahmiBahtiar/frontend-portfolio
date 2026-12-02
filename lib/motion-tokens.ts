// Shared motion tokens for Arctic Ice UI animations.
// All animations use GPU-composited properties (transform, opacity) only.

export const motionTokens = {
  duration: {
    instant: 0.12,
    fast: 0.18,
    normal: 0.35,
    slow: 0.5,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
  },
  distance: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 20,
  },
  scale: {
    press: 0.98,
    subtle: 0.97,
  },
  stagger: {
    fast: 0.045,
    normal: 0.06,
  },
  viewport: {
    once: true,
    amount: 0.05,
  },
} as const;
