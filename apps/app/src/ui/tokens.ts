/** Palette reprise d'assistant-tal pour garder le même style visuel. */
export const colors = {
  primary: "#2F6FED",
  primaryDark: "#1E4FC4",
  navy: "#10233F",
  background: "#FFFFFF",
  backgroundPale: "#F3F7FF",
  card: "#FFFFFF",
  text: "#10233F",
  textMuted: "#5B6B85",
  border: "#E3E9F5",
  danger: "#D6455D",
  success: "#1FA971",
};

export const radii = {
  card: 16,
  pill: 999,
  input: 12,
};

export const spacing = (multiplier: number) => multiplier * 8;

export const typography = {
  headingWeight: "700" as const,
  bodyWeight: "400" as const,
  fontFamily: undefined, // system default rounded-looking sans-serif per platform; a custom rounded font can be added later
};

export const shadow = {
  card: {
    shadowColor: "#10233F",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
};
