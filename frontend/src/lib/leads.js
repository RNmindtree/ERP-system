// Keep in sync with LEAD_STAGES in backend/src/config/constants.js
export const LEAD_STAGES = ["NEW", "POSITIVE", "NEGATIVE"];

// Column title and colours of each stage: header background, dot/border
export const STAGE_INFO = {
  NEW:      { label: "NEW",      bg: "#fbd5d5", accent: "#ef6b6b" },
  POSITIVE: { label: "Positive", bg: "#fbe0ec", accent: "#f0a0c0" },
  NEGATIVE: { label: "Negative", bg: "#fbf1d6", accent: "#f5d77a" },
};
