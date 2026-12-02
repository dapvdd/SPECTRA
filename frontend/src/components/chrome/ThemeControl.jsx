import { THEME_PREFERENCES } from "../../theme.js";

const THEME_OPTION_COPY = {
  system: { glyph: "◐", label: "System" },
  dark: { glyph: "◑", label: "Dark" },
  light: { glyph: "○", label: "Light" },
};

/* Theme is a tri-state preference, so the control is a segmented group of
   toggle buttons rather than a single switch. `aria-pressed` carries state
   and the visible glyph carries it independently of colour. */
export function ThemeControl({ preference, onSelect }) {
  return (
    <div
      className="theme-switch"
      role="group"
      aria-label="Colour theme"
    >
      {THEME_PREFERENCES.map((option) => {
        const copy = THEME_OPTION_COPY[option];
        const isActive = preference === option;

        return (
          <button
            type="button"
            className="theme-switch-option"
            key={option}
            aria-pressed={isActive}
            aria-label={`${copy.label} theme`}
            title={`${copy.label} theme`}
            onClick={() => onSelect(option)}
          >
            <span className="theme-switch-glyph" aria-hidden="true">
              {copy.glyph}
            </span>
            <span className="theme-switch-label">{copy.label}</span>
          </button>
        );
      })}
    </div>
  );
}
