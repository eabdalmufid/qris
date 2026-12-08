import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        calm: {
          bg: "#FCFDFE",
          surface: "#FFFFFF",
          subtle: "#E8EDF3",
          ink: "#141B22",
          muted: "#475569",
          border: "#808E9F",
          primary: "#0E4D8A",
          "primary-hover": "#0A3B6B",
          "primary-soft": "#E8EDF3",
          success: "#166534",
          "success-soft": "#ECFDF5",
        },
        qris: {
          red: "#B92B2B",
          "red-dark": "#991B1B",
          "red-soft": "#FDF2F2",
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
