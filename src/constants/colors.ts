export const colors = {
  // Primary magical theme
  primary: {
    dark: '#1a1a2e',
    medium: '#16213e',
    light: '#0f3460',
  },
  
  // Rarity colors
  rarity: {
    common: '#4a5568',
    uncommon: '#38a169',
    rare: '#3182ce',
    legendary: '#d69e2e',
  },
  
  // UI elements
  ui: {
    background: '#0a0a0a',
    surface: '#1a1a1a',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#ffffff',
    textSecondary: '#b8b8d1',
    accent: '#7c3aed',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  
  // Game-specific colors
  game: {
    mana: '#3b82f6',
    health: '#ef4444',
    attack: '#f97316',
    battlefield: 'rgba(16, 185, 129, 0.1)',
    hand: 'rgba(59, 130, 246, 0.1)',
  },
} as const;

export type ColorTheme = typeof colors;