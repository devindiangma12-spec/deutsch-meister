/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#191423",
        paper: "#f7fcff",
        cream: "#e0f2fe",
        brand: { DEFAULT: "#dc2626", dark: "#b91c1c", soft: "#fee2e2" },
        bleu: { DEFAULT: "#0284c7", dark: "#075985", soft: "#e0f2fe" },
        gold: { DEFAULT: "#38bdf8", soft: "#e0f2fe" },
        mint: { DEFAULT: "#0284c7", soft: "#e0f2fe" },
        grape: { DEFAULT: "#dc2626", soft: "#fee2e2" },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 0 rgba(25,20,35,0.05), 0 18px 36px -20px rgba(25,20,35,0.35)",
        lift: "0 4px 0 rgba(25,20,35,0.06), 0 26px 44px -22px rgba(25,20,35,0.4)",
        pop: "0 6px 0 rgba(25,20,35,0.14)",
      },
      borderRadius: { "4xl": "2rem" },
    },
  },
  plugins: [],
};
