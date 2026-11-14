/**
 * RupeeSense Design Tokens — Light Theme
 * Direction: Fintech Precision + Hero 61 wave-grid ambience (Originkit)
 */

export const tokens = {
  colors: {
    brand: {
      primary: '#6A00F4',      // Violet primary on light surfaces
      deep: '#5800CC',         // Deep violet for hover/solid fills
      dark: '#46009E',         // Darkest violet accent
      subtle: 'rgba(106, 0, 244, 0.10)', // Soft violet tint surface
      border: 'rgba(106, 0, 244, 0.30)',
    },
    accent: {
      income: '#6A00F4',       // Violet for incoming funds
      expense: '#E11D48',      // Rose for expense deductions
      savings: '#0D9488',      // Teal for savings
      warning: '#D97706',      // Amber for alerts
      neutral: '#64748B',
    },
    surface: {
      page: '#FBFBFD',         // Off-white page background (Hero 61)
      hero: '#FBFBFD',         // Hero 61 wave-grid canvas backdrop
      card: '#FFFFFF',         // Elevated white card
      elevated: '#F4F3F8',
      subtle: '#F4F3F8',
      border: '#E7E5EF',
    },
    text: {
      primary: '#0D0D0F',      // Hero 61 ink
      secondary: '#3B3646',    // Muted plum for body copy
      muted: '#7A7590',        // Subtle captions/placeholders
      inverse: '#FFFFFF',
    }
  },
  radius: {
    sm: '8px',
    md: '12px',
    card: '14px',
    lg: '16px',
    full: '9999px',
  },
  spacing: {
    unit: 8, // 8px spacing rhythm
  },
  shadows: {
    subtle: '0 1px 2px 0 rgba(13, 13, 15, 0.06)',
    card: '0 4px 16px -4px rgba(13, 13, 15, 0.08), 0 2px 6px -2px rgba(13, 13, 15, 0.05)',
    elevated: '0 16px 40px -8px rgba(13, 13, 15, 0.14), 0 8px 16px -6px rgba(13, 13, 15, 0.08)',
    glow: '0 0 24px -4px rgba(106, 0, 244, 0.30)',
  }
};
