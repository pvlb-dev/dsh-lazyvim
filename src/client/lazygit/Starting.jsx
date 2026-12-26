/** The transient launcher tab that hands over to a core terminal tab. */
import { useEffect, useRef } from 'react'

/**
 * @param {{
 *   t: (key: string) => string,
 *   start: (facadeId: string, openTerminal: Function) => void,
 *   useTabInfo: Function
 * }} props
 */
export function LazygitStarting({ t, start, useTabInfo }) {
  const { tab } = useTabInfo()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    start(tab.id, (kind, options) => { tab.actions.openTab(kind, options) })
  }, [])

  return <section className="dsh-lazygit-starting" role="status">{t('starting')}</section>
}
