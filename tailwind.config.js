/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fb',
          100: '#dce8f6',
          200: '#bcd2ec',
          300: '#8fb4de',
          400: '#5b8ecb',
          500: '#3570b5',
          600: '#285a99',
          700: '#22487c',
          800: '#1e3d66',
          900: '#16294a',
          950: '#0d1b33',
      },
        gold: {
          300: '#f3d98b',
          400: '#e9c46a',
          500: '#d9a845',
          600: '#b9872f',
        },
        surface: {
          light: '#f7fafd',
          dark: '#0a1526',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,27,51,0.06), 0 8px 24px rgba(13,27,51,0.08)',
        'card-dark': '0 1px 2px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.35)',
        glow: '0 0 0 3px rgba(53,112,181,0.25)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(239,68,68,0.45)' },
          '70%': { boxShadow: '0 0 0 12px rgba(239,68,68,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(239,68,68,0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'pulse-ring': 'pulseRing 1.6s infinite',
      },
    },
  },
  plugins: [],
};
