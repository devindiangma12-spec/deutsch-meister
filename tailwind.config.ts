import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14161f",
        paper: "#faf9f6",
        brand: { DEFAULT: "#e20074", dark: "#b8005d" }, // magenta accent
        bleu: "#2456a6",
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
