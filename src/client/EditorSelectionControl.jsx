/** Composer control: attach the live LazyVim visual selection as a quote. */
import { useEffect, useState } from 'react'
import { loadEditorStatus, loadSelection, selectionSummary } from './selection.js'

/**
 * @param {{
 *   sessionId: string,
 *   useInput: Function,
 *   inputActions: { insertQuote: Function },
 *   t: (key: string) => string
 * }} props
 */
export function EditorSelectionControl({ sessionId, useInput, inputActions, t }) {
  const draftRev = useInput(s => s.draftRev)
  const phase = useInput(s => s.phase)
  const [live, setLive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  // Event-driven presence, not a poll: check on mount and when the draft is
  // edited. The selection itself is only read on click.
  useEffect(() => {
    if (live || typeof sessionId !== 'string') return undefined
    let cancelled = false
    const timer = setTimeout(() => {
      void loadEditorStatus(sessionId).then((value) => {
        if (!cancelled) setLive(value)
      })
    }, 250)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [sessionId, draftRev, live])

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

  if (!live && message === '') return null
  return <div className="dsh-lazyvim-attach" data-composer-editor-attach>
    {live && <button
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
      <span>{t('attachSelection')}</span>
    </button>}
    {message !== '' && <span className="dsh-lazyvim-attach-message" role="status" aria-live="polite">{message}</span>}
  </div>
}
