/** Decide whether the LazyVim tab needs its own Start-guide entry. */
export function needsOwnGuideEntry(entries) {
  return !entries.some((entry) => entry.providerId === 'dsh-lazygit')
}
