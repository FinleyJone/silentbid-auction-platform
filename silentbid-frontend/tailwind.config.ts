import type { Config } from "tailwindcss";
import { designTokens } from "./lib/design-tokens";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: designTokens.colors.light.primary,
        accent: designTokens.colors.light.accent,
      },
      fontFamily: {
        sans: [...designTokens.typography.fontFamily.sans],
      },
      borderRadius: designTokens.borderRadius,
      boxShadow: designTokens.shadows,
      transitionDuration: {
        DEFAULT: designTokens.transitions.default,
      },
    },
  },
  plugins: [],
};
export default config;


