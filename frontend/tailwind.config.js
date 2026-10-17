/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        synchro: {
          bg: '#051424',
          subtle: '#010f1f',
          container: '#0d1c2d',
          card: '#132437',
          elevated: '#1a2e44',
          border: '#1f3854',
          borderLight: '#2c4b70',
          cyan: '#00f0ff',
          cyanDim: '#0284c7',
          emerald: '#10b981',
          amber: '#f59e0b',
          rose: '#ef4444',
          textMain: '#f1f5f9',
          textMuted: '#94a3b8',
          textDim: '#64748b',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};
