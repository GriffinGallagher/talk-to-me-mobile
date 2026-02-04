/**
 * Shared design tokens for a premium, dating-app–style UI (Tinder/Hinge level).
 */
export const theme = {
  colors: {
    background: "#FAF9F7",
    backgroundAlt: "#FFFFFF",
    primary: "#E94057",
    primaryPressed: "#D62E45",
    text: "#1A1A1A",
    textSecondary: "#6B6B6B",
    textMuted: "#9B9B9B",
    border: "#E8E6E3",
    borderFocus: "#E94057",
    inputBg: "#FFFFFF",
    white: "#FFFFFF",
  },
  spacing: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radius: {
    input: 14,
    button: 28,
    card: 20,
  },
  typography: {
    hero: 34,
    title: 28,
    title2: 22,
    body: 17,
    callout: 16,
    caption: 15,
    footnote: 13,
  },
  buttonHeight: 56,
  inputHeight: 56,
} as const;
