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
        background: "rgb(var(--bg-canvas) / <alpha-value>)",
        surface: "rgb(var(--bg-surface) / <alpha-value>)",
        surfaceHover: "rgb(var(--bg-surface-hover) / <alpha-value>)",
        card: "rgb(var(--bg-surface) / <alpha-value>)",
        border: "rgb(var(--border-subtle) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
          glow: "var(--color-primary-glow)",
          foreground: "rgb(var(--color-primary-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--color-accent) / <alpha-value>)",
          foreground: "rgb(var(--color-accent-foreground) / <alpha-value>)",
        },
        text: {
          primary: "rgb(var(--text-primary) / <alpha-value>)",
          muted: "rgb(var(--text-muted) / <alpha-value>)",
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
