/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#0D0F12',
        surface: '#16191F',
        surface2: '#1C2028',
        edge: '#2A2F3A',
        ink: '#ECEFF4',
        muted: '#9AA3B2',
        copper: '#B87333',
        olive: '#6B8E23',
        lavender: '#9B8AC4',
        slateblue: '#5E81AC',
        crimson: '#BF616A',
      },
      transitionDuration: {
        tactile: '120ms',
      },
    },
  },
  plugins: [],
};
