import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        calm: {
          bg: "#F7F5F0",
          surface: "#FFFFFF",
          subtle: "#F0EEE9",
          ink: "#1C242B",
          muted: "#4B5563",
          border: "#DCE0E5",
          primary: "#1E4D6B",
          "primary-hover": "#163B52",
          "primary-soft": "#EAF2F7",
          success: "#2E6F40",
          "success-soft": "#EAF4ED",
        },
        qris: {
          red: "#B92B2B",
          "red-dark": "#941F1F",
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
