/** @type {import('tailwindcss').Config} */
// Warm, easy-to-read colours: corn yellow and leaf green on a cream background.
// Every status colour is always paired with an icon and a word on screen.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: '#FFF9EC', 100: '#FFF4DA', 200: '#FBE9C0' },
        corn: { 50: '#FFF8E1', 100: '#FFEDB3', 200: '#FFE082', 300: '#FFD54F', 400: '#FBC02D', 500: '#F2A900', 600: '#D18E00', 700: '#A86F00', 800: '#7A5100' },
        leaf: { 50: '#EDF7EE', 100: '#D3ECD5', 200: '#A8D8AC', 300: '#74BE7A', 400: '#4CA553', 500: '#348A3B', 600: '#2A7231', 700: '#225B28', 800: '#1A461F' },
        ink: { DEFAULT: '#1F2937', soft: '#4B5563', faint: '#6B7280' },
        alert: { 50: '#FDECEC', 500: '#C62828', 700: '#9B1C1C' },
        warn: { 50: '#FFF4E5', 500: '#E07B00', 700: '#A65A00' },
        info: { 50: '#E8F1FB', 500: '#1F6FB2', 700: '#15507F' },
      },
      fontFamily: {
        sans: ['Cairo', 'system-ui', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      borderRadius: { xl: '0.9rem', '2xl': '1.2rem' },
      boxShadow: { card: '0 1px 2px rgba(31,41,55,.06), 0 2px 8px rgba(31,41,55,.06)' },
      minHeight: { tap: '48px' },
    },
  },
  plugins: [],
}
