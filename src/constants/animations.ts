export const animationTimings = {
  // Micro interactions (150-200ms)
  micro: {
    fast: 150,
    normal: 200,
  },
  
  // Component transitions (300-400ms)
  component: {
    fast: 300,
    normal: 400,
  },
  
  // Game events (500-800ms)
  game: {
    fast: 500,
    normal: 650,
    slow: 800,
  },
  
  // Celebration effects (1000-1500ms)
  celebration: {
    normal: 1000,
    extended: 1500,
  },
} as const;

export const springConfigs = {
  gentle: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
  
  bouncy: {
    damping: 10,
    stiffness: 200,
    mass: 0.8,
  },
  
  snappy: {
    damping: 20,
    stiffness: 300,
    mass: 0.5,
  },
} as const;

export const easingCurves = {
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
} as const;