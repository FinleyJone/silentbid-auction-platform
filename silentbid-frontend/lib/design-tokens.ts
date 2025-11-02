/**
 * Design Tokens for SilentBid
 * Generated from seed: e2432a9466072db995f272e17dde7b64bd10cadf68769860dc2e8ba3424c9321
 * Design System: Modern Minimalist
 */

export const designTokens = {
  colors: {
    light: {
      primary: '#1a237e',      // Deep Blue
      accent: '#ffc107',        // Accent Gold
      background: '#f5f5f5',
      surface: '#ffffff',
      text: {
        primary: '#212121',
        secondary: '#757575',
        disabled: '#bdbdbd',
      },
      border: '#e0e0e0',
      error: '#d32f2f',
      success: '#388e3c',
      warning: '#f57c00',
    },
    dark: {
      primary: '#3f51b5',      // Lighter Blue for dark mode
      accent: '#ffc107',        // Accent Gold
      background: '#1a1a1a',
      surface: '#2d2d2d',
      text: {
        primary: '#ffffff',
        secondary: '#b0b0b0',
        disabled: '#666666',
      },
      border: '#404040',
      error: '#f44336',
      success: '#4caf50',
      warning: '#ff9800',
    },
  },
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['Monaco', 'Consolas', 'monospace'],
    },
    fontSize: {
      xs: '12px',
      sm: '14px',
      base: '16px',
      lg: '18px',
      xl: '20px',
      '2xl': '24px',
      '3xl': '32px',
      '4xl': '40px',
    },
    lineHeight: {
      tight: 1.25,
      normal: 1.5,
      relaxed: 1.75,
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  spacing: {
    base: 8,
    scale: {
      comfortable: 1.5,
      compact: 0.75,
    },
  },
  borderRadius: {
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '9999px',
  },
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
  },
  transitions: {
    default: '200ms ease-in-out',
    fast: '150ms ease-in-out',
    slow: '300ms ease-in-out',
  },
  breakpoints: {
    mobile: '768px',
    tablet: '1024px',
    desktop: '1280px',
  },
} as const;

export type DesignTokens = typeof designTokens;


