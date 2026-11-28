/** The HomeCare "Doorstep H" app icon: white mark with the amber crossbar on Trust Blue. */
export function LogoTile({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      <rect width="64" height="64" rx="14" fill="#1F4FA3" />
      <g transform="translate(10.9 10.9) scale(0.66)">
        <path fill="#fff" d="M5 28 32 6l27 22v6L32 12 5 34z" />
        <rect fill="#fff" x="13" y="31" width="13" height="26" rx="2" />
        <rect fill="#fff" x="38" y="31" width="13" height="26" rx="2" />
        <path fill="#F5A623" d="M26 51v-9l12-10v9z" />
      </g>
    </svg>
  );
}

/** "Home" + amber "Care". */
export function Wordmark({ suffix, onBrand = false }: { suffix?: string; onBrand?: boolean }) {
  return (
    <span className={onBrand ? 'wordmark wordmark-on-brand' : 'wordmark'}>
      Home<span className="wordmark-care">Care</span>
      {suffix ? <span className="wordmark-suffix"> {suffix}</span> : null}
    </span>
  );
}
