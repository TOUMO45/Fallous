/** @type {import('tailwindcss').Config} */
// Fallous brand: chick yellow #F7C948, deep green #173D32, cream #FFF9EF,
// beak orange #F28C45, sage grey #64756D. Every status colour is always paired
// with an icon and a word on screen.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: '#FFF9EF', 100: '#FDF2DF', 200: '#F6E6C6' },
        corn: { 50: '#FFF8E6', 100: '#FDEFC6', 200: '#FBE39A', 300: '#F9D671', 400: '#F7C948', 500: '#F2B924', 600: '#D99E0C', 700: '#A87700', 800: '#7A5600' },
        leaf: { 50: '#EAF1EE', 100: '#D3E2DC', 200: '#A9C5BA', 300: '#6F9A89', 400: '#3F6E5D', 500: '#24533F', 600: '#1C4637', 700: '#173D32', 800: '#10291F' },
        beak: { 50: '#FEF1E8', 100: '#FCDCC6', 400: '#F5A26A', 500: '#F28C45', 600: '#D9712A', 700: '#A9561F' },
        sage: { DEFAULT: '#64756D', 100: '#E6EAE8', 200: '#C9D1CD' },
        ink: { DEFAULT: '#173D32', soft: '#46574F', faint: '#64756D' },
        alert: { 50: '#FDECEC', 500: '#C62828', 700: '#9B1C1C' },
        warn: { 50: '#FEF1E8', 500: '#E2722A', 700: '#A9561F' },
        info: { 50: '#E8F1FB', 500: '#1F6FB2', 700: '#15507F' },
      },
      fontFamily: {
        sans: ['Cairo', 'system-ui', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      borderRadius: { xl: '0.9rem', '2xl': '1.25rem', '3xl': '1.6rem' },
      boxShadow: { card: '0 1px 2px rgba(23,61,50,.05), 0 3px 10px rgba(23,61,50,.06)' },
      minHeight: { tap: '48px' },
    },
  },
  plugins: [],
}
