/** Brand marks and small controls for the lazy line. */
import lazyvimMark from '../../assets/lazyvim-mark.png'

/** The carved V plaque, embedded at build time as a small data URL. */
export function LazyVimMark({ size = 24, className }) {
  return (
    <img
      src={lazyvimMark}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={className}
      draggable={false}
    />
  )
}

/** Branch glyph fallback when dsh-lazygit provides no guide icon. */
export function LazygitIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="6.2" cy="5.6" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6.2" cy="18.4" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.8" cy="10.2" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.2 7.5v8.8M8.1 9.5c3.6 0 4.6.7 7.8.7M17.8 12.1v1.4c0 2.6-2.1 4.7-4.7 4.7H8.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Small info glyph for the Lazygit info segment. */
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


/** Small gear marking the LazyVim settings page. */
export function SettingsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6.9 1h2.2l.4 1.7c.4.2.8.4 1.1.7l1.6-.6 1.1 1.9-1.3 1.1c.1.4.1.8 0 1.2l1.3 1.1-1.1 1.9-1.6-.6c-.3.3-.7.5-1.1.7L9.1 12H6.9l-.4-1.7c-.4-.2-.8-.4-1.1-.7l-1.6.6-1.1-1.9 1.3-1.1c-.1-.4-.1-.8 0-1.2L2.7 4.7l1.1-1.9 1.6.6c.3-.3.7-.5 1.1-.7L6.9 1Z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="8" cy="6.5" r="1.8" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
