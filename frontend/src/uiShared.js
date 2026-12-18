// Shared UI utilities extracted from App.jsx (M8 Task 1).
// Behavior-identical: copied verbatim from App.jsx L219-244.

export const formatBenchmarkScore = (score) =>
  Number.isInteger(score) ? score.toLocaleString() : score.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const getScrollBehavior = () => (prefersReducedMotion() ? "auto" : "smooth");

export const scrollToSection = (id, block = "start") => {
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({
      behavior: getScrollBehavior(),
      block,
    });
  }, 0);
};

export const prefersColorSchemeDark = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;
