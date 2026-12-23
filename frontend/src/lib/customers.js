// Keep in sync with CUSTOMER_SERVICES in backend/src/config/constants.js
export const CUSTOMER_SERVICES = ["CGFNS", "IQN", "OSCE", "VISA", "ICHC", "AHPRA", "ANMAC"];

// Colour of each service on the kanban board: header background, dot/border, badge text
export const SERVICE_COLORS = {
  CGFNS: { bg: "#fce7f3", accent: "#ec4899", text: "#be185d" },
  IQN:   { bg: "#f4f4f5", accent: "#71717a", text: "#3f3f46" },
  OSCE:  { bg: "#ffe4e6", accent: "#f43f5e", text: "#be123c" },
  VISA:  { bg: "#fae8ff", accent: "#c026d3", text: "#a21caf" },
  ICHC:  { bg: "#e0e7ff", accent: "#6366f1", text: "#4338ca" },
  AHPRA: { bg: "#dcfce7", accent: "#22c55e", text: "#15803d" },
  ANMAC: { bg: "#fef3c7", accent: "#f59e0b", text: "#b45309" },
};
