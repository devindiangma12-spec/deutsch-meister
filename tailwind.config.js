/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#EC4899',
        accent: '#F59E0B',
      }
    },
  },
  plugins: [],
  darkMode: 'class',
}
