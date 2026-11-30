// M8: shared constants moved out of component files (fast-refresh rule).
export const COMPATIBILITY_STATUS_LABELS = {
  COMPATIBLE: "Compatible",
  INCOMPATIBLE: "Incompatible",
  UNKNOWN: "Compatibility unknown",
};

export const COMPATIBILITY_STATUS_CLASS = {
  COMPATIBLE: "performance-status-available",
  INCOMPATIBLE: "performance-status-error",
  UNKNOWN: "performance-status-partial",
};

export const EMPTY_BUILD_COMPATIBILITY = {
  state: "UNKNOWN",
  ruleResults: [],
  error: "",
  isLoading: false,
};
