/** Open the core terminal tab for a Host-started LazyVim editor. */
import { useEffect } from 'react'

/**
 * @param {{ watchEditorTerminals: () => () => void }} props
 */
export function EditorTerminalOpener({ watchEditorTerminals }) {
  useEffect(() => watchEditorTerminals(), [watchEditorTerminals])
  return null
}
