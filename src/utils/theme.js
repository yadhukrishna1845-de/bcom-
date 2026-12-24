export const DEPT_THEMES = {
  green: {
    id: "accounting",
    badge:
      "bg-[#7BF2C0]/35 text-[#080B35] border border-[#7BF2C0] dark:bg-[#171D58] dark:text-[#7BF2C0] dark:border-[#7BF2C0]/40",
    borderTop: "border-t-[#7BF2C0]",
    button: "bg-[#1A7DF0] hover:bg-[#080B35] text-white",
    softRing: "focus:ring-[#15D4D9]",
    dot: "bg-[#15D4D9]",
    text: "text-[#080B35] dark:text-[#7BF2C0]",
    hex: "#15D4D9"
  },
  blue: {
    id: "banking",
    badge:
      "bg-[#15D4D9]/20 text-[#080B35] border border-[#15D4D9]/60 dark:bg-[#171D58] dark:text-[#15D4D9] dark:border-[#15D4D9]/45",
    borderTop: "border-t-[#15D4D9]",
    button: "bg-[#1A7DF0] hover:bg-[#7957F5] text-white",
    softRing: "focus:ring-[#15D4D9]",
    dot: "bg-[#1A7DF0]",
    text: "text-[#1A7DF0] dark:text-[#15D4D9]",
    hex: "#1A7DF0"
  },
  orange: {
    id: "corporate",
    badge:
      "bg-[#F04450]/15 text-[#9B1C26] border border-[#F04450]/40 dark:bg-[#171D58] dark:text-[#F04450] dark:border-[#F04450]/40",
    borderTop: "border-t-[#F04450]",
    button: "bg-[#F04450] hover:bg-[#080B35] text-white",
    softRing: "focus:ring-[#F04450]",
    dot: "bg-[#F04450]",
    text: "text-[#F04450] dark:text-[#F04450]",
    hex: "#F04450"
  },
  purple: {
    id: "government",
    badge:
      "bg-[#7957F5]/15 text-[#4E31BA] border border-[#7957F5]/40 dark:bg-[#171D58] dark:text-[#7957F5] dark:border-[#7957F5]/45",
    borderTop: "border-t-[#7957F5]",
    button: "bg-[#7957F5] hover:bg-[#080B35] text-white",
    softRing: "focus:ring-[#7957F5]",
    dot: "bg-[#7957F5]",
    text: "text-[#7957F5] dark:text-[#D4D7E5]",
    hex: "#7957F5"
  },
  teal: {
    id: "tech",
    badge:
      "bg-[#C9F77B]/45 text-[#080B35] border border-[#C9F77B] dark:bg-[#171D58] dark:text-[#C9F77B] dark:border-[#C9F77B]/45",
    borderTop: "border-t-[#C9F77B]",
    button: "bg-[#080B35] hover:bg-[#7957F5] text-white",
    softRing: "focus:ring-[#7957F5]",
    dot: "bg-[#7957F5]",
    text: "text-[#080B35] dark:text-[#C9F77B]",
    hex: "#7957F5"
  }
};

export function getDeptTheme(accent) {
  return DEPT_THEMES[accent] || DEPT_THEMES.blue;
}
