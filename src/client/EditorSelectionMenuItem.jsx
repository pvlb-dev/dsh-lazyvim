/** Editor-tab actions menu: attach the live LazyVim visual selection as a quote. */
import { useEffect, useState } from 'react'
import { loadEditorStatus, loadSelection, selectionSummary } from './selection.js'

/**
 * @param {{
 *   sessionId: string,
 *   tab: { kind: string },
 *   useInput: Function,
 *   inputActions: { insertQuote: Function },
 *   dismiss: () => void,
 *   t: (key: string) => string
 * }} props
 */
export function EditorSelectionMenuItem({ sessionId, tab, useInput, inputActions, dismiss, t }) {
  const phase = useInput(s => s.phase)
  const [live, setLive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const isTerminal = tab.kind === 'terminal'

  useEffect(() => {
    if (!isTerminal || typeof sessionId !== 'string') return undefined
    let cancelled = false
    const timer = setTimeout(() => {
      void loadEditorStatus(sessionId).then((value) => {
        if (!cancelled) setLive(value)
      })
    }, 150)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [isTerminal, sessionId])

  if (!isTerminal || !live) return null

  const attach = async () => {
    if (busy || phase !== 'plain') return
    setBusy(true); setMessage('')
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
      if (inputActions.insertQuote(result.selection.text, selectionSummary(result.selection))) dismiss()
      else setMessage(t('attachFailed'))
    } catch {
      setMessage(t('attachFailed'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="dsh-lazyvim-tab-menu-item" data-editor-selection-menu-item>
    <button
      type="button"
      className="dsh-lazyvim-tab-menu-button"
      disabled={busy || phase !== 'plain'}
      onClick={() => { void attach() }}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M6.6 9.4 9.4 6.6M5.2 10.8l-1.5 1.5a2.05 2.05 0 0 1-2.9-2.9l2.3-2.3m7.9-1.9 1.5-1.5a2.05 2.05 0 0 1 2.9 2.9l-2.3 2.3" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3.2 4.1h3.2M9.6 11.9h3.2" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
      <span>{t('attachSelection')}</span>
    </button>
    {message !== '' && <p className="dsh-lazyvim-attach-message" role="status" aria-live="polite">{message}</p>}
  </div>
}
