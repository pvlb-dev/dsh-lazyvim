/** Small original glyphs for the lazy line. */

export function LazyVimIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 5.5h3.2L12 16.2l3.8-10.7H19l-5.7 13h-2.6L5 5.5Z" fill="currentColor" />
      <path d="M7.2 18.7h9.6v1.4H7.2z" fill="currentColor" opacity="0.55" />
    </svg>
  )
}

export function LazygitIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="6.2" cy="5.6" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6.2" cy="18.4" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.8" cy="10.2" r="1.9" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.2 7.5v8.8M8.1 9.5c3.6 0 4.6.7 7.8.7M17.8 12.1v1.4c0 2.6-2.1 4.7-4.7 4.7H8.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
