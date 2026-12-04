/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Roboto', 'sans-serif'],
        mono: ['"Cascadia Code"', '"JetBrains Mono"', 'Consolas', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: { 50: '#f6f7f9', 100: '#eceef2', 200: '#d5d9e1', 300: '#b0b8c6', 400: '#7f8a9e', 500: '#5b667a', 600: '#434d60', 700: '#2f3748', 800: '#1d2330', 900: '#131722', 950: '#0c0f17' },
        brand: { 50: '#eef4ff', 100: '#dce8ff', 500: '#2f6bff', 600: '#1f55e6', 700: '#1a44bd' },
      },
    },
  },
  plugins: [],
}
