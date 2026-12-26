/** Composer control: attach the live LazyVim visual selection as a quote. */
import { useEffect, useState } from 'react'
import { hasLiveEditorTerminal, loadSelection, selectionSummary, watchEditorStatus } from './selection.js'

/**
 * @param {{
 *   sessionId: string,
 *   useInput: Function,
 *   inputActions: { insertQuote: Function },
 *   webTerminals: { watch: Function } | undefined,
 *   t: (key: string) => string
 * }} props
 */
export function EditorSelectionControl({ sessionId, useInput, inputActions, webTerminals, t }) {
  const draftRev = useInput(s => s.draftRev)
  const phase = useInput(s => s.phase)
  const [live, setLive] = useState(false)
  const [terminalsSeen, setTerminalsSeen] = useState(false)
  const [editorTerminalLive, setEditorTerminalLive] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  // Presence follows the live Session socket while the composer is open. The
  // selection itself is only read on click.
  useEffect(() => {
    setLive(false)
    return watchEditorStatus(sessionId, setLive)
  }, [sessionId])

  // A socket can outlive the terminal tab that hosts it. The terminal roster is
  // therefore the faster, UI-local signal that the editor left the sidebar.
  useEffect(() => {
    if (typeof webTerminals?.watch !== 'function') return
    const known = new Set()
    return webTerminals.watch(sessionId, (terminals) => {
      setTerminalsSeen(true)
      let running = false
      for (const info of Array.isArray(terminals) ? terminals : []) {
        if (hasLiveEditorTerminal([info]) && typeof info.id === 'string') known.add(info.id)
        if (info?.state === 'running' && typeof info.id === 'string' && known.has(info.id)) running = true
      }
      setEditorTerminalLive(running)
    })
  }, [sessionId, webTerminals])

  useEffect(() => { setMessage('') }, [draftRev])

  const attach = async () => {
    if (busy || phase !== 'plain') return
    setBusy(true)
    setMessage('')
    try {
      const result = await loadSelection(sessionId)
      if (!result.ok) {
        if (result.error === 'editor-unavailable') {
          setLive(false)
          setMessage(t('editorUnavailable'))
          return
        }
        setMessage(t(result.error === 'no-selection' ? 'noSelection' : result.error === 'no-file' ? 'noFile' : 'attachFailed'))
        return
      }
      if (!inputActions.insertQuote(result.selection.text, selectionSummary(result.selection))) {
        setMessage(t('attachFailed'))
      }
    } catch {
      setMessage(t('attachFailed'))
    } finally {
      setBusy(false)
    }
  }

  const visible = live && (!terminalsSeen || editorTerminalLive)
  if (!visible && message === '') return null
  return <div className="dsh-lazyvim-attach" data-composer-editor-attach>
    {visible && <button
      type="button"
      className="dsh-lazyvim-attach-button"
      aria-label={t('attachSelection')}
      title={t('attachSelection')}
      disabled={busy || phase !== 'plain'}
      onMouseDown={(event) => { event.preventDefault() }}
      onClick={() => { void attach() }}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M6.6 9.4 9.4 6.6M5.2 10.8l-1.5 1.5a2.05 2.05 0 0 1-2.9-2.9l2.3-2.3m7.9-1.9 1.5-1.5a2.05 2.05 0 0 1 2.9 2.9l-2.3 2.3" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3.2 4.1h3.2M9.6 11.9h3.2" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
      <span>{t('attachShort')}</span>
    </button>}
    {message !== '' && <span className="dsh-lazyvim-attach-message" role="status" aria-live="polite">{message}</span>}
  </div>
}
