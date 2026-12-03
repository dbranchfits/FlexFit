import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#eefdf6", 100: "#d5f9e8", 500: "#10b981", 600: "#059669", 700: "#047857", 900: "#064e3b" },
        ink: { 900: "#0b1220", 800: "#111a2e", 700: "#1c2740" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
