/**
 * RupeeSense Design Tokens
 * Direction: Fintech Precision + Selected Bold Editorial Elements
 */

export const tokens = {
  colors: {
    brand: {
      primary: '#0F5132',       // Approved Deep Green primary brand colour
      dark: '#064E3B',          // Approved Dark Emerald accent
      subtle: '#ECFDF5',        // Soft mint surface
      border: '#A7F3D0',
    },
    accent: {
      income: '#16A34A',        // Green for incoming funds
      expense: '#DC2626',       // Red for expense deductions
      savings: '#0D9488',       // Teal for savings
      warning: '#EA580C',       // Amber/Orange for alerts
      neutral: '#475569',
    },
    surface: {
      page: '#F8FAFC',          // Light neutral background
      card: '#FFFFFF',          // Clean white surface
      elevated: '#FFFFFF',
      subtle: '#F1F5F9',
      border: '#E2E8F0',
    },
    text: {
      primary: '#0F172A',       // High contrast readable dark
      secondary: '#475569',     // Slate for metadata
      muted: '#94A3B8',         // Subtle captions/placeholders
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
    subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
    card: '0 2px 8px -2px rgba(15, 23, 42, 0.06), 0 1px 4px -1px rgba(15, 23, 42, 0.04)',
    elevated: '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
  }
};
