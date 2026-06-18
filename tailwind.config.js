/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1B2A4A",
          light: "#2D3E5F",
          dark: "#0F1A2E",
          50: "#E8ECF2",
          100: "#C5CDE0",
          200: "#9DABCA",
          300: "#7589B4",
          400: "#4D679E",
          500: "#2D3E5F",
          600: "#1B2A4A",
          700: "#0F1A2E",
          800: "#0A1120",
          900: "#050912",
        },
        accent: {
          DEFAULT: "#F59E0B",
          light: "#FBBF24",
          dark: "#D97706",
          50: "#FFFBEB",
          100: "#FEF3C7",
          200: "#FDE68A",
          300: "#FCD34D",
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706",
          700: "#B45309",
          800: "#92400E",
          900: "#78350F",
        },
        surface: {
          DEFAULT: "#F8FAFC",
          white: "#FFFFFF",
          hover: "#F1F5F9",
          active: "#E2E8F0",
        },
        border: {
          DEFAULT: "#E2E8F0",
          light: "#F1F5F9",
        },
        text: {
          primary: "#1E293B",
          secondary: "#64748B",
          muted: "#94A3B8",
        },
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        info: "#3B82F6",
      },
      fontFamily: {
        title: ['"Noto Sans SC"', "sans-serif"],
        body: ['"Noto Sans SC"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      spacing: {
        sidebar: "240px",
      },
      borderRadius: {
        DEFAULT: "8px",
      },
      strokeWidth: {
        1.5: "1.5",
      },
    },
  },
  plugins: [],
};
