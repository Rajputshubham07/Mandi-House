import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        hindi: ["var(--font-hindi)", "Noto Sans Devanagari", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        
        // Mandi House Brand Design System Palette
        mandi: {
          primary: "#087F5B",      // Primary Brand Green
          dark: "#064E3B",         // Deep Forest Green
          emerald: "#10B981",      // Vivid Accent Emerald
          bg: "#F8FAF9",           // Neutral Clean Background
          surface: "#FFFFFF",      // Card & Surface Pure White
          text: "#172B24",         // High-contrast Deep Slate/Green Text
          muted: "#64748B",        // Secondary / Slate Muted Text
          gold: "#E9B44C",         // Warm Agricultural Gold Accent
          goldLight: "#FEF3C7",    // Soft Gold Tint
          greenLight: "#E6F4EA",   // Soft Green Tint
        },

        primary: {
          DEFAULT: "#087F5B",
          foreground: "#FFFFFF",
          50: "#e6fcf5",
          100: "#c3fae8",
          200: "#96f2d7",
          300: "#63e6be",
          400: "#38d9a9",
          500: "#20c997",
          600: "#12b886",
          700: "#0ca678",
          800: "#087F5B",
          900: "#064E3B",
        },
        secondary: {
          DEFAULT: "#F1F5F9",
          foreground: "#172B24",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#F8FAF9",
          foreground: "#64748B",
        },
        accent: {
          DEFAULT: "#E9B44C",
          foreground: "#172B24",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#172B24",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 2px 10px -2px rgba(8, 127, 91, 0.05), 0 1px 3px 0 rgba(0, 0, 0, 0.04)",
        card: "0 4px 20px -4px rgba(8, 127, 91, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)",
        elevated: "0 10px 30px -10px rgba(6, 78, 59, 0.15), 0 4px 10px -2px rgba(0, 0, 0, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
