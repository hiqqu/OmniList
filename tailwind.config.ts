import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: [
          "SuisseIntlCond",
          "Barlow Condensed",
          "Arial Narrow",
          "sans-serif",
        ],
        sans: [
          "SuisseIntl",
          "IBM Plex Sans",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        background: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        surfaceHover: "var(--bg-surface-hover)",
        card: "var(--bg-surface)",
        border: "var(--border-subtle)",
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
          glow: "var(--color-primary-glow)",
          foreground: "var(--color-primary-foreground)",
        },
        accent: {
          DEFAULT: "var(--color-accent)",
          foreground: "var(--color-accent-foreground)",
        },
        text: {
          primary: "var(--text-primary)",
          muted: "var(--text-muted)",
        },
        badge: {
          movie: "#e11d48",    // Rose
          show: "#d97706",     // Amber
          anime: "#0284c7",    // Sky / Cyan
          book: "#ea580c",     // Orange
          game: "#7c3aed",     // Purple
        },
      },
      aspectRatio: {
        poster: "2/3",
      },
    },
  },
  plugins: [],
};
export default config;
