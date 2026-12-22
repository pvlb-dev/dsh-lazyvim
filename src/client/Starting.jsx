/** Transient LazyVim launcher tab. The core terminal takes over. */
import { useEffect, useRef, useState } from 'react'

/**
 * @param {{
 *   t: (key: string) => string,
 *   start: (facadeId: string, openTerminal: Function) => Promise<{ message?: string } | void>,
 *   useTabInfo: Function
 * }} props
 */
export function LazyVimStarting({ t, start, useTabInfo }) {
  const { tab } = useTabInfo()
  const started = useRef(false)
  const [message, setMessage] = useState(t('starting'))

  useEffect(() => {
    if (started.current) return
    started.current = true
    Promise.resolve(start(tab.id, (kind, options) => tab.actions.openTab(kind, options)))
      .then((result) => {
        if (result !== null && typeof result === 'object' && typeof result.message === 'string') setMessage(result.message)
      })
      .catch(() => setMessage(t('failed')))
  }, [])

  return <section className="dsh-lazyvim-starting" role="status">{message}</section>
}
