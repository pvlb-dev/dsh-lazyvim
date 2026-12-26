/** Brand mark and small controls for the Lazygit card and info page. */
import lazygitMark from '../../../assets/lazygit-mark.png'

/** The carved G plaque, embedded at build time as a small data URL. */
export function LazygitMark({ size = 24, className }) {
  return (
    <img
      src={lazygitMark}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={className}
      draggable={false}
    />
  )
}

/** Small info glyph for the standalone card's info segment. */
export function InfoIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="4.8" r="0.85" fill="currentColor" />
      <path d="M8 7.1v3.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
