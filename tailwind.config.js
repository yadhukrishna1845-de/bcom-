/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ednavy: "#080B35",
        edink: "#10122F",
        edmuted: "#626879",
        edcanvas: "#E8E8ED",
        edcyan: "#15D4D9",
        edblue: "#1A7DF0",
        edmint: "#7BF2C0",
        edlime: "#C9F77B",
        edpurple: "#7957F5",
        edmagenta: "#D92BEA",
        edred: "#F04450",
        edyellow: "#F4EC00",
        canvas: "var(--color-bg)",
        surface: "var(--color-surface)",
        "secondary-bg": "var(--color-secondary-bg)",
        ink: "var(--color-text)",
        "ink-secondary": "var(--color-text-secondary)",
        "ink-muted": "var(--color-text-muted)",
        "corp-border": "var(--color-border)",
        dept: {
          accounting: "#7BF2C0",
          banking: "#15D4D9",
          corporate: "#F04450",
          government: "#7957F5",
          tech: "#C9F77B"
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Manrope"', "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', '"Manrope"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', '"Cascadia Code"', "ui-monospace", "monospace"]
      },
      boxShadow: {
        card: "var(--shadow-card)",
        elevated: "var(--shadow-elevated)",
        frame: "0 24px 68px rgba(8, 11, 53, 0.11)"
      }
    }
  },
  plugins: []
};
