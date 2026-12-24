/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#191423",
        paper: "#fffaf3",
        cream: "#fff3e2",
        brand: { DEFAULT: "#e20074", dark: "#b8005d", soft: "#ffe4f1" },
        bleu: { DEFAULT: "#2456a6", dark: "#173a73", soft: "#e3edff" },
        gold: { DEFAULT: "#f59e0b", soft: "#fef3c7" },
        mint: { DEFAULT: "#0d9488", soft: "#ccfbf1" },
        grape: { DEFAULT: "#7c3aed", soft: "#ede9fe" },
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
