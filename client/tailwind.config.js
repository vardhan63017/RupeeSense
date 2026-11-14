/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f0ff',
          100: '#e9deff',
          200: '#d3b8ff',
          300: '#b18bff',
          400: '#8a3dff',
          500: '#6A00F4', // Approved Violet primary brand (Hero 61 accent)
          600: '#5800CC',
          700: '#46009E',
          800: '#3a0082',
          900: '#2b0060',
          950: '#1e0836',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          subtle: '#FBFBFD',
          muted: '#F4F3F8',
          border: '#E7E5EF',
        },
        ink: {
          primary: '#0D0D0F',
          secondary: '#3B3646',
          muted: '#7A7590',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        'card': '14px',
        'card-lg': '16px',
        'card-sm': '12px',
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(13, 13, 15, 0.06)',
        'card': '0 4px 16px -4px rgba(13, 13, 15, 0.08), 0 2px 6px -2px rgba(13, 13, 15, 0.05)',
        'elevated': '0 16px 40px -8px rgba(13, 13, 15, 0.14), 0 8px 16px -6px rgba(13, 13, 15, 0.08)',
        'glow': '0 0 24px -4px rgba(106, 0, 244, 0.30)',
      }
    },
  },
  plugins: [],
}
