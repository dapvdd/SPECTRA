import {
  formatSignalCount,
  getSignalPrimaryLabel,
  getSignalStatusLabel,
} from "../../signalProfile.js";

/* SPECTRA SIGNAL
   The hero's right half. Reads real composition out of the catalog payload the
   app has already loaded - nothing is estimated, and no benchmark figure is
   involved. The trace beneath it is decorative identity, which is why it is
   aria-hidden and never described as a measurement. */
export function SignalReadout({ profile, loading, error }) {
  const status = getSignalStatusLabel(profile, { loading, error });
  const isLoaded = !profile.isEmpty && !loading && !error;

  return (
    <aside
      className="signal"
      aria-labelledby="signal-title"
      data-loaded={isLoaded ? "true" : "false"}
    >
      <div className="signal-head">
        <p className="spectra-label">{getSignalPrimaryLabel(profile)}</p>
        <p className="section-head-status" role="status">
          {status}
        </p>
      </div>

      <h2 id="signal-title" className="sr-only">
        Catalog composition
      </h2>

      <p className="signal-total">
        <span className="signal-value">
          {formatSignalCount(profile.total)}
        </span>
        <span className="signal-total-label">
          records
          <br />
          indexed
        </span>
      </p>

      <dl className="signal-channels">
        {profile.channels.map((channel) => (
          <div className="signal-channel" key={channel.label}>
            <dt>{channel.label}</dt>
            <dd>
              {formatSignalCount(channel.value)}
              <span className="signal-channel-share">
                {` ${Math.round(channel.share)}%`}
              </span>
            </dd>
            <div className="signal-channel-meter">
              <div
                className="meter"
                role="presentation"
              >
                <span
                  className="meter-fill"
                  style={{ width: `${channel.share}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </dl>

      {profile.manufacturers.length > 0 && (
        <ul className="signal-manufacturers">
          {profile.manufacturers.map((manufacturer) => (
            <li key={manufacturer.label}>
              {manufacturer.label}
              <strong>{formatSignalCount(manufacturer.value)}</strong>
            </li>
          ))}
        </ul>
      )}

      <div className="signal-foot">
        <p className="spectra-label">Share of catalog</p>
        <span className="spectra-ref">S-00</span>
      </div>

      <span
        className="spectra-spectrum spectra-spectrum-tall"
        aria-hidden="true"
      />
    </aside>
  );
}
