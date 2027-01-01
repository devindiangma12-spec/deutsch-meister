/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        cream: "rgb(var(--c-cream) / <alpha-value>)",
        brand: { DEFAULT: "#dc2626", dark: "#b91c1c", soft: "rgb(var(--c-brand-soft) / <alpha-value>)" },
        bleu: { DEFAULT: "#0284c7", dark: "#075985", soft: "rgb(var(--c-bleu-soft) / <alpha-value>)" },
        gold: { DEFAULT: "#38bdf8", soft: "rgb(var(--c-bleu-soft) / <alpha-value>)" },
        mint: { DEFAULT: "#0284c7", soft: "rgb(var(--c-bleu-soft) / <alpha-value>)" },
        grape: { DEFAULT: "#dc2626", soft: "rgb(var(--c-brand-soft) / <alpha-value>)" },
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
      /* UI v3 (Dev, 2027-01-02): only 4 font sizes site-wide.
         small 13 / body 16 / title 24 / display 40 (display+title
         clamp down on phones, still one step each). */
      fontSize: {
        xs: ["0.8125rem", { lineHeight: "1.45" }],
        sm: ["0.8125rem", { lineHeight: "1.5" }],
        base: ["1rem", { lineHeight: "1.55" }],
        lg: ["1rem", { lineHeight: "1.6" }],
        xl: ["clamp(1.25rem, 3vw, 1.5rem)", { lineHeight: "1.3" }],
        "2xl": ["clamp(1.25rem, 3vw, 1.5rem)", { lineHeight: "1.3" }],
        "3xl": ["clamp(1.25rem, 3vw, 1.5rem)", { lineHeight: "1.3" }],
        "4xl": ["clamp(2rem, 6vw, 2.5rem)", { lineHeight: "1.12" }],
        "5xl": ["clamp(2rem, 6vw, 2.5rem)", { lineHeight: "1.12" }],
        "6xl": ["clamp(2rem, 6vw, 2.5rem)", { lineHeight: "1.12" }],
      },
    },
  },
  plugins: [],
};
