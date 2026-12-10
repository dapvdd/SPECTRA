/* PHASE F2 — HERO STAGE
   The hero's right zone: an original layered hardware scene (substrate board,
   processor package, graphics module, illuminated interconnect). It renders
   in-flow in its own grid column, so it can never sit behind or under the
   headline. Identity art, not data: aria-hidden, never labeled as a specific
   model, never carrying real measurements. Palette is token-driven. */
export function HeroStage() {
  const cpuPins = Array.from({ length: 8 }, (_, i) => 132 + i * 25);
  const cpuCaps = Array.from({ length: 6 }, (_, i) => 138 + i * 28);
  const stageFins = Array.from({ length: 9 }, (_, i) => 328 + i * 13);

  return (
    <div className="hero-stage" aria-hidden="true" data-testid="hero-stage">
      <svg
        className="hero-stage-svg"
        viewBox="0 0 560 520"
        fill="none"
        focusable="false"
      >
        <defs>
          <linearGradient id="stageCpuDie" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--spectra-vis-die-a)" />
            <stop offset="1" stopColor="var(--spectra-vis-die-b)" />
          </linearGradient>
          <linearGradient id="stageGpuDie" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--spectra-vis-die-b)" />
            <stop offset="1" stopColor="var(--spectra-vis-die-a)" />
          </linearGradient>
          <linearGradient id="stagePackage" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--spectra-vis-body)" />
            <stop offset="1" stopColor="var(--spectra-vis-body-deep)" />
          </linearGradient>
          <radialGradient id="stageHalo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="var(--spectra-blue)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--spectra-blue)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient halo behind the whole scene */}
        <ellipse cx="280" cy="250" rx="270" ry="230" fill="url(#stageHalo)" />

        {/* Substrate board */}
        <rect x="52" y="60" width="456" height="400" rx="22" fill="url(#stagePackage)" stroke="var(--spectra-vis-edge)" strokeWidth="1.5" />
        <rect x="68" y="76" width="424" height="368" rx="16" fill="none" stroke="var(--spectra-vis-edge)" strokeOpacity="0.55" />

        {/* Board traces (decorative circuitry) */}
        <g stroke="var(--spectra-vis-signal)" strokeOpacity="0.26" strokeWidth="1.5" strokeLinecap="round">
          <path d="M68 140 H 132" />
          <path d="M68 170 H 112 V 220 H 132" />
          <path d="M428 120 H 492 V 190" />
          <path d="M440 330 H 492" />
          <path d="M380 444 V 400 H 340" />
          <path d="M96 400 V 444" />
        </g>

        {/* Processor package (left, larger) */}
        <g className="hero-stage-cpu">
          <rect x="108" y="118" width="216" height="216" rx="18" fill="var(--spectra-vis-body)" stroke="var(--spectra-vis-edge)" strokeWidth="2" />
          {cpuCaps.map((x) => (
            <rect key={`cap${x}`} x={x} y="128" width="12" height="7" rx="2" fill="var(--spectra-vis-pin)" />
          ))}
          <rect x="132" y="152" width="168" height="168" rx="10" fill="var(--spectra-vis-well)" stroke="var(--spectra-vis-edge)" />
          <rect x="156" y="176" width="120" height="120" rx="6" className="hwv-die" fill="url(#stageCpuDie)" />
          <g stroke="var(--spectra-vis-edge)" strokeOpacity="0.5" strokeWidth="1">
            <path d="M186 176 V 296 M 216 176 V 296 M 246 176 V 296 M 276 176 V 296" />
            <path d="M156 206 H 276 M156 236 H 276 M156 266 H 276" />
          </g>
          {cpuPins.map((x) => (
            <g key={`pin${x}`}>
              <rect x={x} y="102" width="4" height="12" rx="2" fill="var(--spectra-vis-pin)" />
              <rect x={x} y="338" width="4" height="12" rx="2" fill="var(--spectra-vis-pin)" />
            </g>
          ))}
        </g>

        {/* Graphics module (right) */}
        <g className="hero-stage-gpu">
          <rect x="348" y="176" width="164" height="128" rx="14" fill="var(--spectra-vis-body)" stroke="var(--spectra-vis-edge)" strokeWidth="2" />
          <rect x="366" y="194" width="58" height="44" rx="5" className="hwv-die" fill="url(#stageGpuDie)" />
          <rect x="436" y="194" width="58" height="44" rx="5" fill="var(--spectra-vis-well)" stroke="var(--spectra-vis-edge)" />
          <rect x="366" y="248" width="58" height="44" rx="5" fill="var(--spectra-vis-well)" stroke="var(--spectra-vis-edge)" />
          <rect x="436" y="248" width="58" height="44" rx="5" className="hwv-die" fill="url(#stageGpuDie)" />
          {stageFins.map((x) => (
            <path key={`fin${x}`} d={`M${x} 316 V 330`} stroke="var(--spectra-vis-pin)" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
          ))}
        </g>

        {/* Interconnect: CPU <-> GPU live signal */}
        <path
          className="hero-stage-link"
          d="M324 236 H 348"
          stroke="var(--spectra-vis-signal)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          className="hero-stage-link"
          d="M324 272 H 348"
          stroke="var(--spectra-vis-signal)"
          strokeOpacity="0.6"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Board mounting points */}
        {[[70, 78], [490, 78], [70, 442], [490, 442]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.5" fill="none" stroke="var(--spectra-vis-pin)" strokeWidth="2" />
        ))}
      </svg>

      <span className="hero-stage-caption">
        Circuit scene · decorative
      </span>
    </div>
  );
}
